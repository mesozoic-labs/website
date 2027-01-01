// An animal or a robot that walks at its true speed.
import {
  AnimationMixer,
  CustomBlending,
  DoubleSide,
  FileLoader,
  Group,
  Mesh,
  MeshDepthMaterial,
  NoColorSpace,
  Object3D,
  OneFactor,
  ShaderChunk,
  SkinnedMesh,
  Texture,
  Vector3,
  Vector4,
  ZeroFactor,
  type AnimationAction,
  type AnimationClip,
  type Material,
  type MeshStandardMaterial,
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
  private readonly mixer: AnimationMixer;
  private readonly action: AnimationAction;
  private readonly parts: {node: Object3D; centre: Vector3}[] = [];
  private readonly spot = new Vector3();
  constructor(
    readonly entry: Entry,
    model: Group,
    clip: AnimationClip,
    renderer: WebGLRenderer,
  ) {
    const {measured, about} = entry,
      sharp = renderer.capabilities.getMaxAnisotropy();
    this.root.add(model);
    this.root.position.y = -about.sinks;
    this.speed = measured.walk.length / measured.walk.seconds;
    model.traverse(part => {
      if (!(part instanceof Mesh)) return;
      part.castShadow = part.receiveShadow = true;
      part.renderOrder = -0.5; // Before the ground, much of which it hides.
      part.customDepthMaterial = new MeshDepthMaterial(); // Its own, because the one that everything shares would hold on to the pictures of an animal that has gone.
      if (part instanceof SkinnedMesh) part.frustumCulled = false; // Its outline moves with its bones.
      for (const material of [part.material].flat() as MeshStandardMaterial[]) {
        const feathers = material.name === 'feathers',
          grain = material.emissiveMap;
        if (grain) grain.colorSpace = NoColorSpace;
        inAir(material, feathers ? fray : material.name === 'skin' ? roughen : undefined);
        if (feathers) Object.assign(material, SOFT);
        else material.aoMapIntensity = 0.8; // Some light reaches even the deepest folds.
        if (!material.metalness) material.metalnessMap = null; // Nothing here is metal, so one look at the picture less.
        material.shadowSide = DoubleSide; // With the back sides alone, the sun would shine through thin folds.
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
      return [new Vector4(0, 0, 0, Math.cbrt((3 * mass) / 4000 / Math.PI))];
    });
  }
  /** Puts it into the pose that it has after so many metres. */
  at(metres: number) {
    const {length, seconds} = this.entry.measured.walk;
    this.action.time = ((((metres / length) % 1) + 1) % 1) * seconds;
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
      part.customDepthMaterial?.dispose();
      if (part instanceof SkinnedMesh) part.skeleton.dispose();
      for (const material of [part.material].flat() as Material[]) {
        for (const value of Object.values(material))
          if (value instanceof Texture) {
            value.dispose();
            (value.image as ImageBitmap | null)?.close?.();
          }
        material.dispose();
      }
    });
  }
}

/** The edges of feathers fill only some of the parts that each dot of the screen has. The blending keeps the number of them out of the finished picture. */
const SOFT = {
  alphaToCoverage: true,
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: ZeroFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
};
/** All feathers share one picture of fine barbs. It tints their colors and frays their edges. */
const fray: Change = shader => {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <alphatest_fragment>',
      `float barbs = 1.25 * texture2D(aoMap, vAoMapUv).r; // 1 on average.
diffuseColor = vec4(diffuseColor.rgb * barbs, diffuseColor.a + 1. - barbs);
diffuseColor.a += .5 * fwidth(diffuseColor.a); // The next lines would let every edge shrink by half a dot of the screen.
#include <alphatest_fragment>`,
    )
    .replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
normal *= faceDirection; // Light shines through them, so both sides look alike.`,
    );
};

/**
 * A skin reads one picture for its roughness and for how much of the sky it sees, in red. Nostrils and the slits of lids are too small
 * for the shadow that the sun throws, so what hardly sees the sky doesn't shine either.
 * Scales that are too fine for the pictures of a skin repeat all over it. The file carries them as a glow, which nothing here has, and says in blue where they show.
 */
const roughen: Change = shader => {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <emissivemap_fragment>',
      `#ifdef USE_EMISSIVEMAP
vec3 fine = texture2D(emissiveMap, vEmissiveMapUv).rgb;
normal = normalize(normal + tbn * vec3(texelRoughness.b * normalScale * (2. * fine.xy - 1.), 0.));
diffuseColor.rgb *= mix(1., 2. * fine.b, texelRoughness.b);
#endif`,
    )
    .replace(
      '#include <lights_physical_fragment>',
      `#include <lights_physical_fragment>
float shine = smoothstep(.2, .6, texelRoughness.r);
material.specularColor *= shine; material.specularColorBlended *= shine; material.specularF90 *= shine;`,
    )
    .replace('#include <map_fragment>', finer(ShaderChunk.map_fragment))
    .replace('#include <normal_fragment_maps>', finer(ShaderChunk.normal_fragment_maps));
};
/** Looks up color and relief half a step finer than usual. That comes closest to a picture with four times as many dots. A whole step flickers more. */
const finer = (chunk: string) => chunk.replace(/(vMapUv|vNormalMapUv) \)/g, '$1, -.5 )');

/** The pictures of a material, each only once. */
const pictures = ({map, normalMap, roughnessMap, metalnessMap, aoMap, emissiveMap}: MeshStandardMaterial) =>
  new Set([map, normalMap, roughnessMap, metalnessMap, aoMap, emissiveMap].filter(picture => picture !== null));

/** Makes the pictures of a model half as wide, before they go to the graphics chip. */
async function halve(model: Group) {
  const sources = new Set<Texture['source']>();
  model.traverse(part => {
    if (part instanceof Mesh)
      for (const material of [part.material].flat()) for (const {source} of pictures(material)) sources.add(source);
  });
  await Promise.all(
    Array.from(sources, async source => {
      const whole = source.data as ImageBitmap | HTMLImageElement,
        {width, height} = whole;
      const half = await createImageBitmap(whole, {
        resizeWidth: width >> 1,
        resizeHeight: height >> 1,
        resizeQuality: 'high',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      }).catch(() => null);
      if (!half) return; // This browser can't do it. Then the whole picture has to do.
      source.data = half;
      if ('close' in whole) whole.close();
    }),
  );
}

interface Wishes {
  /** Hears how much of the file has arrived, from 0 to 1. */
  tell?: (share: number) => void;
  /** For devices with little graphics memory: the pictures then take a quarter of the room. */
  halved?: boolean;
  /** Ends the download when nobody wants to see it any more. The answer is null then. */
  stop?: AbortSignal;
}
export async function loadWalker(entry: Entry, renderer: WebGLRenderer, {tell, halved, stop}: Wishes = {}) {
  const loader = new FileLoader().setResponseType('arraybuffer');
  stop?.addEventListener('abort', () => loader.abort(), {once: true});
  const file = await loader
    .loadAsync(entry.model, ({loaded, total}) => tell?.(Math.min(1, loaded / (total || 3e6))))
    .catch(reason => {
      if (stop?.aborted) return null;
      throw reason;
    });
  if (!file || stop?.aborted) return null;
  // Unpacking takes only a moment, so nothing stops it halfway.
  const {scene, animations} = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file, '');
  if (halved) await halve(scene);
  return new Walker(entry, scene, animations[0], renderer);
}
