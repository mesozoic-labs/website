// The prints that feet leave in the ground. A walk repeats exactly, so the ground can work out by itself where they are:
// nothing has to be stored, and they are right after every pause and jump.
import {
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoBlending,
  NoColorSpace,
  RedFormat,
  ShaderMaterial,
  TextureLoader,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type IUniform,
  type Texture,
  type WebGLRenderer,
} from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import type {Entry, Soles} from './walkers';

/** Who leaves prints: how far it has walked, where it is now, and since when it leaves them. `walked` and `since` are metres on its own way. */
export interface Trail {
  entry: Entry;
  walked: number;
  x: number;
  z: number;
  since: number;
}
interface Ready {
  soles: Soles;
  heights: Texture;
  target: WebGLRenderTarget;
}
/** So many walkers, feet for each of them, and steps of all feet together. */
const WALKERS = 2,
  FEET = 4,
  STEPS = 64;

const paint = (uniforms: Record<string, IUniform>, program: string) =>
  new ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
    toneMapped: false,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 at; uniform sampler2D heights; uniform vec2 dots; uniform vec4 size; uniform float rows;\n${program}`,
  });
const shape = {dots: {value: new Vector2()}, size: {value: new Vector4()}, rows: {value: 1}};

/**
 * Presses the soles into the ground of the place: gives how deep each dot lies, in metres. Mud keeps their shape and crumbles a little.
 * Loose sand slides until no wall is steeper than about 35 degrees. Working that out here keeps the files small.
 */
const press = paint(
  {heights: {value: null}, loose: {value: false}, ...shape},
  /* glsl */ `
uniform bool loose;
float chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453) - .5; }
float lumps(vec2 p) {
  vec2 a = floor(p), b = p - a, e = vec2(1., 0.);
  b *= b * (3. - 2. * b);
  return mix(mix(chance(a), chance(a + e.xy), b.x), mix(chance(a + e.yx), chance(a + e.xx), b.x), b.y);
}
void main() {
  float row = floor(at.y * rows), tall = dots.y / rows, height = 0.;
  vec2 dot = at * dots, cell = size.xy * vec2(1., rows) / dots / size.w, p = dot * cell; // Counted in depths of a print, so that every walker's ground gives way alike.
  // The walls give way: more in some places than in others, and loose sand without any clods. A crumb is never smaller than about five dots.
  float slumps = .2 + .3 * smoothstep(-.2, .2, lumps(p * .5 + 33.)), crumbles = loose ? 0. : .32 * smoothstep(-.12, .3, lumps(p * .4 + 7.)), fine = min(3.1, .18 / cell.x);
  dot += (vec2(lumps(p * 1.3), lumps(p * 1.3 + 50.)) * slumps + vec2(lumps(p * fine + 20.), lumps(p * fine + 70.)) * crumbles) / cell;
  int count = loose ? 40 : 1;
  for (int k = 0; k < count; k++) {
    // Places evenly spread over a round patch, more of them in its middle.
    float far = loose ? 1.4 * pow((float(k) + .5) / 40., .7) : 0.;
    vec2 there = clamp(dot + far * vec2(cos(float(k) * 2.4), sin(float(k) * 2.4)) / cell, vec2(.5, row * tall + .5), vec2(dots.x - .5, (row + 1.) * tall - .5));
    height += mix(size.z, size.w, textureLod(heights, there / dots, loose ? max(0., log2(.3 / cell.x)) : 0.).r) / float(count);
  }
  gl_FragColor = vec4(height + (loose ? .4 : 1.) * size.w * (.1 * lumps(p * .8 + 30.) + .05 * lumps(p * 2.3 + 90.)) * smoothstep(.02, .25, abs(height) / size.w));
}`,
);

/**
 * Works out from these heights all that the ground has to know about a dot, so that one look is enough: its slope ahead and to the side,
 * its height, and whether the sun reaches it. That stays the same because everybody walks straight ahead.
 */
const light = paint(
  {heights: {value: null}, sun: {value: new Vector3()}, ...shape},
  /* glsl */ `
uniform vec3 sun;
float deep(vec2 dot) {
  float row = floor(at.y * rows), tall = dots.y / rows;
  return texture2D(heights, clamp(dot, vec2(.5, row * tall + .5), vec2(dots.x - .5, (row + 1.) * tall - .5)) / dots).r;
}
void main() {
  vec2 dot = at * dots, cell = size.xy * vec2(1., rows) / dots;
  float here = deep(dot);
  vec3 a = vec3(deep(dot + vec2(-1., -1.)), deep(dot + vec2(0., -1.)), deep(dot + vec2(1., -1.))), b = vec3(deep(dot + vec2(-1., 1.)), deep(dot + vec2(0., 1.)), deep(dot + vec2(1., 1.)));
  vec2 slope = vec2(a.z - a.x + b.z - b.x + 2. * (deep(dot + vec2(1., 0.)) - deep(dot - vec2(1., 0.))), b.x - a.x + b.z - a.z + 2. * (b.y - a.y)) / (8. * cell);
  float steep = sun.y / max(length(sun.xz), .001), reach = (size.w - size.z) / steep, hidden = 0.;
  for (float k = 1.; k <= 24.; k++) {
    float far = k / 24. * reach;
    hidden = max(hidden, here - deep(dot + normalize(sun.xz) * far / cell) - far * steep);
  }
  gl_FragColor = vec4(.5 + .25 * slope, (here - size.z) / (size.w - size.z), 1. - smoothstep(0., .1 * size.w, hidden));
}`,
);

export function makePrints(renderer: WebGLRenderer) {
  const list = (count: number) => Array.from({length: count}, () => new Vector4());
  const at = list(WALKERS * FEET),
    are = list(WALKERS * FEET),
    landing = list(WALKERS * FEET),
    steps = list(STEPS),
    size = list(WALKERS),
    lanes = list(WALKERS);
  const uniforms: Record<string, IUniform> = {
    soleA: {value: null},
    soleB: {value: null},
    soleSize: {value: size},
    lanes: {value: lanes},
    footAt: {value: at},
    footIs: {value: are},
    footLands: {value: landing},
    footSteps: {value: steps},
  };
  const loader = new TextureLoader(),
    quad = new FullScreenQuad(),
    ready = new Map<string, Ready>();

  function make({soles, heights, target}: Ready) {
    const pressed = new WebGLRenderTarget(target.width, target.height, {type: HalfFloatType, depthBuffer: false});
    shape.dots.value.set(target.width, target.height);
    shape.size.value.set(soles.long, soles.wide, soles.low, soles.high);
    shape.rows.value = soles.feet.length;
    press.uniforms.heights.value = heights;
    light.uniforms.heights.value = pressed.texture;
    for (const [material, into] of [
      [press, pressed],
      [light, target],
    ] as const) {
      quad.material = material;
      renderer.setRenderTarget(into);
      quad.render(renderer);
    }
    renderer.setRenderTarget(null);
    pressed.dispose();
  }

  return {
    uniforms,
    /** `dented(place)` tells roughly how deep feet have pressed a place, in metres. Every program can ask that. */
    glsl: /* glsl */ `
uniform sampler2D soleA, soleB;
uniform vec4 soleSize[${WALKERS}]; // How long and wide the picture of a foot is, and the heights that it reaches from and to.
uniform vec4 lanes[${WALKERS}]; // Where a walker goes, how far its prints reach to the sides, and which feet are its own. Where both go, only the first one's prints are seen.
uniform vec4 footAt[${WALKERS * FEET}]; // Where the first step of the clip lies now, how far apart steps are, the last one that is there and the first one.
uniform vec4 footIs[${WALKERS * FEET}]; // Its first step in the list and how many follow, how many it has made before these, and how far from its print it leaves the ground.
uniform vec4 footLands[${WALKERS * FEET}]; // How far its newest step has come with landing: now, and how much less ahead and to the side. Then the row in the picture.
uniform vec4 footSteps[${STEPS}]; // How far each step lies from its even place ahead, its side, and how it is turned.
float dented(vec2 place) {
  int walker = abs(place.y - lanes[0].x) < lanes[0].y ? 0 : abs(place.y - lanes[1].x) < lanes[1].y ? 1 : -1;
  if (walker < 0) return 0.;
  vec4 lane = lanes[walker], size = soleSize[walker];
  float deep = 0.;
  for (int k = int(lane.z); k < int(lane.w); k++) {
    vec4 at = footAt[k], is = footIs[k];
    float n = floor((place.x - at.x) / at.y + .5);
    if (n > at.z || n < at.w) continue;
    vec4 step = footSteps[int(is.x + mod(n + .5, is.y))];
    vec2 way = place - vec2(at.x + n * at.y + step.x, step.y), spot = vec2(dot(way, step.zw), way.y * step.z - way.x * step.w) / size.xy + .5;
    if (min(spot.x, spot.y) <= 0. || max(spot.x, spot.y) >= 1.) continue;
    spot.y = (spot.y + footLands[k].w) / (lane.w - lane.z);
    deep = max(deep, mix(size.z, size.w, walker == 0 ? textureLod(soleA, spot, 2.).b : textureLod(soleB, spot, 2.).b));
  }
  return deep;
}`,
    /**
     * `pressed(there)` tells what feet did to the ground at the place where a view ray meets its level. Beside the tracks that costs two comparisons.
     * In a print, the ray goes on to its walls and its floor: that mostly takes 5 to 10 looks at the picture near by, 28 at the most, and one where the print is small.
     */
    seen: /* glsl */ `
struct Print {
  vec2 place; // Which place one sees there: the floor of a print lies deeper than the ground around it.
  vec2 slope; // How the ground falls ahead and to the side.
  float deep; // How deep it is pressed, in metres. Below 0 it is pushed up.
  float sun; // Whether the sun gets there past the edge of the print.
  float trodden; // Whether a foot has pressed it, from 0 to 1.
  float swells; // Whether a foot has pushed it up, from 0 to 1.
  float damp; // How damp it is, from 0 to 1: the deeper, the damper.
  float water; // How deep the water stands there that has seeped in. Below 0 there is none.
};
void tread(sampler2D soles, int walker, vec2 along, vec2 down, inout Print print) {
  vec4 lane = lanes[walker], size = soleSize[walker];
  vec2 part = vec2(1., 1. / (lane.w - lane.z));
  for (int k = int(lane.z); k < int(lane.w); k++) {
    vec4 at = footAt[k], is = footIs[k], lands = footLands[k];
    float n = floor((print.place.x - at.x) / at.y + .5);
    if (n > at.z || n < at.w) continue;
    vec4 step = footSteps[int(is.x + mod(n + .5, is.y))];
    float middle = at.x + n * at.y + step.x, chance = fract(sin(mod(n + is.z, 256.) * 12.99 + float(k) * 4.7) * 437.58);
    vec2 way = print.place - vec2(middle, step.y), turn = step.zw;
    way = vec2(dot(way, turn), way.y * turn.x - way.x * turn.y);
    vec2 spot = (way + .1 * size.w * sin(way.yx / size.w * vec2(1.9, 1.6) + chance * vec2(40., 70.))) / size.xy + .5;
    if (spot.x <= 0. || spot.x >= 1. || spot.y <= 0. || spot.y >= 1.) continue;
    vec4 seen = textureGrad(soles, vec2(spot.x, spot.y + lands.w) * part, along / size.xy * part, down / size.xy * part);
    float grow = .9 + .2 * chance;
    // The newest print grows as the foot comes down on it.
    if (n == at.z) grow *= smoothstep(-.02, .03, lands.x - dot(lands.yz, way));
    float deep = mix(size.z, size.w, seen.b) * grow, spill = min(0., deep) / (.7 * size.z);
    vec2 slope = (seen.rg - .5) * 4. * grow;
    slope = vec2(slope.x * turn.x - slope.y * turn.y, slope.x * turn.y + slope.y * turn.x);
    // A later foot wipes out what was there, and what it pushes up spills into the older print next to it.
    float over = deep > 0. ? min(1., grow) * smoothstep(0., .06 * size.w, deep) : min(1., spill);
    print.slope = print.slope * (1. - over) + slope * (spill > 0. && spill < 1. ? 1. - max(0., print.deep) / (.7 * size.z) : 1.);
    print.deep = print.deep * (1. - over) + deep;
    print.sun = mix(print.sun, 1., over) * mix(1., seen.a, min(1., grow));
    print.trodden = max(print.trodden * (1. - over), smoothstep(-.05, .3, deep / size.w));
    print.swells = max(print.swells * (1. - over), min(1., spill));
    print.water = mix(print.water, size.w * (1.1 - .55 * smoothstep(.3, 1., fract(chance * 7.)) * smoothstep(1., 7., is.w - middle)), over);
  }
}
Print pressed(vec3 there) {
  vec2 along = dFdx(there.xz), down = dFdy(there.xz);
  Print none = Print(there.xz, vec2(0.), 0., 1., 0., 0., 0., 1.), print = none;
  int walker = abs(there.z - lanes[0].x) < lanes[0].y ? 0 : abs(there.z - lanes[1].x) < lanes[1].y ? 1 : -1;
  if (walker < 0) { none.water = -1.; return none; }
  vec3 ray = there - cameraPosition;
  float most = 1.1 * soleSize[walker].w, small = smoothstep(.2, .4, length(along) / most);
  vec2 lean = ray.xz / max(.18 * length(ray), -ray.y) * (1. - small);
  float move = most / clamp(2. * length(lean), 3., 10.), t = 0., from = 0., above = 0., to = -1., below = 0.;
  for (int k = 0; k < 14; k++) {
    // While it searches, it looks at the ground as softly as its steps are long. Otherwise it would miss narrow ridges here and there.
    vec2 soft = to < 0. && k > 0 ? lean * move : down;
    print = none; print.place += lean * t;
    if (walker == 0) tread(soleA, 0, along, soft, print); else tread(soleB, 1, along, soft, print);
    float gap = print.deep - t; // How far above the ground the ray still is.
    if (small == 1. || k == 0 && gap <= 0. || to > 0. && abs(gap) < .015 * most) break;
    if (gap > 0.) { from = t; above = gap; } else { to = t; below = gap; }
    t = to < 0. ? min(most, t + move) : mix(from, to, above / (above - below));
  }
  print.water = print.deep - print.water;
  print.damp = print.trodden * mix(.5, .9, smoothstep(0., .8, print.deep / soleSize[walker].w));
  return print;
}`,

    /** Gets the soles of a walker ready. One without them leaves no prints. */
    async load({id, soles}: Entry) {
      if (!soles || ready.has(id)) return;
      const heights = await loader.loadAsync(soles.picture),
        {width, height} = heights.image as HTMLImageElement;
      heights.flipY = false;
      heights.colorSpace = NoColorSpace;
      heights.format = RedFormat;
      heights.anisotropy = 1;
      if (ready.has(id)) {
        heights.dispose();
        return;
      } // It was asked for twice.
      const target = new WebGLRenderTarget(width, height, {
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
        magFilter: LinearFilter,
        anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
        depthBuffer: false,
      });
      const one = {soles, heights, target};
      ready.set(id, one);
      make(one);
    },
    /** Tells where the sun stands, and whether the ground is loose sand or mud. */
    lie(sun: Vector3, loose: boolean) {
      light.uniforms.sun.value.copy(sun);
      press.uniforms.loose.value = loose;
      for (const one of ready.values()) make(one);
    },

    set(trails: Trail[]) {
      let next = 0;
      for (let t = 0; t < WALKERS; t++) {
        const trail = trails[t],
          one = trail && ready.get(trail.entry.id);
        lanes[t].set(0, -1, 0, 0);
        if (!one) continue;
        const {
            soles: {feet, long, wide, low, high},
            target,
          } = one,
          {walked, x, z, since} = trail,
          {length} = trail.entry.measured.walk;
        const rounds = Math.floor(walked / length),
          rest = walked - rounds * length,
          from = t * FEET;
        uniforms[t ? 'soleB' : 'soleA'].value = target.texture;
        size[t].set(long, wide, low, high);
        let reach = 0;
        feet.slice(0, FEET).forEach((foot, f) => {
          const count = foot.steps.length,
            apart = length / count,
            mean = (value: (step: Soles['feet'][number]['steps'][number], i: number) => number) =>
              foot.steps.reduce((sum, step, i) => sum + value(step, i), 0) / count;
          if (next + count > STEPS) {
            at[from + f].set(0, 1, -1, 0);
            return;
          } // No room for its steps in the list: this foot leaves no prints.
          const base = mean(({ahead}, i) => ahead - i * apart);
          // Its last step that is there, and the first one since it walks here. Both are counted from the first step of the clip.
          const last = Math.max(...foot.steps.map(({lands}, i) => i + count * Math.floor((rest - lands) / length)));
          const first = Math.min(
            ...foot.steps.map(({lands}, i) => i + count * Math.ceil((since - rounds * length - lands) / length)),
          );
          const newest = foot.steps[((last % count) + count) % count].lands + Math.floor(last / count) * length,
            [middle, ahead, side] = foot.settles;
          at[from + f].set(x + base - rest, apart, last, Math.max(-1e6, first));
          are[from + f].set(next, count, (rounds * count) % 256, x + mean(({ahead, leaves}) => ahead - leaves));
          landing[from + f].set(rest - newest - middle, ahead, side, f);
          for (const [i, {ahead, side, turn}] of foot.steps.entries()) {
            steps[next++].set(ahead - i * apart - base, z + side, Math.cos(turn), Math.sin(turn));
            reach = Math.max(reach, Math.abs(side) + wide * 0.6);
          }
        });
        lanes[t].set(z, reach, from, from + Math.min(FEET, feet.length));
      }
    },
  };
}
export type Prints = ReturnType<typeof makePrints>;
