// The shade of the plants. A picture of the whole land says how much sun and sky they leave to each place, written by
// the plants.py of that place. The shadow map only reaches a few metres around the animal, and leaves high above the ground
// throw soft shadows, not sharp ones. So trees are only in this picture, and low plants are in it where the map ends.
import {
  DataTexture,
  RepeatWrapping,
  ShaderChunk,
  TextureLoader,
  Vector3,
  type Texture,
  type WebGLRenderer,
} from 'three';
import {inSunlight, shared} from './air';
import {mapMiddle} from './light';

const open = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
open.needsUpdate = true;
/** The picture: red is the sun behind trees, green the sun behind low plants, blue the sky. How far a shadow falls along x and z for each metre of height, and how far the animal has come. And how far from its lane the land may be high. */
const own = {landShade: {value: open as Texture}, landSun: {value: new Vector3()}, landLane: {value: 1e6}};
Object.assign(shared, own, {mapMiddle});

/** Every material in the air gets this shade by itself. PLANT marks the plants, which know their own. */
export function shadeEverything(world: number) {
  if (ShaderChunk.lights_pars_begin.includes('landShade')) return;
  ShaderChunk.lights_pars_begin += `
#ifdef USE_FOG
uniform sampler2D landShade; uniform vec3 landSun; uniform float landLane; uniform vec4 mapMiddle;
/** How much sun gets past the trees, how much gets past the low plants, and how much of the sky is open here. */
vec3 shadeHere() {
  vec3 here = cameraPosition + vAir;
  vec3 seen = texture2D(landShade, (here.xz + vec2(landSun.z, 0.) - landSun.xy * here.y) / ${world.toFixed(1)} + .5).rgb;
  #ifdef PLANT
  return vec3(mix(seen.r, 1., smoothstep(2.5, 7., here.y)), 1., 1.);
  #else
  float above = abs(here.z) > landLane ? 0. : smoothstep(.1, .4, here.y); // How far this is above the ground: only animals stand out of it, and they stay on their lane.
  return mix(seen, vec3(mix(seen.r, 1., smoothstep(2.5, 7., here.y)), 1., 1.), above);
  #endif
}
#endif`;
  // Where the shadow map holds the low plants, which is only around the animal, the picture must not darken the ground a second time.
  inSunlight(`directLight.color *= shade.r;
#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
shadeMap = abs( vDirectionalShadowCoord[ i ].xy / vDirectionalShadowCoord[ i ].w - mapMiddle.xy ) * mapMiddle.zw;
directLight.color *= mix( shade.g, 1., receiveShadow ? 1. - smoothstep( .42, .49, max( shadeMap.x, shadeMap.y ) ) : 0. );
#else
directLight.color *= shade.g;
#endif`);
  ShaderChunk.lights_fragment_begin = ShaderChunk.lights_fragment_begin.replace(
    'IncidentLight directLight;',
    'IncidentLight directLight;\n#ifdef USE_FOG\nvec3 shade = shadeHere(); vec2 shadeMap;\n#endif',
  );
  ShaderChunk.lights_fragment_end +=
    '\n#ifdef USE_FOG\nreflectedLight.indirectDiffuse *= shade.b; reflectedLight.indirectSpecular *= shade.b;\n#endif';
}

/** Loads the picture of a place, if it has one. It counts as soon as `at` is called. `high` says that the land itself rises above what counts as low here. */
export async function makeShade(renderer: WebGLRenderer, address: string | undefined, sun: Vector3, high = false) {
  const picture = address ? await new TextureLoader().loadAsync(address) : null;
  if (picture) {
    picture.wrapS = picture.wrapT = RepeatWrapping;
    picture.flipY = false;
    picture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  }
  return {
    at(metres: number, world: number) {
      own.landShade.value = picture ?? open;
      own.landSun.value.set(sun.x / sun.y, sun.z / sun.y, metres % world);
      own.landLane.value = high ? 12 : 1e6;
    },
    dispose() {
      if (own.landShade.value === picture) own.landShade.value = open;
      picture?.dispose();
    },
  };
}
