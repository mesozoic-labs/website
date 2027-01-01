// The misty air, or the water of the sea. One formula colors the sky and everything that fades into it, so nothing far away has an edge.
import {
  BackSide,
  Color,
  Mesh,
  ShaderChunk,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type Material,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from 'three';

export interface Air {
  /** The colors at the horizon and overhead, and what the sun adds around itself. They show exactly like this. */
  low: string;
  high: string;
  glow: string;
  /** How far one sees clearly, how much farther two thirds are hidden, and how high the mist reaches, in metres. */
  clear: number;
  thick: number;
  top: number;
  /** In dry air the sky turns from `low` to `high` nearer to the horizon: at so many times the height. Without this it is 1. */
  dry?: number;
  /** Trees beyond the land, so that nobody sees where it ends: their color in the haze, that of the ground before them, and how high the highest one is, as a share of how far away it stands. */
  far?: {trees: string; ground: string; high: number};
  /** Only water needs these: its color looking down and how fast each color is lost. */
  deep?: string;
  lost?: [number, number, number];
  /** Haze starts at once (1). Mist hides little nearby and all at once farther away (2). */
  curve?: number;
}

/** What every material in the air can read. Other parts of the scene may add to it before the first picture. */
export const shared = {
  airLow: {value: new Color()},
  airHigh: {value: new Color()},
  airDeep: {value: new Color()},
  airGlow: {value: new Color()},
  airSun: {value: new Vector3()},
  airTrees: {value: new Color()},
  airGround: {value: new Color()},
  airFarHigh: {value: 0},
  airClear: {value: 0},
  airThick: {value: 1},
  airTop: {value: 1},
  airLost: {value: new Vector3(1, 1, 1)},
  airCurve: {value: 2},
  airDry: {value: 1},
  airVeil: {value: 0},
  net: {value: null as Texture | null},
  netBright: {value: 0},
  netAt: {value: new Vector3()},
};

export const airGlsl = /* glsl */ `
uniform vec3 airLow, airHigh, airDeep, airGlow, airTrees, airGround, airSun, airLost;
uniform float airFarHigh, airClear, airThick, airTop, airCurve, airDry, airVeil;
vec3 airColor(vec3 way) {
  float sun = max(dot(way, airSun), 0.);
  vec3 low = airLow;
  if (airFarHigh > 0. && way.y < airFarHigh) { // All land fades into the ground beyond it, and that into the trees that stand far behind.
    // The nearer plain is sandy. A shallow dip in the tree line lets the pale ground show through between groups.
    vec3 land = airGround;
    if (way.y > -.08) {
      float around = atan(way.z, way.x), groups = .5 + .28 * sin(11. * around + 1.) + .22 * sin(29. * around + 2.);
      float edge = .002 * sin(7. * around) + .001 * sin(33. * around);
      float high = (way.y - edge) / airFarHigh, shown = 1. - smoothstep(0., .14, high);
      // Three broken rows of tapering conifers. The more distant rows show through the gaps as paler silhouettes.
      if (high > 0.) for (float row = 0.; row < 3.; row++) {
        float count = 330. + 230. * row, at = around / 6.2831853 * count, tree = floor(at);
        float tall = fract(sin(mod(tree, count) * 12.9898 + count) * 43758.5453), wide = .22 + .23 * fract(tall * 131.);
        float aside = abs(at - tree - mix(wide, 1. - wide, fract(tall * 57.))) / wide;
        float spray = .88 + .08 * sin(17. * at + 7. * tall) + .04 * sin(47. * at);
        float top = (.28 + .55 * tall) * smoothstep(.25, .75, groups + .45 * (tall - .4)) * max(0., 1. - aside * aside) * spray;
        shown = max(shown, (.88 - .17 * row) * (1. - smoothstep(max(0., top - .06), top + .06, high)));
      }
      vec3 plain = mix(airLow, airGround, .69 + .31 * smoothstep(-.004, .078, -way.y + edge));
      land = mix(mix(airLow, airTrees, shown), plain, smoothstep(0., .009, edge - way.y));
    }
    low = mix(airLow, land, 1. - airVeil);
  }
  return mix(mix(low, airDeep, smoothstep(0., .8, -way.y)), airHigh, smoothstep(.02, .62, way.y * airDry)) + airGlow * (.5 * pow(sun, 6.) + .5 * pow(sun, 48.));
}
/** How much of what lies at the end of this ray is hidden. The mist lies on the ground and gets thinner with height. */
float airHides(vec3 ray) {
  float rise = ray.y / airTop, far = length(ray) * exp(-max(cameraPosition.y, 0.) / airTop);
  far *= abs(rise) < .001 ? 1. : (1. - exp(-rise)) / rise;
  float mist = max(0., far - airClear) / airThick;
  return max(max(airVeil, smoothstep(90., 118., length(ray))), 1. - exp(-pow(mist, airCurve))); // The land ends at 128 m.
}
/** The same for red, green and blue light. Water swallows red first. */
vec3 airTakes(vec3 ray) { return 1. - pow(vec3(1. - airHides(ray)), airLost); }`;
/** Shallow water: the net of light that waves throw onto everything. Its picture, how strong it is, and x, z and seconds, so that it moves. */
export const net = {picture: shared.net, bright: shared.netBright, at: shared.netAt};
const netGlsl = /* glsl */ `
uniform sampler2D net; uniform float netBright; uniform vec3 netAt;
/** How much sunlight the waves let fall here. It is 1 on average. */
float netLight(vec3 here) {
  if (netBright <= 0.) return 1.;
  vec2 spot = here.xz - here.y * airSun.xz / airSun.y + netAt.xy;
  float one = texture2D(net, spot / 1.6 + netAt.z * vec2(.021, .013)).r, other = texture2D(net, spot.yx / 2. - netAt.z * vec2(.017, .024)).r;
  return 1. + netBright * (min(one, other) * 6.8 - 1.);
}`;
/** Puts a piece of program where three.js adds up the light of the sun, and of nothing else. */
export function inSunlight(piece: string) {
  const sun = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',
    adds = 'RE_Direct( directLight',
    [before, after] = ShaderChunk.lights_fragment_begin.split(sun);
  if (!after?.includes(adds)) throw new Error('three.js has changed how it adds up the light of the sun');
  ShaderChunk.lights_fragment_begin =
    before + sun + after.replace(adds, () => `#ifdef USE_FOG\n${piece}\n#endif\n${adds}`);
}
inSunlight('directLight.color *= netLight( cameraPosition + vAir );'); // The waves gather it.
// three.js puts these four pieces into the program of every material that knows fog.
ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vAir;\n#endif';
ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvAir = mvPosition.xyz * mat3(viewMatrix);\n#endif';
ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\nvarying vec3 vAir; // From the camera to this place, in metres.\n${airGlsl}\n${netGlsl}\n#endif`;
ShaderChunk.fog_fragment =
  '#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, airColor(normalize(vAir)), airTakes(vAir));\n#endif';

export type Change = (shader: WebGLProgramParametersWithUniforms) => void;
/** Puts a material into the air. Every material needs this. `change` may alter its program further. */
export function inAir<M extends Material>(material: M, change?: Change) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, shared);
    change?.(shader);
  };
  material.customProgramCacheKey = () => String(change); // Materials with the same change can share a program, others can't.
  return material;
}

/** What the visitor sees where nothing stands. */
export function makeSky() {
  const sky = new Mesh(
    new SphereGeometry(1, 48, 24),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
      uniforms: shared,
      vertexShader:
        'varying vec3 vAir;\nvoid main() { vAir = position; gl_Position = (projectionMatrix * vec4(mat3(viewMatrix) * position, 1.)).xyww; }',
      fragmentShader: `varying vec3 vAir;
${airGlsl}
float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() { gl_FragColor = vec4(airColor(normalize(vAir)) + (grain(gl_FragCoord.xy) - .5) / 255., 1.); }`,
    }),
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  return sky;
}

const colors = [shared.airLow, shared.airHigh, shared.airDeep, shared.airGlow, shared.airTrees, shared.airGround].map(
  ({value}) => ({value, from: new Color(), to: new Color()}),
);
/** The air of another place. Its colors follow with turnAir(). */
export function setAir(air: Air, sun: Vector3) {
  [air.low, air.high, air.deep ?? air.low, air.glow, air.far?.trees ?? air.low, air.far?.ground ?? air.low].forEach(
    (text, k) => {
      colors[k].from.copy(colors[k].value);
      colors[k].to.setStyle(text).convertLinearToSRGB(); // The colors are written as they show, so they must not be converted.
    },
  );
  shared.airSun.value.copy(sun).normalize();
  shared.airClear.value = air.clear;
  shared.airThick.value = air.thick;
  shared.airTop.value = air.top;
  shared.airLost.value.set(...(air.lost ?? [1, 1, 1]));
  shared.airCurve.value = air.curve ?? 2;
  shared.airDry.value = air.dry ?? 1;
  shared.airFarHigh.value = air.far?.high ?? 0;
}

/** Turns the colors of the last place, 0, into those of this one, 1. */
export function turnAir(share: number) {
  for (const {value, from, to} of colors) value.lerpColors(from, to, share);
}

/** Hides everything in mist, from 0 (clear) to 1 (nothing but mist). */
export const veil = shared.airVeil;
