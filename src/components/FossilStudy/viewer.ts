// This module, the decoders and the selected mesh are loaded only on request.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const files = {
  hatcher: '/models/fossils/hatcher.glb',
  spike: '/models/fossils/spike.glb',
  triceratops: new URL('../../../apps/playground/walkers/triceratops_horridus/model.glb', import.meta.url).href,
  stegosaurus: new URL('../../../apps/playground/walkers/stegosaurus_stenops/model.glb', import.meta.url).href,
  tyrannosaurus: new URL('../../../apps/playground/walkers/tyrannosaurus_rex/model.glb', import.meta.url).href,
  velociraptor: new URL('../../../apps/playground/walkers/velociraptor_mongoliensis/model.glb', import.meta.url).href,
  quetzalcoatlus: new URL('../../../apps/playground/walkers/quetzalcoatlus_northropi/model.glb', import.meta.url).href,
  keuppia: new URL('../../../apps/playground/walkers/keuppia_levante/model.glb', import.meta.url).href,
  nanaimoteuthis: new URL('../../../apps/playground/walkers/nanaimoteuthis_haggarti/model.glb', import.meta.url).href,
};
export type Specimen = keyof typeof files;
export type Viewer = Awaited<ReturnType<typeof openViewer>>;

// Seconds into the model's animation, with a view that separates the feet, wings or fins.
// scripts/skin-posters.mjs uses this same opening view.
const side = {time: 0.16, yaw: 0.36, pitch: 0.042};
const poses: Partial<Record<Specimen, typeof side>> = {
  velociraptor: {time: 1.1, yaw: 0.41, pitch: 0.07},
  quetzalcoatlus: {time: 1.15, yaw: 1.16, pitch: 0.62},
  nanaimoteuthis: {time: 4.2, yaw: 0.25, pitch: 0.14},
};

function disposeModel(model: THREE.Group) {
  model.traverse(node => {
    if (node instanceof THREE.SkinnedMesh) node.skeleton.dispose();
    if (!(node instanceof THREE.Mesh)) return;
    node.geometry.dispose();
    for (const material of [node.material].flat()) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
}

export async function openViewer(specimen: Specimen, host: HTMLElement, signal: AbortSignal) {
  const draco = new DRACOLoader();
  const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
  const renderer = new THREE.WebGLRenderer({alpha: true, antialias: true});
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-4, 4, 2, -2, 0.01, 60);
  let model: THREE.Group | undefined;
  const observer = new ResizeObserver(draw);
  function dispose() {
    observer.disconnect();
    renderer.domElement.remove();
    if (model) disposeModel(model);
    renderer.dispose();
  }

  // Use a fixed pose and an orthographic camera so the initial view matches the poster.
  const start = poses[specimen] ?? side;
  let yaw = start.yaw,
    pitch = start.pitch,
    zoom = 1;
  function draw() {
    const {clientWidth: w, clientHeight: h} = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const width = Math.max(7.5, (3.65 * w) / h) / zoom;
    camera.right = width / 2;
    camera.left = -camera.right;
    camera.top = (width * h) / (2 * w);
    camera.bottom = -camera.top;
    camera.position.setFromSphericalCoords(12, Math.PI / 2 - pitch, yaw);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  try {
    const res = await fetch(files[specimen], {signal});
    if (!res.ok) throw new Error('Model unavailable');
    const gltf = await loader.parseAsync(await res.arrayBuffer(), '');
    model = gltf.scene;
    signal.throwIfAborted();
    if (specimen === 'hatcher') model.rotation.z = Math.PI / 2 + 0.288;
    else if (specimen === 'spike') model.rotation.z = 0.16;
    else {
      const pose = new THREE.AnimationMixer(model);
      pose.clipAction(gltf.animations[0]).play();
      pose.setTime(start.time);
    }
    model.updateMatrixWorld(true);
    model.traverse(node => {
      if (node instanceof THREE.SkinnedMesh) node.skeleton.update();
      if (!(node instanceof THREE.Mesh)) return;
      node.frustumCulled = false;
      node.material.aoMapIntensity = 0.75;
      node.material.emissiveIntensity = 0;
      if (node.material.map) node.material.map.anisotropy = 4;
    });
    const bounds = new THREE.Box3().setFromObject(model, true);
    model.position.sub(bounds.getCenter(new THREE.Vector3()));
    const group = new THREE.Group();
    group.add(model);
    const size = bounds.getSize(new THREE.Vector3());
    group.scale.setScalar(7 / Math.max(size.x, size.z)); // Wingspan can exceed body length.
    scene.add(group, new THREE.HemisphereLight(0xfff8eb, 0xd5ba9a, 1.48));
    function light(x: number, y: number, z: number, intensity: number, color: number) {
      const source = new THREE.DirectionalLight(color, intensity);
      source.position.set(x, y, z);
      scene.add(source);
    }
    light(-4, 5, 3, 2.65, 0xfff5e7);
    light(3, 4, -3, 3.4, 0xfff4dc);
    light(2, 0, 4, 0.85, 0xe8f1ff);
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    host.appendChild(renderer.domElement);
    observer.observe(host);
    draw();
    return {
      move(dx: number, dy: number, scale = 1) {
        yaw += dx;
        pitch = THREE.MathUtils.clamp(pitch + dy, -1.38, 1.38);
        zoom = THREE.MathUtils.clamp(zoom * scale, 0.8, 2.8);
        draw();
      },
      reset() {
        yaw = start.yaw;
        pitch = start.pitch;
        zoom = 1;
        draw();
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  } finally {
    draco.dispose();
  }
}
