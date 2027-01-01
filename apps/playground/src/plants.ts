// Everything that grows and lies on the land. The land repeats, so each plant comes back after WORLD metres.
// A plant is a list of pieces with four corners, written by the plants.py of its place. All pieces lie in one table, and the
// program of the graphics chip reads their corners from there. So a single call can draw plants of every kind.
import {
  BufferAttribute,
  CustomBlending,
  DataTexture,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  MeshDepthMaterial,
  MeshLambertMaterial,
  NearestFilter,
  OneFactor,
  RepeatWrapping,
  RGBAIntegerFormat,
  Sphere,
  SRGBColorSpace,
  TextureLoader,
  UnsignedIntType,
  Vector2,
  ZeroFactor,
  type OrthographicCamera,
  type PerspectiveCamera,
  type Vector3,
  type WebGLProgramParametersWithUniforms,
  type WebGLRenderer,
} from 'three';
import {inAir, shared} from './air';
import {WORLD} from './ground';
import {mapMiddle, toSun} from './light';
import type {PlaceEntry} from './places';
import {makeShade, shadeEverything} from './shade';

/** What plants.bin says about itself. */
interface About {
  kinds: {name: string; pieces: number}[];
  plants: number;
}
/** The table is so many corners wide, and a length in it counts so many metres. */
const TABLE = 256,
  REACH = 32767 / 1600;
/** From so many metres on, nothing is left of the shapes of trees in the mist. */
const SHAPES = 72;
/** Shadows and what puddles mirror are drawn with fewer pieces: as if seen from so many metres at least, and from so many times as far. */
const PLAIN = new Vector2(0, 1),
  MIRRORED = new Vector2(0, 1.8),
  SHADOW = new Vector2(10.5, 1);
shadeEverything(WORLD);

/** Unpacks plants.bin: the table of all corners, and where each plant stands. */
async function read(address: string) {
  const answer = await fetch(address);
  if (!answer.ok || !answer.body) throw new Error(`${address}: ${answer.status}`);
  const data = await new Response(answer.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
  const text = new DataView(data).getUint32(0, true),
    about: About = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, text)));
  const corners = 4 * about.kinds.reduce((sum, kind) => sum + kind.pieces, 0),
    rows = Math.ceil(corners / TABLE);
  // Each corner takes 16 bytes. In the file, the first byte of every corner comes first, then every second one, each as the step from the one before.
  const packed = new Uint8Array(data, 4 + text),
    table = new Uint8Array(16 * TABLE * rows);
  for (let byte = 0, k = 0; byte < 16; byte++)
    for (let corner = 0, sum = 0; corner < corners; corner++)
      table[16 * corner + byte] = sum = (sum + packed[k++]) & 255;
  const from = 4 + text + 16 * corners,
    places = new Int16Array(data, from, 3 * about.plants),
    looks = new Uint8Array(data, from + 6 * about.plants);
  return {about, table, rows, places, looks};
}

const vertex = /* glsl */ `
uniform highp usampler2D pieces;
uniform float seconds;
uniform vec2 coarse; // Seen as if from so many metres at least, and from so many times as far.
attribute vec4 plantAt; // x, y, z and how it is turned.
attribute vec4 plantLook; // Its size, below 0 if mirrored. How many pieces it has here, plus how much of it shows. Where they begin, plus its tone. How far away it seems.
varying vec4 vPlant; // How open the sky is here, how much of it shows, whether this is wood (0), a card (1) or a leaf (2), and its tone.
uvec4 cornerOf(int k) { return texelFetch(pieces, ivec2(k % ${TABLE}, k / ${TABLE}), 0); }
vec3 placeOf(uvec4 corner) { return vec3(unpackSnorm2x16(corner.x), unpackSnorm2x16(corner.y).x) * ${REACH.toFixed(5)}; }`;
const placed = /* glsl */ `
int plantFirst = int(plantLook.z), plantCorner = int(position.x);
uvec4 corner = cornerOf(plantFirst + plantCorner);
float far = min(max(plantLook.w, coarse.x) * coarse.y, 110.), soft = 1. + .07 * far;
// Each piece is there from one distance to another. In between it grows out of its middle, and shrinks into it again.
float grown = clamp((far - float((corner.w >> 16) & 255u) * .5) / soft + 1., 0., 1.) * clamp((float(corner.w >> 24) * .5 - far) / soft + 1., 0., 1.);
if (plantCorner >= 4 * int(plantLook.y)) grown = 0.;
vec3 spot = placeOf(corner);
if (grown < 1.) spot = mix((spot + placeOf(cornerOf(plantFirst + (plantCorner ^ 3)))) * .5, spot, grown);
vec2 eight = vec2((corner.y >> 16) & 255u, corner.y >> 24) / 127.5 - 1.;
vec3 plantNormal = vec3(eight.x, 1. - abs(eight.x) - abs(eight.y), eight.y);
if (plantNormal.y < 0.) plantNormal.xz = (1. - abs(eight.yx)) * vec2(eight.x < 0. ? -1. : 1., eight.y < 0. ? -1. : 1.);
vMapUv = unpackUnorm2x16(corner.z) * 2.;
vPlant = vec4(float((corner.w >> 2) & 63u) / 63., fract(plantLook.y) * 1.002, float(corner.w & 3u), fract(plantLook.z));
// The wind: the whole plant sways slowly, and its leaves tremble a little.
float sway = float((corner.w >> 8) & 255u) / 255. * .12, moment = plantAt.w * 5. + dot(spot, vec3(.31, .2, .27));
vec3 blown = sway * vec3(sin(seconds * .9 + moment) + .4 * sin(seconds * 2.3 + moment * 3.), 0., .7 * cos(seconds * .7 + moment * 1.3) + .4 * sin(seconds * 2.9 + moment * 4.));
if (vPlant.z > .5) blown += sway * .35 * sin(seconds * vec3(5.1, 4.3, 4.7) + dot(spot, vec3(9., 7., 8.)));
float size = abs(plantLook.x), turnCos = cos(plantAt.w), turnSin = sin(plantAt.w);
if (plantLook.x < 0.) { spot.x = -spot.x; plantNormal.x = -plantNormal.x; }
mat2 turned = mat2(turnCos, -turnSin, turnSin, turnCos);
spot.xz = turned * spot.xz; plantNormal.xz = turned * plantNormal.xz;
vec3 plantSpot = spot * size + blown * size + plantAt.xyz;
// Nothing may hang right in front of the eye.
vPlant.y *= smoothstep(.7, 2.6, distance(plantSpot, cameraPosition));`;
/** Leaves away what does not show. The pattern stays the same in every picture, so it does not flicker. */
const dither = /* glsl */ `
varying vec4 vPlant;
float speck(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }`;

/** Puts the corners of the plants into the program of a material. */
function plantVertex(shader: WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${vertex}`)
    .replace('#include <uv_vertex>', placed)
    .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = plantNormal;')
    .replace('#include <begin_vertex>', 'vec3 transformed = plantSpot;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${dither}`);
}

export async function makePlants(renderer: WebGLRenderer, {place, file}: PlaceEntry) {
  const sun = toSun(place.light),
    [{about, table, rows, places, looks}, picture, soft] = await Promise.all([
      read(file('plants.bin')),
      new TextureLoader().loadAsync(file('leaves.webp')),
      makeShade(renderer, file('shade.webp'), sun, place.ground.high > 0.4),
    ]);
  const far = place.plants?.far ?? 0; // In clear air, plants are seen so far away. 0 stands for mist.
  picture.colorSpace = SRGBColorSpace;
  picture.flipY = false;
  picture.wrapS = RepeatWrapping;
  picture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const pieces = new DataTexture(new Uint32Array(table.buffer), TABLE, rows, RGBAIntegerFormat, UnsignedIntType);
  pieces.minFilter = pieces.magFilter = NearestFilter;
  pieces.needsUpdate = true;
  const uniforms = {pieces: {value: pieces}, seconds: {value: 0}},
    coarse = {value: PLAIN};

  const material = inAir(
    new MeshLambertMaterial({
      map: picture,
      side: DoubleSide,
      alphaToCoverage: true,
      // How much of a dot is covered must not end up in the picture itself, or the page would shine through it.
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: ZeroFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
    }),
    shader => {
      Object.assign(shader.uniforms, uniforms, {coarse});
      plantVertex(shader);
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
vec4 seen = texture2D(map, vMapUv);
float wood = step(vPlant.z, .5), cover = max(seen.a, wood);
if (vPlant.z > .5 && vPlant.z < 1.5) cover *= smoothstep(.04, .3, abs(dot(normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))), normalize(vViewPosition)))); // Cards seen from their edge would show as lines.
// Close by, the edges are sharp. Farther away, the cover says how many of the dot's parts are filled, so that far crowns do not get thin.
cover = clamp((cover - .5) / clamp(fwidth(cover) * 1.2, .25, 1.) + .5, 0., 1.);
diffuseColor.rgb *= seen.rgb * mix(vec3(.80, .92, .94), vec3(1.05, 1.06, 1.02), vPlant.w);`,
        )
        .replace(
          '#include <alphatest_fragment>',
          `
float speckle = speck(gl_FragCoord.xy);
#ifdef SOFT // Each dot has several parts here, and the cover says how many of them are filled.
diffuseColor.a = cover * vPlant.y;
if (diffuseColor.a < .99) diffuseColor.a = clamp(diffuseColor.a + (speckle - .5) * .25, 0., 1.);
if (diffuseColor.a < .125) discard;
#else
if (cover < .35 + .3 * speckle || vPlant.y < speckle) discard;
#endif`,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
vec3 normal = normalize(vNormal);
if (vPlant.z > 1.5 && dot(normal, vViewPosition) < 0.) normal = -normal; // A leaf has two sides.
vec3 nonPerturbedNormal = normal;`,
        )
        .replace(
          '#include <fog_fragment>',
          `
#ifdef CLEAR
// Where the land ends, trees turn gray like those that stand beyond it, and only then into the sky. Otherwise one would see ghosts of trees for a long time.
float away = length(vAir); vec3 way = vAir / away;
vec3 behind = mix(airColor(way), airTrees, .75 * (1. - airVeil) * smoothstep(72., 96., away) * (1. - smoothstep(96., 117., away)) * smoothstep(0., .01, way.y));
gl_FragColor.rgb = mix(gl_FragColor.rgb, behind, airHides(vAir));
#else
// High up, the mist in front of a crown begins sooner, and it is darker than the sky behind. So trees turn into soft gray shapes, and the animal stands out.
vec3 way = normalize(vAir), veil = airColor(way);
float away = length(vAir), high = smoothstep(1.5, 9., cameraPosition.y + vAir.y) * (1. - airVeil), clear = (1. - airHides(vAir)) * (1. - .48 * high * smoothstep(4., 22., away));
high *= 1. - smoothstep(${(0.6 * SHAPES).toFixed(1)}, ${SHAPES.toFixed(1)}, away); // Farther away they are gone.
gl_FragColor.rgb = mix(mix(veil, vec3(dot(veil, vec3(.33))) * .90, high), gl_FragColor.rgb, clear);
#endif`,
        )
        .replace(
          '#include <lights_lambert_pars_fragment>',
          `
varying vec3 vViewPosition;
struct LambertMaterial { vec3 diffuseColor; float specularStrength; };
void sunOnPlant(const in IncidentLight light, const in vec3 at, const in vec3 normal, const in vec3 look, const in vec3 coat, const in LambertMaterial material, inout ReflectedLight sum) {
  float facing = dot(normal, light.direction), leafy = step(.5, vPlant.z), single = step(1.5, vPlant.z);
  vec3 sun = light.color * RECIPROCAL_PI * smoothstep(0., .9, vPlant.x + .1);
  sum.directDiffuse += sun * material.diffuseColor * max(0., mix(facing, facing * .85 + .15, leafy));
  // Light shines through the leaves when the sun stands behind them, and their skin shines a little.
  float behind = max(0., dot(-look, light.direction));
  sum.directDiffuse += leafy * sun * material.diffuseColor * vec3(.95, 1.15, .4) * (.45 * max(0., -facing) * mix(.4, 1., single) + .5 * behind * behind * behind);
  sum.directDiffuse += single * sun * .11 * pow(max(dot(normal, normalize(look + light.direction)), 0.), 9.);
}
void skyOnPlant(const in vec3 irradiance, const in vec3 at, const in vec3 normal, const in vec3 look, const in vec3 coat, const in LambertMaterial material, inout ReflectedLight sum) {
  // Leaves have a skin that mirrors the pale sky a little. Without it they would be far too green.
  float shine = vPlant.z < .5 ? 0. : vPlant.z < 1.5 ? .032 : .008 + .10 * pow4(1. - abs(dot(normal, look)));
  sum.indirectDiffuse += irradiance * RECIPROCAL_PI * (material.diffuseColor + shine) * vPlant.x;
}
#define RE_Direct sunOnPlant
#define RE_IndirectDiffuse skyOnPlant`,
        );
    },
  );
  material.defines = {PLANT: '', ...(renderer.getContextAttributes().antialias && {SOFT: ''}), ...(far && {CLEAR: ''})};
  const shade = new MeshDepthMaterial();
  shade.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms, {coarse: {value: SHADOW}, mapMiddle});
    plantVertex(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', 'uniform vec4 mapMiddle;\n#include <common>')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvPlant.xw = (gl_Position.xy * .5 + .5 - mapMiddle.xy) * mapMiddle.zw;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <map_fragment>', 'diffuseColor.a = vPlant.z < .5 ? 1. : texture2D(map, vMapUv).a;')
      .replace(
        '#include <alphatest_fragment>',
        'if (diffuseColor.a < .5 || speck(gl_FragCoord.xy) > vPlant.y || max(abs(vPlant.x), abs(vPlant.w)) > .5) discard;',
      );
  };

  // ---------- calls: each draws the plants that need about as many pieces ----------
  const kinds: {first: number; needs: Uint16Array; high: number; wide: number}[] = [],
    corner = new Int16Array(table.buffer);
  let most = 0,
    first = 0;
  for (const {pieces: count} of about.kinds) {
    // The pieces that are seen from farthest away come first. needs says how many of them a distance needs, in steps of half a metre.
    const needs = new Uint16Array(256);
    let high = 0,
      wide = 0;
    for (let k = 0; k < count; k++) {
      const until = table[16 * 4 * (first + k) + 15];
      for (let step = Math.min(255, Math.ceil(until * 1.08 + 3)); step >= 0 && needs[step] < k + 1; step--)
        needs[step] = k + 1;
      for (let c = 0; c < 4; c++) {
        const at = 8 * (4 * (first + k) + c);
        high = Math.max(high, corner[at + 1] / 1600);
        wide = Math.max(wide, Math.hypot(corner[at], corner[at + 2]) / 1600);
      }
    }
    kinds.push({first: 4 * first, needs, high, wide});
    first += count;
    most = Math.max(most, count);
  }
  const numbers = new BufferAttribute(
    new Float32Array(4 * most).map((_, k) => k),
    1,
  );
  const index = new BufferAttribute(
    new Uint16Array(6 * most).map((_, k) => 4 * Math.floor(k / 6) + [0, 1, 2, 2, 1, 3][k % 6]),
    1,
  );
  /** How many pieces a plant needs that is seen from so many metres. */
  const needed = ({needs}: {needs: Uint16Array}, metres: number, {x: least, y: times} = PLAIN) =>
    needs[Math.min(255, Math.floor(Math.max(metres, least) * times * 2))];
  interface Call {
    mesh: Mesh;
    shape: InstancedBufferGeometry;
    rows: InstancedInterleavedBuffer;
    /** Plants that need up to so many pieces belong here. */
    upTo: number;
    /** How many plants there are, and the most pieces that one of them needs: in the picture or for its shadow, and in the mirrored picture. */
    plants: number;
    pieces: number;
    mirrored: number;
  }
  const group = new Group();
  let reach = 12; // So many metres around the animal, plants throw shadows into the map. It may go farther to one side, but only for the robot.
  /** Calls for more and more pieces, either for the picture or for the shadows in it. */
  function makeCalls(shadows: boolean) {
    const made: Call[] = [];
    for (let upTo = 12; ; upTo = Math.ceil(upTo * 1.5)) {
      const shape = new InstancedBufferGeometry(),
        rows = new InstancedInterleavedBuffer(new Float32Array(8 * about.plants * (far ? 4 : 1)), 8);
      rows.setUsage(DynamicDrawUsage);
      shape.setAttribute('position', numbers);
      shape.setAttribute('normal', numbers); // Never read, but without it three.js would leave the normals out.
      shape.setIndex(index);
      shape.boundingSphere = new Sphere();
      shape.setAttribute('plantAt', new InterleavedBufferAttribute(rows, 4, 0));
      shape.setAttribute('plantLook', new InterleavedBufferAttribute(rows, 4, 4));
      const mesh = new Mesh(shape, material),
        call: Call = {mesh, shape, rows, upTo, plants: 0, pieces: 0, mirrored: 0};
      mesh.frustumCulled = false;
      mesh.receiveShadow = !shadows;
      mesh.castShadow = shadows;
      mesh.customDepthMaterial = shade;
      mesh.renderOrder = -made.length / 1000; // The near ones, which have the most pieces, come first, for they hide others.
      mesh.onBeforeShadow = (_renderer, _mesh, _camera, light) => {
        const {left, right} = light as OrthographicCamera;
        reach = Math.min(-left, right);
        shape.instanceCount = call.plants;
        shape.setDrawRange(0, 6 * call.pieces);
      };
      mesh.onBeforeRender = (_renderer, _scene, {position}) => {
        const mirrored = position.y < 0; // The camera of the mirrored picture stands below the ground.
        coarse.value = mirrored ? MIRRORED : PLAIN;
        shape.instanceCount = shadows ? 0 : call.plants;
        shape.setDrawRange(0, 6 * (mirrored ? call.mirrored : call.pieces));
      };
      group.add(mesh);
      made.push(call);
      if (upTo >= most) return made;
    }
  }
  const shown = makeCalls(false),
    shadows = makeCalls(true),
    row = new Float32Array(8);

  // ---------- where they stand ----------
  const count = about.plants,
    x = new Float32Array(count),
    y = new Float32Array(count),
    z = new Float32Array(count);
  for (let k = 0; k < count; k++) {
    x[k] = (places[3 * k] / 65535) * WORLD;
    y[k] = places[3 * k + 1] / 1600;
    z[k] = (places[3 * k + 2] / 65535) * WORLD;
  }
  const level = Math.hypot(sun.x, sun.z),
    sunX = sun.x / level,
    sunZ = sun.z / level,
    flatter = level / sun.y,
    {air} = place; // A shadow is so many times as long as its plant is high.
  const smooth = (value: number, low: number, high: number) => {
    const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
    return t * t * (3 - 2 * t);
  };
  const nearest = (value: number) => value - WORLD * Math.round(value / WORLD);

  /** Adds the plant in `row` to the call that fits. */
  function put(calls: Call[], pieces: number, mirrored = 0) {
    const call = calls.find(({upTo}) => upTo >= pieces)!;
    call.rows.array.set(row, 8 * call.plants++);
    call.pieces = Math.max(call.pieces, pieces);
    call.mirrored = Math.max(call.mirrored, mirrored);
  }

  return {
    group,
    /**
     * Puts the plants where they are after the animal has come so many metres: it walks along +x and always stands at x = 0,
     * so everything else moves towards -x. `middle` is what the camera looks at, `seconds` lets the wind blow.
     */
    at(metres: number, camera: PerspectiveCamera, middle: Vector3, seconds: number) {
      uniforms.seconds.value = seconds % 3600;
      soft.at(metres, WORLD);
      const eye = camera.position,
        e = camera.matrixWorld.elements,
        p = camera.projectionMatrix.elements,
        half = (1 + Math.abs(p[8])) / p[0],
        edge = Math.hypot(1, half);
      /** Whether a ball is in the picture, seen from the eye. Up and down don't count, because the puddles mirror what stands above the picture. */
      const seen = (dx: number, dy: number, dz: number, round: number) => {
        const deep = -(dx * e[8] + dy * e[9] + dz * e[10]);
        return deep > -round && Math.abs(dx * e[0] + dy * e[1] + dz * e[2]) < deep * half + round * edge;
      };
      // The way from the camera to the animal, seen from above.
      const wayX = middle.x - eye.x,
        wayZ = middle.z - eye.z,
        way2 = wayX * wayX + wayZ * wayZ || 1,
        way = Math.sqrt(way2),
        whole = Math.hypot(way, middle.y - eye.y);
      // The mist begins shortly before the animal, however far away the camera is. So it hides what stands behind the animal, not the animal.
      shared.airClear.value = Math.max(air.clear, 0.95 * whole);
      const thin = Math.exp(-Math.max(eye.y, 0) / air.top),
        blind = shared.airClear.value + 2.1 * air.thick; // From here on, 99 of 100 parts are hidden.
      for (const call of [...shown, ...shadows]) call.plants = call.pieces = call.mirrored = 0;
      /** Puts plant k into the picture and its shadow into the map, if one sees them. It stands so many metres from the eye. */
      const show = (k: number, dx: number, dz: number) => {
        const flat = Math.hypot(dx, dz),
          size = looks[4 * k + 1] / 100,
          kind = kinds[looks[4 * k + 2]];
        const tall = kind.high * size,
          round = kind.wide * size,
          over = y[k] + tall - eye.y;
        const rise = Math.max(over, 0) / air.top;
        if (
          far
            ? flat - round > far
            : (flat - round) * thin * (rise < 0.001 ? 1 : (1 - Math.exp(-rise)) / rise) > blind &&
              (tall < 5 || flat - round > SHAPES)
        )
          return;
        const seems = Math.hypot(flat, Math.max(0, -over)) / size,
          pieces = needed(kind, seems);
        if (!pieces) return;
        const px = eye.x + dx,
          pz = eye.z + dz,
          isInside = seen(dx, over - tall / 2, dz, Math.hypot(round, tall / 2));
        // Does it throw a shadow into the picture, and near the animal? The shade of trees is in the picture of the land.
        const mx = px - middle.x,
          mz = pz - middle.z,
          beside = Math.abs(mx * sunZ - mz * sunX),
          long = flatter * tall;
        const casts =
          tall < 5 &&
          beside < reach + round &&
          Math.abs(mx * sunX + mz * sunZ) < 2 * reach + long + round &&
          (isInside || seen(dx - sunX * long, over - tall, dz - sunZ * long, round));
        if (!isInside && !casts) return;
        // Soft end of the land, and soft where the plant would hide the animal: in a cone from the eye to the space around the animal.
        let shows =
          1 -
          (far
            ? smooth(flat, far - 3, far)
            : smooth(Math.max(Math.abs(dx), Math.abs(dz)), WORLD / 2 - 9, WORLD / 2 - 1));
        if (tall > 0.7) {
          const share = (dx * wayX + dz * wayZ) / way2;
          if (share > -0.1 && share < 0.97) {
            // Logs are long, but so low that they are hardly ever in the way.
            const t = Math.max(0, share),
              off = Math.abs(dx * wayZ - dz * wayX) / way,
              room = 0.27 * whole * t + 0.45 * (tall < 1.5 ? Math.min(round, 0.8) : round) + 0.3;
            const above = over - (middle.y - eye.y) * t + middle.y * 0.45 * t + 0.1;
            shows *=
              1 -
              (1 - smooth(off, room, room + 0.12 * whole * t + 1)) *
                smooth(above, 0, 0.5) *
                (1 - smooth(share, 0.9, 0.97));
          }
          shows *= smooth(flat, 1.2 + 0.12 * tall, 2.2 + 0.3 * tall);
        }
        if (shows < 0.01) return;
        const turn = looks[4 * k];
        row[0] = px;
        row[1] = y[k];
        row[2] = pz;
        row[3] = (turn / 256) * 2 * Math.PI;
        row[4] = turn & 1 ? -size : size;
        row[5] = pieces + Math.min(0.998, shows * 0.998);
        row[6] = kind.first + looks[4 * k + 3] / 257;
        row[7] = seems;
        if (isInside) put(shown, pieces, needed(kind, seems, MIRRORED));
        if (casts) put(shadows, needed(kind, seems, SHADOW));
      };
      for (let k = 0; k < count; k++) {
        const dx = nearest(x[k] - metres - eye.x),
          dz = nearest(z[k] - eye.z);
        show(k, dx, dz);
        if (!far) continue;
        // In clear air one sees farther than to the end of one square of land: the same plant may stand there again.
        const nextX = dx < 0 ? dx + WORLD : dx - WORLD,
          nextZ = dz < 0 ? dz + WORLD : dz - WORLD;
        show(k, nextX, dz);
        show(k, dx, nextZ);
        show(k, nextX, nextZ);
      }
      for (const {mesh, rows, plants} of [...shown, ...shadows]) {
        mesh.visible = plants > 0;
        rows.clearUpdateRanges();
        rows.addUpdateRange(0, 8 * plants);
        rows.needsUpdate = true;
      }
    },
    dispose() {
      soft.dispose();
      picture.dispose();
      pieces.dispose();
      material.dispose();
      shade.dispose();
      for (const {shape} of [...shown, ...shadows]) shape.dispose();
    },
  };
}
export type Plants = Awaited<ReturnType<typeof makePlants>>;
