// The shade of the plants. A picture of the whole land says how much sun and sky they leave to each place, written by
// tools/floodplain/plants.py. The shadow map only reaches a few metres around the animal, and leaves high above the ground
// throw soft shadows, not sharp ones. So trees are only in this picture, and low plants are in it where the map ends.
import {DataTexture, RepeatWrapping, ShaderChunk, TextureLoader, Vector3, type Texture, type WebGLRenderer} from 'three';
import {shared} from './air';

const open = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
open.needsUpdate = true;
/** The picture: red is the sun behind trees, green the sun behind low plants, blue the sky. And how far a shadow falls along x and z for each metre of height, and how far the animal has come. */
const own = {landShade: {value: open as Texture}, landSun: {value: new Vector3()}};
Object.assign(shared, own);

/** Every material in the air gets this shade by itself. PLANT marks the plants, which know their own. */
export function shadeEverything(world: number) {
  if (ShaderChunk.lights_pars_begin.includes('landShade')) return;
  ShaderChunk.lights_pars_begin += `
#ifdef USE_FOG
uniform sampler2D landShade; uniform vec3 landSun;
/** How much sun gets past the trees, how much gets past the low plants, and how much of the sky is open here. */
vec3 shadeHere() {
  vec3 here = cameraPosition + vAir;
  vec3 seen = texture2D(landShade, (here.xz + vec2(landSun.z, 0.) - landSun.xy * here.y) / ${world.toFixed(1)} + .5).rgb;
  #ifdef PLANT
  return vec3(mix(seen.r, 1., smoothstep(2.5, 7., here.y)), 1., 1.);
  #else
  return mix(seen, vec3(mix(seen.r, 1., smoothstep(2.5, 7., here.y)), 1., 1.), smoothstep(.1, .4, here.y));
  #endif
}
#endif`;
  const direct = '\n\t\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
  const start = ShaderChunk.lights_fragment_begin.indexOf('NUM_DIR_LIGHTS > 0'), at = ShaderChunk.lights_fragment_begin.indexOf(direct, start);
  if (start < 0 || at < 0) throw new Error('three.js has changed how it adds up the light of the sun');
  // Where the shadow map holds the low plants, the picture must not darken the ground a second time.
  ShaderChunk.lights_fragment_begin = `${ShaderChunk.lights_fragment_begin.slice(0, at)}
		#ifdef USE_FOG
		directLight.color *= shade.r;
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		shadeMap = abs( vDirectionalShadowCoord[ i ].xy / vDirectionalShadowCoord[ i ].w - .5 );
		directLight.color *= mix( shade.g, 1., receiveShadow ? smoothstep( .49, .42, max( shadeMap.x, shadeMap.y ) ) : 0. );
		#else
		directLight.color *= shade.g;
		#endif
		#endif
${ShaderChunk.lights_fragment_begin.slice(at)}`.replace('IncidentLight directLight;', 'IncidentLight directLight;\n#ifdef USE_FOG\nvec3 shade = shadeHere(); vec2 shadeMap;\n#endif');
  ShaderChunk.lights_fragment_end += '\n#ifdef USE_FOG\nreflectedLight.indirectDiffuse *= shade.b; reflectedLight.indirectSpecular *= shade.b;\n#endif';
}

/** Loads the picture of a place, if it has one. It counts as soon as `at` is called. */
export async function makeShade(renderer: WebGLRenderer, address: string | undefined, sun: Vector3) {
  const picture = address ? await new TextureLoader().loadAsync(address) : null;
  if (picture) { picture.wrapS = picture.wrapT = RepeatWrapping; picture.flipY = false; picture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); }
  return {
    at(metres: number, world: number) { own.landShade.value = picture ?? open; own.landSun.value.set(sun.x / sun.y, sun.z / sun.y, metres % world); },
    dispose() { if (own.landShade.value === picture) own.landShade.value = open; picture?.dispose(); },
  };
}
