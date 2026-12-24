// A robot that stands on its own until a visitor pushes it over.
import loadMujoco, {type MainModule, type MjModel} from '@mujoco/mujoco';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pushesFor, Robot, type Outcome, type Push, type Way} from './robot';
import {colorOf, isVisible, shapeOf} from './shapes';
import {castShadows, fetchBytes, readModel, type Stage} from './stage';
import type {Design, Exhibit, Toy} from './types';

export interface PushToy extends Toy {
  readonly robot: Robot;
  /** How hard visitors can push. It stays the same for every design, so that they can compare them. */
  readonly pushes: ReturnType<typeof pushesFor>;
  readonly hasSkin: boolean;
  push(newtons: number, way: Way): void;
  /** Puts it back on its feet. */
  stand(): void;
  dress(on: boolean): void;
  /** Changes to another design. Answers false if a visitor chose yet another one in the meantime. */
  use(design: Design): Promise<boolean>;
  /** How hard a finger pushes that taps the robot. */
  force: number;
}

/** Movement that starts by itself has to end within five seconds, or visitors would need a button to stop it. */
const AWAKE = 4.5, BLINKS = [3.3, 1.2], BLINK = 0.26;
const ALARM = '#d4532b';

// The physics program loads once, with the first robot.
let engine: Promise<MainModule> | null = null;
function loadEngine(size: number, signal: AbortSignal, tell: (part: number) => void): Promise<MainModule> {
  engine ??= fetchBytes(new URL('@mujoco/mujoco/mujoco.wasm', import.meta.url).href, size, signal, tell)
    .then(wasmBinary => loadMujoco({wasmBinary}))
    .catch(error => { engine = null; throw error; });
  // Leaving a page stops its download. A page that has joined that one already starts its own.
  return engine.catch(error => { if (signal.aborted || error.name !== 'AbortError') throw error; return loadEngine(size, signal, tell); });
}

/** A direction along the ground, in the robot's own frame. */
function along({x, z}: THREE.Vector3) { const length = Math.hypot(x, z) || 1; return [x / length, -z / length]; }

/** A robot to look at. Each of its bodies has a group, which holds its plain parts and its piece of the skin. */
class Figure {
  readonly root = new THREE.Group();
  readonly robot: Robot;
  #bodies: {name: string; group: THREE.Group; plain: THREE.Group; skin: THREE.Group}[] = [];
  #lids: {skin: THREE.Group; middle: THREE.Vector3; height: number}[] = [];
  #dressed = false;
  /** A finger that points between two ribs still means the trunk. */
  #trunk: THREE.Mesh;

  constructor(mj: MainModule, robot: Robot) {
    this.robot = robot;
    this.root.rotation.x = -Math.PI / 2; // In MuJoCo z points up, here y does.
    const {model} = robot, solid = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.65, metalness: 0.05});
    const clear = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.65, transparent: true, opacity: 0.35, depthWrite: false});
    for (let body = 0; body < model.nbody; body++) {
      const group = new THREE.Group(), plain = new THREE.Group(), skin = new THREE.Group();
      group.userData.body = body;
      for (const material of [solid, clear]) {
        const shape = shapesOf(mj, model, body, material === clear);
        if (shape) plain.add(new THREE.Mesh(shape, material));
      }
      this.#bodies.push({name: model.body(body).name, group, plain, skin});
      this.root.add(group.add(plain, skin));
    }
    castShadows(this.root);
    const {plain, group} = this.#bodies[robot.trunk], box = new THREE.Box3().setFromObject(plain), size = box.getSize(new THREE.Vector3());
    this.#trunk = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), new THREE.MeshBasicMaterial());
    this.#trunk.position.copy(box.getCenter(new THREE.Vector3()));
    this.#trunk.scale.setScalar(0.9);
    this.#trunk.visible = false;
    group.add(this.#trunk);
    this.move();
  }

  /**
   * Puts a skin on. Each of its pieces hangs on the body that its file names. The skin takes on the pose of this design but
   * keeps its own lengths, so that no gap opens between two pieces where a design has moved a joint.
   */
  wear(look: THREE.Object3D) {
    const nameOf = (part: THREE.Object3D) => part.userData.name ?? part.name, own = new Map<string, THREE.Object3D>();
    look.updateMatrixWorld(true); this.root.updateMatrixWorld(true);
    look.traverse(part => { if (!own.has(nameOf(part))) own.set(nameOf(part), part); });
    const {body_parentid: parents} = this.robot.model, step = (from: THREE.Object3D, to: THREE.Object3D) => from.matrixWorld.clone().invert().multiply(to.matrixWorld);
    const places: THREE.Matrix4[] = [], byName = new Map<string, number>();
    this.#bodies.forEach(({name, group}, body) => {
      let parent = parents[body];
      while (parent && !own.has(this.#bodies[parent].name)) parent = parents[parent];
      const node = own.get(name), above = own.get(this.#bodies[parent].name);
      byName.set(name, body);
      if (!node || !above) { places[body] = group.matrixWorld; return; }
      const turn = new THREE.Matrix4().extractRotation(step(this.#bodies[parent].group, group));
      places[body] = places[parent].clone().multiply(turn.copyPosition(step(above, node)));
    });
    look.traverse(part => {
      if (!(part instanceof THREE.Mesh)) return;
      let owner: THREE.Object3D | null = part;
      while (owner && !byName.has(nameOf(owner))) owner = owner.parent;
      if (!owner) return;
      const piece = part.clone(false), body = byName.get(nameOf(owner))!, {group, skin} = this.#bodies[body];
      piece.matrix.copy(group.matrixWorld).invert().multiply(places[body]).multiply(step(owner, part)).decompose(piece.position, piece.quaternion, piece.scale);
      skin.add(piece);
    });
    for (const {name, skin} of this.#bodies) {
      castShadows(skin);
      if (!name.endsWith('_lid') || !skin.children.length) continue;
      const box = new THREE.Box3();
      for (const piece of skin.children as THREE.Mesh[]) { piece.updateMatrix(); piece.geometry.computeBoundingBox(); box.union(piece.geometry.boundingBox!.clone().applyMatrix4(piece.matrix)); }
      this.#lids.push({skin, middle: box.getCenter(new THREE.Vector3()), height: box.max.z - box.min.z});
    }
  }

  dress(on: boolean) {
    this.#dressed = on;
    for (const {plain, skin} of this.#bodies) { skin.visible = on; plain.visible = !on || !skin.children.length; }
  }

  /** Puts every part where the physics says it is. */
  move() {
    const {robot, root} = this, {xpos, xquat} = robot.data;
    this.#bodies.forEach(({group}, i) => {
      group.position.fromArray(xpos, 3 * i);
      group.quaternion.set(xquat[4 * i + 1], xquat[4 * i + 2], xquat[4 * i + 3], xquat[4 * i]);
    });
    // The physics doesn't know the skin, which is thicker than the robot inside. So a falling robot is drawn as much higher
    // as its skin would sink into the ground.
    root.position.y = 0;
    if (!this.#dressed || !robot.fallen && robot.tilt < 2) return;
    const box = new THREE.Box3();
    root.updateMatrixWorld(true);
    for (const {skin} of this.#bodies) box.expandByObject(skin, true);
    root.position.y = Math.max(0, -box.min.y);
  }

  /** Closes its eyes, from 0 (open) to 1. Each lid grows and slides down over its eye. */
  blink(shut: number) {
    for (const {skin, middle, height} of this.#lids) {
      const deep = 1 + 0.35 * shut, tall = 1 + 0.6 * shut;
      skin.scale.set(1, deep, tall);
      skin.position.set(0, middle.y * (1 - deep), middle.z * (1 - tall) - 1.06 * height * shut);
    }
  }

  /** What a ray meets: the body, and the point and the direction in the robot's own frame. */
  touch(caster: THREE.Raycaster) {
    const {direction} = caster.ray;
    const hit = caster.intersectObjects(this.#bodies.map(({plain, skin}) => (this.#dressed && skin.children.length ? skin : plain)))[0] ?? caster.intersectObject(this.#trunk)[0];
    if (!hit) return null;
    let part = hit.object;
    while (part.userData.body === undefined) part = part.parent!;
    return {body: part.userData.body as number, point: this.root.worldToLocal(hit.point.clone()).toArray() as number[], direction: along(direction)};
  }

  /** The same for a visitor with a keyboard: the middle of the trunk, away from the camera. */
  facing(camera: THREE.Camera) {
    const {trunk, data} = this.robot;
    return {body: trunk, point: Array.from(data.xipos.subarray(3 * trunk, 3 * trunk + 3) as Float64Array), direction: along(camera.getWorldDirection(new THREE.Vector3()))};
  }
}

/** Everything that can be seen of one body, as a single mesh in the frame of that body. */
function shapesOf(mj: MainModule, model: MjModel, body: number, clear: boolean) {
  const shapes: THREE.BufferGeometry[] = [], color = new THREE.Color();
  for (let geom = 0; geom < model.ngeom; geom++) {
    if (model.geom_bodyid[geom] !== body || !isVisible(model, geom)) continue;
    const [r, g, b, opacity] = colorOf(model, geom);
    let shape = opacity < 1 === clear ? shapeOf(mj, model, geom) : null;
    if (!shape) continue;
    if (shape.index) shape = shape.toNonIndexed();
    const count = shape.attributes.position.count, colors = new Float32Array(3 * count);
    color.setRGB(r, g, b, THREE.SRGBColorSpace);
    for (let i = 0; i < count; i++) color.toArray(colors, 3 * i);
    shape.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    shape.deleteAttribute('uv');
    shapes.push(shape);
  }
  return shapes.length ? mergeGeometries(shapes) : null;
}

function makeArrow() {
  const paint = new THREE.MeshBasicMaterial({color: ALARM, depthTest: false, transparent: true}), arrow = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1, 12).rotateZ(-Math.PI / 2).translate(-0.5, 0, 0), paint);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.09, 16).rotateZ(-Math.PI / 2).translate(-0.045, 0, 0), paint);
  shaft.position.x = -0.06;
  shaft.renderOrder = tip.renderOrder = 9;
  arrow.visible = false;
  return Object.assign(arrow.add(shaft, tip), {
    /** Points at a spot. The harder the push, the longer the arrow. */
    aim(spot: ArrayLike<number>, [x, y]: number[], newtons: number) {
      arrow.position.set(spot[0], spot[1], spot[2]);
      arrow.rotation.z = Math.atan2(y, x);
      shaft.scale.x = 0.08 + newtons / 700;
      arrow.visible = true;
    },
  });
}

export async function createPushToy(
  stage: Stage, exhibit: Exhibit, folder: string, signal: AbortSignal, tell: (part: number) => void,
  onNews: (news: {watching: Push | null; outcome: Outcome | null; fallen: boolean}) => void,
): Promise<PushToy> {
  const {sizes} = exhibit, got = {engine: 0, skin: 0}, skinSize = sizes['skin.glb'] ?? 0, total = sizes.engine + skinSize;
  const count = (file: keyof typeof got, size: number) => (part: number) => { got[file] = part * size; tell((got.engine + got.skin) / total); };
  const read = async ({file}: Design) => {
    const answer = await fetch(folder + file, {signal});
    if (!answer.ok) throw new Error(`${file} returned ${answer.status}`);
    return answer.text();
  };
  const [mj, xml, skin] = await Promise.all([
    loadEngine(sizes.engine, signal, count('engine', sizes.engine)), read(exhibit.designs[0]),
    skinSize ? fetchBytes(folder + 'skin.glb', skinSize, signal, count('skin', skinSize)).then(readModel) : null,
  ]);
  signal.throwIfAborted();

  const figures = new Map<string, Figure>(), {scene, person, camera, calm} = stage;
  function make({file}: Design, text: string) {
    const figure = new Figure(mj, new Robot(mj, text));
    if (skin) figure.wear(skin.scene);
    figures.set(file, figure);
    scene.add(figure.root);
    return figure;
  }
  let figure = make(exhibit.designs[0], xml), wanted = exhibit.designs[0], dressed = Boolean(skin);
  figure.dress(dressed);

  // Beside a person, its size shows. They stand by its tail, on the side to which it doesn't fall.
  figure.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(figure.root), size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3());
  person.position.set(middle.x - Math.max(0.92 * size.x, size.x / 2 + 0.4), 0, middle.z - 0.3 * size.x);
  const beside = person.position.clone(), room = size.x / 2 + 0.25;

  const [startX, startY] = figure.robot.place, pushes = pushesFor(figure.robot.mass), arrow = makeArrow(), eye = new THREE.Vector3(), before = new THREE.Vector3();
  let time = 0, pointed = 0, awake = AWAKE, blink = 0, news = '';
  figure.root.add(arrow);

  function push(newtons: number, way: Way, touch?: NonNullable<ReturnType<Figure['touch']>>) {
    const {robot} = figure;
    if (robot.fallen) toy.stand();
    robot.push(newtons, way, touch);
    arrow.aim(touch?.point ?? robot.data.xipos.subarray(3 * robot.trunk, 3 * robot.trunk + 3), robot.pushing!, newtons);
    pointed = time + 0.45; awake = AWAKE;
    stage.wake();
  }
  const toy: PushToy = {
    pushes,
    force: pushes.first,
    hasSkin: Boolean(skin),
    get robot() { return figure.robot; },
    push,
    stand() { figure.robot.reset(); person.position.copy(beside); awake = AWAKE; stage.wake(); },
    dress(on) { dressed = on; figure.dress(on); stage.wake(); },
    async use(design) {
      wanted = design;
      const text = figures.has(design.file) ? '' : await read(design).catch(error => { if (wanted === design) throw error; return ''; });
      if (signal.aborted || wanted !== design) return false;
      const next = figures.get(design.file) ?? make(design, text);
      figure.root.visible = false;
      figure = next;
      figure.root.visible = true;
      figure.root.add(arrow);
      figure.dress(dressed);
      toy.stand();
      return true;
    },
    advance(seconds) {
      const {robot} = figure;
      time += seconds;
      // It looks at the visitor and blinks for a moment after something happened, and whenever the view turns.
      eye.copy(camera.position);
      if (eye.distanceTo(before) > 0.01) awake = Math.max(awake, 2);
      before.copy(eye);
      if (awake && !calm.matches) {
        const now = Math.max(0, awake - seconds);
        if (BLINKS.some(at => awake > at && now <= at) && !robot.fallen) blink = BLINK;
        robot.face(figure.root.worldToLocal(eye).toArray());
        awake = now;
      } else awake = 0;
      robot.advance(seconds);
      figure.move();
      // The person isn't part of the physics, so they step back from a robot that comes close.
      const [ahead, left] = robot.place, x = person.position.x - ahead, z = person.position.z + left, near = Math.hypot(x, z);
      if (near < room) person.position.set(ahead + x / near * room, 0, z / near * room - left);
      // The view moves along when a push makes it slide. Visitors who asked for less movement get the new view once it rests.
      if (!calm.matches || robot.resting) stage.follow(robot.place[0] - startX, startY - robot.place[1]);
      if (time > pointed) arrow.visible = false;
      if (blink) {
        const part = 1 - blink / BLINK;
        figure.blink(part < 0.4 ? part / 0.4 : (1 - part) / 0.6);
        blink = Math.max(0, blink - seconds);
        if (!blink) figure.blink(0);
      }
      const {watching, outcome, fallen} = robot, now = JSON.stringify([watching, outcome, fallen]);
      if (now !== news) { news = now; onNews({watching, outcome, fallen}); }
      return !robot.resting || awake > 0 || blink > 0 || arrow.visible;
    },
    dispose() { for (const {robot} of figures.values()) robot.dispose(); figures.clear(); },
  };
  stage.onTap = ray => {
    if (figure.robot.fallen) { toy.stand(); return; }
    const touch = ray ? figure.touch(ray) : figure.facing(camera);
    if (touch) push(toy.force, 'touch', touch);
  };
  // The person has to fit in as well, from head to foot, also beside a small robot. In a taller window the robot stays clear
  // of the buttons at the bottom.
  const tall = Math.max(size.y, 0.58);
  stage.show(toy, {yaw: 32, pitch: 8, x: middle.x, y: tall, z: middle.z, width: 1.9 * size.x, height: 4 * tall, below: 1, middle: size.y / 2});
  return toy;
}
