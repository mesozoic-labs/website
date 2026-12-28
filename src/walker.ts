// An animal or a robot that walks at its true speed.
import {
  AnimationMixer, CustomBlending, Group, Mesh, Object3D, OneFactor, SkinnedMesh, Texture, Vector3, Vector4, ZeroFactor, type AnimationAction, type AnimationClip, type Material, type MeshStandardMaterial,
  type WebGLRenderer,
} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {inAir, type Change} from './air';
import type {Entry} from './walkers';

export class Walker {
  readonly root = new Group();
  readonly speed: number;
  /** Balls as heavy as its parts: x, y, z and radius. The ground is darker under them. */
  readonly balls: Vector4[];
  private readonly mixer: AnimationMixer; private readonly action: AnimationAction;
  private readonly parts: {node: Object3D; centre: Vector3}[] = [];
  private readonly spot = new Vector3();
  constructor(readonly entry: Entry, model: Group, clip: AnimationClip, renderer: WebGLRenderer) {
    const {measured, about} = entry, sharp = renderer.capabilities.getMaxAnisotropy();
    this.root.add(model);
    this.root.position.y = -about.sinks;
    this.speed = measured.walk.length / measured.walk.seconds;
    model.traverse(part => {
      if (!(part instanceof Mesh)) return;
      part.castShadow = part.receiveShadow = true;
      if (part instanceof SkinnedMesh) part.frustumCulled = false; // Its outline moves with its bones.
      for (const material of [part.material].flat() as MeshStandardMaterial[]) {
        const feathers = material.name === 'feathers';
        inAir(material, feathers ? fray : undefined);
        if (feathers) Object.assign(material, SOFT); else material.aoMapIntensity = .8; // Some light reaches even the deepest folds.
        if (!material.metalness) material.metalnessMap = null; // Nothing here is metal, so one look at the picture less.
        for (const picture of pictures(material)) picture.anisotropy = sharp;
      }
    });
    this.mixer = new AnimationMixer(model);
    this.action = this.mixer.clipAction(clip)!.play();
    // The heaviest parts are enough for the shade under it.
    const heavy = [...measured.bodies].sort((a, b) => b.mass - a.mass).slice(0, 14);
    this.balls = heavy.flatMap(({name, mass, centre}) => {
      const node = model.getObjectByName(name);
      if (!node) return [];
      this.parts.push({node, centre: new Vector3(...centre)});
      return [new Vector4(0, 0, 0, Math.cbrt(3 * mass / 4000 / Math.PI))];
    });
  }
  /** Puts it into the pose that it has after so many metres. */
  at(metres: number) {
    const {length, seconds} = this.entry.measured.walk;
    this.action.time = ((metres / length) % 1 + 1) % 1 * seconds;
    this.mixer.update(0);
    this.root.updateMatrixWorld();
    this.parts.forEach(({node, centre}, k) => {
      const {x, y, z} = this.spot.copy(centre).applyMatrix4(node.matrixWorld);
      Object.assign(this.balls[k], {x, y, z});
    });
  }
  /** Gives its memory back. */
  dispose() {
    this.mixer.stopAllAction();
    this.root.traverse(part => {
      if (!(part instanceof Mesh)) return;
      part.geometry.dispose();
      if (part instanceof SkinnedMesh) part.skeleton.dispose();
      for (const material of [part.material].flat() as Material[]) {
        for (const value of Object.values(material)) if (value instanceof Texture) { value.dispose(); (value.image as ImageBitmap | null)?.close?.(); }
        material.dispose();
      }
    });
  }
}

/** The edges of feathers fill only some of the parts that each dot of the screen has. The blending keeps the number of them out of the finished picture. */
const SOFT = {alphaToCoverage: true, blending: CustomBlending, blendSrc: OneFactor, blendDst: ZeroFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor};
/** All feathers share one picture of fine barbs. It tints their colors and frays their edges. */
const fray: Change = shader => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <alphatest_fragment>', `float barbs = 1.25 * texture2D(aoMap, vAoMapUv).r; // 1 on average.
diffuseColor = vec4(diffuseColor.rgb * barbs, diffuseColor.a + 1. - barbs);
#include <alphatest_fragment>`);
};

/** The pictures of a material, each only once. */
const pictures = ({map, normalMap, roughnessMap, metalnessMap, aoMap}: MeshStandardMaterial) => new Set([map, normalMap, roughnessMap, metalnessMap, aoMap].filter(picture => picture !== null));

/** Makes the pictures of a model half as wide, before they go to the graphics chip. */
async function halve(model: Group) {
  const sources = new Set<Texture['source']>();
  model.traverse(part => { if (part instanceof Mesh) for (const material of [part.material].flat()) for (const {source} of pictures(material)) sources.add(source); });
  await Promise.all(Array.from(sources, async source => {
    const whole = source.data as ImageBitmap | HTMLImageElement, {width, height} = whole;
    source.data = await createImageBitmap(whole, {resizeWidth: width >> 1, resizeHeight: height >> 1, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none'});
    if ('close' in whole) whole.close();
  }));
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
/** `tell` hears how much of its file has arrived, from 0 to 1. `halved` is for devices with little graphics memory: its pictures then take a quarter of the room. */
export async function loadWalker(entry: Entry, renderer: WebGLRenderer, tell?: (share: number) => void, halved = false) {
  const file = await loader.loadAsync(entry.model, ({loaded, total}) => tell?.(Math.min(1, loaded / (total || 3e6))));
  if (halved) await halve(file.scene);
  return new Walker(entry, file.scene, file.animations[0], renderer);
}
