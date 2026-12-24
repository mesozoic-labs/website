// The place where an exhibit stands: light, ground, a person for scale, the camera, and the loop that draws it all.
import * as THREE from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader, type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import {makePerson} from '../SpecimenExplorer/references';
import type {Toy} from './types';

/**
 * From where to look: 0 degrees shows the right side, 90 the face. The width and height, in metres, always fit in.
 * A taller window shows more. With 0 as `below`, half of that is above and half below. With 1, all of it is below.
 * Coming closer, the view moves to `middle`, the height of the exhibit's own middle.
 */
export interface View {yaw: number; pitch: number; x: number; y: number; z: number; width: number; height: number; below: number; middle: number}
export type Stage = ReturnType<typeof createStage>;

const DEGREE = Math.PI / 180;
const GROUND = 160; // The ground is this many metres wide.
const TILE = 4; // Its picture repeats after this many metres. The lines on it are one metre apart.
/** How wide the camera sees in the still pictures: this many metres to each side, one metre ahead. */
const WIDE = 0.373;
/** How far away the camera stands. It is the same in every window, so that the still picture and the 3D view match. */
const distance = ({width, height}: {width: number; height: number}) => Math.max(5 / 3 * height, width) / 2 / WIDE;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

function paintGround() {
  const canvas = document.createElement('canvas'), size = canvas.width = canvas.height = 1024, g = canvas.getContext('2d')!;
  g.fillStyle = '#fff'; g.fillRect(0, 0, size, size);
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) {
    g.fillStyle = `rgba(${random() < 0.5 ? '70,60,40' : '255,255,255'},${0.05 + random() * 0.12})`;
    g.beginPath(); g.arc(random() * size, random() * size, 1 + random() * 5, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(60,70,55,.26)'; g.lineWidth = 3;
  for (let i = 0; i <= TILE; i++) {
    const at = i * size / TILE;
    g.beginPath(); g.moveTo(at, 0); g.lineTo(at, size); g.moveTo(0, at); g.lineTo(size, at); g.stroke();
  }
  const picture = new THREE.CanvasTexture(canvas);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.wrapS = picture.wrapT = THREE.RepeatWrapping;
  return picture;
}

/** Fetches a file and reports how much of it has arrived, from 0 to 1. */
export async function fetchBytes(url: string, size: number, signal: AbortSignal, tell: (part: number) => void) {
  const answer = await fetch(url, {signal});
  if (!answer.ok || !answer.body) throw new Error(`${url} returned ${answer.status}`);
  const reader = answer.body.getReader(), pieces: Uint8Array<ArrayBuffer>[] = [];
  for (let got = 0; ;) {
    const {done, value} = await reader.read();
    if (done) break;
    pieces.push(value); got += value.length; tell(Math.min(1, got / size));
  }
  return new Blob(pieces).arrayBuffer();
}

export const readModel = (bytes: ArrayBuffer): Promise<GLTF> => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(bytes, '');

export function castShadows(root: THREE.Object3D) {
  root.traverse(part => { if (part instanceof THREE.Mesh) { part.castShadow = part.receiveShadow = true; part.frustumCulled = false; } });
}

/** Without 3D graphics in the browser the stage still works, but draws nothing: the questions keep their answers. */
export function createStage(host: HTMLElement, label: string, onLost: () => void) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(41, 1, 0.1, 200);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer: THREE.WebGLRenderer | null = null;
  try {
    renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
  } catch { /* The picture stays. */ }
  const canvas = renderer?.domElement ?? document.createElement('canvas');
  canvas.tabIndex = 0;
  for (const [name, value] of Object.entries({role: 'group', 'aria-roledescription': '3D viewer', 'aria-label': label})) canvas.setAttribute(name, value);
  if (renderer) host.append(canvas);

  const sky = new THREE.HemisphereLight('#ffffff', '#8b8470', 1.5), sun = new THREE.DirectionalLight('#fff4e0', 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  const soil = paintGround();
  soil.anisotropy = renderer?.capabilities.getMaxAnisotropy() ?? 1;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GROUND, GROUND), new THREE.MeshLambertMaterial({map: soil}));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  const person = makePerson();
  castShadows(person);
  scene.fog = new THREE.Fog('#dfe6dc');
  scene.background = new THREE.Color('#dfe6dc');
  scene.add(sky, sun, sun.target, ground, person);

  function paint() {
    const style = getComputedStyle(host), dark = document.documentElement.dataset.theme === 'dark';
    (scene.background as THREE.Color).set(style.getPropertyValue('--air').trim());
    scene.fog!.color.copy(scene.background as THREE.Color);
    ground.material.color.set(style.getPropertyValue('--soil').trim());
    sky.intensity = dark ? 1 : 1.5; sun.intensity = dark ? 2.1 : 2.4;
    wake();
  }

  // ---------- the camera ----------
  const home: View = {yaw: 0, pitch: 4, x: 0, y: 1, z: 0, width: 4, height: 3, below: 0, middle: 1};
  const goal = {...home, zoom: 1}, eye = {...goal}, target = new THREE.Vector3();
  const sight = new THREE.Ray(), head = new THREE.Vector3(), nearest = new THREE.Vector3();
  let scale = 1; // How much farther away than usual the camera stands, for animals that are longer than a T. rex.
  function aim(seconds: number) {
    const share = calm.matches ? 1 : 1 - Math.exp(-5 * seconds);
    let moves = false;
    for (const key of Object.keys(eye) as (keyof typeof eye)[]) {
      const gap = goal[key] - eye[key];
      if (Math.abs(gap) < 0.002) { eye[key] = goal[key]; continue; }
      eye[key] += gap * share; moves = true;
    }
    const tall = Math.max(eye.height, eye.width / camera.aspect), away = distance(eye), far = away / eye.zoom;
    camera.fov = 2 * Math.atan(tall / 2 / away) / DEGREE;
    camera.updateProjectionMatrix();
    const yaw = eye.yaw * DEGREE, pitch = eye.pitch * DEGREE;
    target.set(eye.x, eye.middle + (eye.y - eye.below * (tall - eye.height) / 2 - eye.middle) / Math.max(1, eye.zoom), eye.z);
    camera.position.set(far * Math.cos(pitch) * Math.sin(yaw), far * Math.sin(pitch), far * Math.cos(pitch) * Math.cos(yaw)).add(target);
    camera.position.y = Math.max(0.12, camera.position.y);
    camera.lookAt(target);
    camera.updateMatrixWorld();
    // The person makes room while they stand in front of the exhibit. A big animal still shows from far away, a small robot doesn't.
    sight.origin.copy(camera.position); sight.lookAt(target);
    const aside = Math.sqrt(sight.distanceSqToSegment(person.position, head.copy(person.position).setY(1.7), nearest));
    person.visible = aside > 0.5 || nearest.distanceTo(camera.position) > far - Math.min(0.25 * far, 0.35 * eye.width);
    sun.target.position.set(eye.x, 0, eye.z);
    sun.position.set(5, 15, 8).multiplyScalar(scale).add(sun.target.position);
    return moves;
  }

  // ---------- drawing ----------
  let toy: Toy | null = null, frame = 0, last = 0;
  function draw(now: number) {
    frame = 0;
    const seconds = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    const busy = toy?.advance(seconds), moves = aim(seconds);
    renderer?.render(scene, camera);
    if (busy || moves) wake();
  }
  /** Draws until everything rests again. In between, nothing runs, which saves the battery. */
  function wake() {
    if (!frame && toy && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const {clientWidth: width, clientHeight: height} = host;
    if (!width || !height) return;
    renderer?.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer?.setSize(width, height, false);
    camera.aspect = width / height;
    // A new size empties the picture, so it is drawn again at once.
    if (toy) { aim(0); renderer?.render(scene, camera); }
    wake();
  }

  // ---------- looking around ----------
  function turn(yaw: number, pitch = 0) { goal.yaw += yaw; goal.pitch = clamp(goal.pitch + pitch, -5, 80); wake(); }
  function zoom(factor: number) { goal.zoom = clamp(goal.zoom * factor, 0.6, 5); wake(); }
  function reset() {
    eye.yaw -= 360 * Math.round((eye.yaw - home.yaw) / 360); // The short way back, even after several turns.
    Object.assign(goal, home, {zoom: 1, x: goal.x, z: goal.z}); wake();
  }
  /** Moves the middle of the view along with something that moves over the ground. */
  function follow(x: number, z: number) { goal.x = home.x + x; goal.z = home.z + z; }

  const fingers = new Map<number, [number, number]>(), ray = new THREE.Raycaster();
  let onTap: ((ray: THREE.Raycaster | null) => void) | null = null;
  let drag: {x: number; y: number; far: boolean; yaw: number; pitch: number} | null = null, gap = 0;
  const spread = () => { const [[x, y], [u, v]] = [...fingers.values()]; return Math.hypot(x - u, y - v); };
  const listeners = new AbortController(), {signal} = listeners;
  canvas.addEventListener('pointerdown', event => {
    if (event.button > 0 || event.ctrlKey) return; // Both open the browser's menu, the second one on a Mac.
    canvas.setPointerCapture(event.pointerId);
    fingers.set(event.pointerId, [event.clientX, event.clientY]);
    drag = {x: event.clientX, y: event.clientY, far: fingers.size > 1, yaw: goal.yaw, pitch: goal.pitch};
    if (fingers.size === 2) gap = spread();
  }, {signal});
  canvas.addEventListener('pointermove', event => {
    const before = fingers.get(event.pointerId);
    if (!drag || !before) return;
    fingers.set(event.pointerId, [event.clientX, event.clientY]);
    if (fingers.size === 2) { const now = spread(); zoom(now / (gap || now)); gap = now; return; }
    drag.far ||= Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 8;
    if (drag.far) turn((before[0] - event.clientX) * 0.35, (event.clientY - before[1]) * 0.25);
  }, {signal});
  for (const type of ['pointerup', 'pointercancel'] as const) canvas.addEventListener(type, event => {
    if (type === 'pointerup' && onTap && drag && !drag.far) {
      const box = canvas.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((event.clientX - box.left) / box.width * 2 - 1, 1 - (event.clientY - box.top) / box.height * 2), camera);
      onTap(ray);
      wake();
    }
    // A finger that scrolls the page has turned the view a little before. It turns back.
    if (type === 'pointercancel' && drag && fingers.size === 1) { goal.yaw = drag.yaw; goal.pitch = drag.pitch; wake(); }
    fingers.delete(event.pointerId);
    if (!fingers.size) drag = null;
  }, {signal});
  canvas.addEventListener('wheel', event => {
    // The page scrolls as usual. Pinching on a touchpad arrives as a wheel with the control key.
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    zoom(Math.exp(-0.01 * event.deltaY));
  }, {signal, passive: false});
  canvas.addEventListener('keydown', event => {
    const act = {
      ArrowLeft: () => turn(10), ArrowRight: () => turn(-10), ArrowUp: () => turn(0, 6), ArrowDown: () => turn(0, -6),
      '+': () => zoom(1.25), '=': () => zoom(1.25), '-': () => zoom(0.8), Home: reset, Enter: () => { if (event.repeat) return; onTap?.(null); wake(); },
    }[event.key];
    if (!act || event.ctrlKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    act();
  }, {signal});
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); onLost(); }, {signal});
  document.addEventListener('visibilitychange', wake, {signal});
  const sizes = new ResizeObserver(resize), theme = new MutationObserver(paint);
  sizes.observe(host);
  theme.observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});

  return {
    scene, camera, canvas, ground, person, calm, draws: renderer !== null,
    turn, zoom, reset, follow, wake,
    /** Hears of every tap, with the ray it sends into the scene, and of the Enter key, which sends none. */
    set onTap(tap: (ray: THREE.Raycaster | null) => void) { onTap = tap; },
    /** Shows an exhibit from its best side. */
    show(next: Toy, view: View) {
      toy = next;
      Object.assign(home, view); Object.assign(goal, view, {zoom: 1}); Object.assign(eye, goal);
      last = performance.now();
      // From farther away, the haze begins later, the ground reaches farther and the sun stands higher.
      scale = Math.max(1, distance(view) / 20);
      camera.far = 200 * scale;
      Object.assign(scene.fog!, {near: 26 * scale, far: 62 * scale});
      ground.scale.setScalar(scale);
      soil.repeat.setScalar(GROUND / TILE * scale);
      const reach = 0.65 * view.width;
      Object.assign(sun.shadow.camera, {left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 40 * scale});
      sun.shadow.camera.updateProjectionMatrix();
      sun.shadow.normalBias = 0.0033 * reach;
      paint(); resize();
    },
    dispose() {
      cancelAnimationFrame(frame);
      listeners.abort(); sizes.disconnect(); theme.disconnect();
      toy?.dispose(); toy = null;
      release(scene);
      sun.dispose();
      renderer?.dispose();
      renderer?.forceContextLoss();
      canvas.remove();
    },
  };
}

/** Frees the memory that shapes, surfaces and pictures take on the graphics chip. */
export function release(root: THREE.Object3D) {
  root.traverse(part => {
    if (!(part instanceof THREE.Mesh)) return;
    part.geometry.dispose();
    if (part instanceof THREE.SkinnedMesh) part.skeleton.dispose();
    for (const material of [part.material].flat() as THREE.Material[]) {
      for (const value of Object.values(material)) {
        if (!(value instanceof THREE.Texture)) continue;
        value.dispose();
        if (typeof ImageBitmap !== 'undefined' && value.image instanceof ImageBitmap) value.image.close();
      }
      material.dispose();
    }
  });
}
