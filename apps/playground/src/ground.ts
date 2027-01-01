// The ground: mud with fallen leaves, puddles that mirror what stands around them, prints of feet, and the shade under the animal.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  FramebufferTexture,
  Group,
  HalfFloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  RedFormat,
  RepeatWrapping,
  ShaderMaterial,
  TextureLoader,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from 'three';
import {inAir} from './air';
import {makeLeaves} from './leaves';
import {toSun} from './light';
import type {PlaceEntry} from './places';
import type {Prints} from './prints';
import {BESIDE, RIVER, rowsBeside} from './terrain';

/** The land repeats after this many metres. The mist hides that. */
export const WORLD = 160;
const BALLS = 28;
/** How far apart the points of the finest net are, in metres. */
const GAP = 0.5;
/** The steepest slope that the picture of the tile can hold. */
const TILE_SLOPE = 1;

/**
 * A flat grid with a hole: half its width, how far apart its points are, and half the width of the hole along x and z. A finer grid lies in the hole.
 * The points around it hang down below that one, or one could look through the gap between both. `rows` says where its rows lie, if not evenly spread.
 */
function net(half: number, gap: number, hole: number, deep = hole, rows?: number[]) {
  const count = Math.round((2 * half) / gap);
  rows ??= Array.from({length: count + 1}, (_, j) => j * gap - half);
  const points = new Float32Array(3 * (count + 1) * rows.length),
    faces: number[] = [];
  for (let j = 0, k = 0; j < rows.length; j++)
    for (let i = 0; i <= count; i++, k += 3) {
      const x = i * gap - half,
        z = rows[j];
      points.set([x, hole && Math.abs(x) <= hole && Math.abs(z) <= deep ? -1 : 0, z], k);
    }
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < count; i++) {
      if (Math.abs((i + 0.5) * gap - half) <= hole && Math.abs((rows[j] + rows[j + 1]) / 2) <= deep) continue;
      const a = j * (count + 1) + i,
        b = a + count + 1;
      faces.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(points, 3));
  shape.setAttribute(
    'normal',
    new BufferAttribute(
      points.map((_, k) => +(k % 3 === 1)),
      3,
    ),
  );
  shape.setIndex(faces);
  return shape;
}

/** Works out a picture once, on the graphics chip. `paint` gives the color at `at`, which goes from 0 to 1. `fine` keeps far more steps of each color. */
async function bake(
  renderer: WebGLRenderer,
  size: number,
  sources: Record<string, Texture>,
  paint: string,
  fine = false,
) {
  const picture = new WebGLRenderTarget(size, size, {
    type: fine ? HalfFloatType : UnsignedByteType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
    magFilter: LinearFilter,
    wrapS: RepeatWrapping,
    wrapT: RepeatWrapping,
    anisotropy: Math.min(size > 1024 ? 8 : 4, renderer.capabilities.getMaxAnisotropy()),
  });
  const material = new ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: Object.fromEntries(Object.entries(sources).map(([name, value]) => [name, {value}])),
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D ${Object.keys(sources).join(', ')}; varying vec2 at;\nconst float STEP = 1. / ${size.toFixed(1)};\n${paint}`,
  });
  const sheet = new Mesh(new PlaneGeometry(2, 2), material),
    camera = new OrthographicCamera();
  sheet.frustumCulled = false;
  const here = <T>(work: () => T) => {
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(picture);
    const done = work();
    renderer.setRenderTarget(before);
    return done;
  };
  await here(() => renderer.compileAsync(sheet, camera)); // The chip gets ready in the background, so that the animal before this one walks on without a halt.
  here(() => renderer.render(sheet, camera));
  sheet.geometry.dispose();
  material.dispose();
  for (const source of Object.values(sources)) source.dispose();
  return picture;
}

/** How steep a picture of heights is at `at`: its slope along x and z, where one unit of brightness is `high` and the picture is `wide`. */
const slope = /* glsl */ `
vec2 slope(sampler2D high, float level, float span) {
  vec2 e = vec2(span, 0.);
  return vec2(textureLod(high, at + e, level).r - textureLod(high, at - e, level).r, textureLod(high, at + e.yx, level).r - textureLod(high, at - e.yx, level).r) / (2. * span);
}`;

export async function makeGround(renderer: WebGLRenderer, {place, file}: PlaceEntry, prints: Prints) {
  const loader = new TextureLoader(),
    {tile, relief, water, low, high, dark, light, mud, pebbles, banks} = place.ground;
  const leafy = place.ground.leaves,
    lies = leafy || pebbles,
    covered = mud || pebbles || banks,
    load = async (name: string, gray = true) => {
      const map = await loader.loadAsync(file(name));
      map.wrapS = map.wrapT = RepeatWrapping;
      map.flipY = false;
      if (gray) map.format = RedFormat;
      return map;
    };
  const hilly = place.ground.fine ?? high - low > 4; // Such land needs finer steps than one byte has: there green goes on where red ends.
  const LAND_SLOPE = hilly ? 0.8 : 0.5; // The steepest that the picture of the land can hold.
  const [land, soil, patches, strewn, order, covers, dried] = await Promise.all([
    load('land.webp', !hilly),
    load('soil.webp'),
    leafy ? load('patches.webp') : null,
    lies ? load('strewn.webp', false) : null,
    lies ? load('order.webp') : null,
    covered ? load('covers.webp', false) : null,
    mud ? load('mud.webp') : null,
  ]);
  const fine = Math.min(screen.width, screen.height) < 500 ? 1024 : 2048; // Phones have less memory and smaller pictures.
  const sun = toSun(place.light),
    level = Math.hypot(sun.x, sun.z);
  /**
   * Looks from a place towards the sun, in so many steps of so many metres. What stands higher there than its rays hides it. `wide` and `high` say how large the picture is
   * and how high white stands in it, `look` how much higher a place is than this one, and `only` where the search is worth it.
   */
  const hides = (steps: number, metres: number, wide: number, high: number, look: string, only = 'true') => {
    const [x, z] = [sun.x, sun.z].map(way => (((way / level) * metres) / wide).toFixed(7)),
      climbs = (((sun.y / level) * metres) / high).toFixed(6);
    return `
  float hidden = 0.;
  if (${only}) for (float k = 1.; k <= ${steps.toFixed(1)}; k++) { vec2 there = at + k * vec2(${x}, ${z}); hidden = max(hidden, ${look} - k * ${climbs}); }`;
  };
  const beside = banks?.between
    .map(
      ([from, to]) =>
        `abs(at.y - ${((from + to) / 2 / WORLD + 0.5).toFixed(4)}) < ${(((to - from) / 2 + 5) / WORLD).toFixed(4)}`,
    )
    .join(' || '); // The shade of the banks.
  const baking = {
    // Height, slopes, and how thick the leaves lie, or whether the sun gets past the banks. That takes long, so there are fewer dots then.
    land: bake(
      renderer,
      banks ? 768 : 1024,
      {land, ...(patches && {patches})},
      hilly
        ? `
float point(ivec2 p) { vec4 c = texelFetch(land, p & (textureSize(land, 0) - 1), 0); return (c.r * 255. + c.g * 255. / 256.) / 256.; } // Its width is a power of 2.
// Smooth between the dots of the file: each place is a mean of 16 of them. Gives the height and how it changes from one dot to the next.
vec3 rounded(vec2 place) {
  vec2 p = place * vec2(textureSize(land, 0)) - .5, f = fract(p); ivec2 first = ivec2(floor(p)) - 1;
  vec4 u = vec4(pow(1. - f.x, 3.), 3. * f.x * f.x * (f.x - 2.) + 4., 0., pow(f.x, 3.)) / 6., v = vec4(pow(1. - f.y, 3.), 3. * f.y * f.y * (f.y - 2.) + 4., 0., pow(f.y, 3.)) / 6.;
  u.z = 1. - u.x - u.y - u.w; v.z = 1. - v.x - v.y - v.w;
  vec4 du = vec4(-pow(1. - f.x, 2.), f.x * (3. * f.x - 4.), 0., pow(f.x, 2.)) / 2., dv = vec4(-pow(1. - f.y, 2.), f.y * (3. * f.y - 4.), 0., pow(f.y, 2.)) / 2.;
  du.z = -du.x - du.y - du.w; dv.z = -dv.x - dv.y - dv.w;
  vec3 sum = vec3(0.);
  for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) sum += point(first + ivec2(i, j)) * vec3(u[i] * v[j], du[i] * v[j], u[i] * dv[j]);
  return sum;
}
void main() {
  vec3 here = rounded(at);${banks ? hides(16, 0.3, WORLD, high - low, 'point(ivec2(there * vec2(textureSize(land, 0)))) - here.x', beside) : ''}
  gl_FragColor = vec4(here.x, .5 + here.yz * vec2(textureSize(land, 0)) * ${((high - low) / WORLD / 2 / LAND_SLOPE).toFixed(6)}, ${banks ? '1. - smoothstep(0., .03, hidden)' : '0.'});
}`
        : `${slope}
void main() {
  vec2 steep = slope(land, 0., STEP) * ${((high - low) / WORLD).toFixed(6)};
  gl_FragColor = vec4(texture2D(land, at).r, .5 + steep / ${(2 * LAND_SLOPE).toFixed(2)}, ${leafy ? 'texture2D(patches, at).r' : '0.'});
}`,
      hilly,
    ),
    // Color between dark and light, slopes, and height, without what is so small that it would only make the shores ragged.
    soil: bake(
      renderer,
      fine,
      {soil},
      `${slope}
float mean(float level) { return textureLod(soil, at, level).r; }
void main() {
  float here = mean(0.), tone = .5 + .4 * (here - .5) + .7 * (here - mean(6.)) + 2.2 * (here - mean(2.5));
  vec2 steep = (slope(soil, 0., STEP) * .7 + slope(soil, 2., 2. * STEP) * .3) * ${(relief / tile).toFixed(6)};
  gl_FragColor = vec4(tone, .5 + steep / ${(2 * TILE_SLOPE).toFixed(2)}, mean(${fine > 1024 ? 4.5 : 3.5}));
}`,
    ),
    // How leaves change the color, and which of them come first.
    strewn:
      strewn &&
      order &&
      bake(
        renderer,
        pebbles ? 1024 : fine,
        {strewn, order},
        `
vec3 bright(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
void main() {
  // Between two leaves lies no third one, so no mean is taken: where a dot holds several of them, the one that comes first counts.
  ivec2 size = textureSize(order, 0), wide = max(size / ${pebbles ? 1024 : fine}, 1), corner = ivec2(at * vec2(size)) / wide * wide;
  float first = 1.;
  for (int k = 0; k < wide.x * wide.y; k++) first = min(first, texelFetch(order, corner + ivec2(k % wide.x, k / wide.x), 0).r);
  gl_FragColor = vec4(bright(texture2D(strewn, at).rgb), first);
}`,
      ),
    // Dry mud: how bright it is, then slopes and height. The sun hardly gets into its cracks, and a plate that lies lower than the others is darker.
    crust:
      dried &&
      mud &&
      bake(
        renderer,
        Math.min(fine, 1536),
        {soil: dried},
        `${slope}
void main() {
  float here = textureLod(soil, at, 0.).r;${hides(8, 0.007, tile, mud.relief, 'textureLod(soil, there, 1.).r - here')}
  vec2 steep = slope(soil, 0., STEP) * ${(mud.relief / tile).toFixed(6)};
  gl_FragColor = vec4((.5 + 1.6 * (here - textureLod(soil, at, 3.).r) + 2. * (textureLod(soil, at, 5.).r - .6)) * (1. - .7 * smoothstep(.02, .16, hidden)), .5 + steep / ${(2 * TILE_SLOPE).toFixed(2)}, here);
}`,
      ),
  };
  const pictures = {
    land: await baking.land,
    soil: await baking.soil,
    strewn: await baking.strewn,
    crust: await baking.crust,
  };
  const mirror = {value: null as Texture | null},
    mirrorAt = {value: new Matrix4()},
    mirrors = {value: 0};
  const uniforms = {
    land: {value: pictures.land.texture},
    soil: {value: pictures.soil.texture},
    strewn: {value: pictures.strewn?.texture ?? null},
    walked: {value: 0},
    balls: {value: Array.from({length: BALLS}, () => new Vector4())},
    ballCount: {value: 0},
    shaded: {value: new Vector2()},
    darkSoil: {value: new Color(dark)},
    lightSoil: {value: new Color(light)},
    mirror,
    mirrorAt,
    mirrors,
    ...prints.uniforms,
    ...(covered && {
      covers: {value: covers},
      crust: {value: pictures.crust?.texture ?? null},
      murk: {value: new Color(mud?.water ?? dark)},
      wetMud: {value: new Color(mud?.wet ?? dark)},
      darkMud: {value: new Color(mud?.dark ?? dark)},
      lightMud: {value: new Color(mud?.light ?? light)},
      bankSoil: {value: new Color(banks?.soil ?? dark)},
    }),
  };
  const numbers = Object.entries({
    WORLD,
    TILE: tile,
    RELIEF: relief,
    WATER: water,
    LOW: low,
    HIGH: high,
    LAND_SLOPE,
    TILE_SLOPE,
    ...(covered && {CRUST: mud?.relief ?? 0}),
  })
    .map(([name, value]) => `const float ${name} = ${value.toFixed(4)};`)
    .join(' ');
  /** What the programs of the ground and of the leaves on it have in common. */
  const shared = `${numbers}
${leafy ? '#define LEAVES' : ''}${covered ? `\n#define COVERS\nconst float STONES = ${(pebbles ?? 1).toFixed(1)}, SHEEN = .55;` : '\nconst float SHEEN = .4;'} // How bright the sky is in wet ground.
${water > -10 ? '#define WET' : ''}
uniform sampler2D land; uniform float walked; uniform vec4 balls[${BALLS}]; uniform int ballCount; uniform vec2 shaded;
${prints.glsl}
// How much of the sky a place on the ground sees past the animal. Each ball is as heavy as a part of its body.
float open(vec3 here) {
  float free = 1.;
  if (abs(here.z) < 6. && here.x > shaded.x && here.x < shaded.y) for (int k = 0; k < ${BALLS}; k++) {
    if (k >= ballCount) break;
    vec3 to = balls[k].xyz - here; float far2 = dot(to, to);
    free *= 1. - clamp(1.15 * max(0., to.y) / sqrt(far2) * balls[k].w * balls[k].w / far2, 0., .85);
  }
  return free;
}`;
  const material = inAir(new MeshLambertMaterial(), shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
${shared}
varying vec3 vHere;${
          banks
            ? `
const vec2 BANKS[${banks.between.length}] = vec2[${banks.between.length}](${banks.between.map(([from, to]) => `vec2(${from.toFixed(1)}, ${to.toFixed(1)})`)});
float heightAt(vec2 spot) { return textureLod(land, spot / WORLD + .5, 0.).r; }
// Where the land has risen half of its way between these two places.
float edgeAt(float x, vec2 ends) {
  float first = heightAt(vec2(x, ends.x)), middle = .5 * (first + heightAt(vec2(x, ends.y)));
  for (int n = 0; n < 10; n++) { float z = .5 * (ends.x + ends.y); if (heightAt(vec2(x, z)) > middle == first > middle) ends.x = z; else ends.y = z; }
  return .5 * (ends.x + ends.y);
}`
            : ''
        }`,
      )
      .replace(
        '#include <begin_vertex>',
        `
vec3 transformed = (modelMatrix * vec4(position, 1.)).xyz;
${
  banks
    ? `// The rows beside a bank lie close together. They follow its edge, wherever it winds, but go straight on across a gully.
for (int k = 0; k < ${banks.between.length}; k++) {
  vec2 ends = BANKS[k]; float side = sign(ends.x), off = position.z - .5 * (ends.x + ends.y);
  if (side * off < ${(BESIDE[0] - 0.01).toFixed(2)} || side * off > ${(BESIDE.at(-1)! + 0.01).toFixed(2)}) continue;
  float x = transformed.x + walked, here = edgeAt(x, ends), beside = .5 * (edgeAt(x - 6., ends) + edgeAt(x + 6., ends));
  transformed.z = (side * (here - beside) > 3. ? beside : here) + off;
}
`
    : ''
}float high = mix(LOW, HIGH, textureLod(land, (transformed.xz + vec2(walked, 0.)) / WORLD + .5, 0.).r);
#ifdef COVERS
transformed.y = position.y + high; // Down to the bottom of the pools: then the net passes through the water where the shore is, and pools have their true outline from afar.
#else
transformed.y = position.y + max(WATER, high);
#endif
vHere = transformed;
transformed -= modelMatrix[3].xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
${shared}
${prints.seen}
uniform sampler2D soil, strewn, mirror; uniform float mirrors; uniform vec3 darkSoil, lightSoil; uniform mat4 mirrorAt;
varying vec3 vHere;
#ifdef COVERS
uniform sampler2D covers, crust; uniform vec3 murk, wetMud, darkMud, lightMud, bankSoil;
#endif
// The tile lies in patches about 3 m wide, each shifted by chance, so nothing is seen to repeat. The patches stand on the corners
// of triangles. In the middle of a patch there is only one to read, and at its edge up to three mix. So many of them fit into the land.
const vec2 COUNT = vec2(52., 60.);
vec2 shift(vec2 corner) { vec2 c = mod(vec2(2. * corner.x + corner.y, corner.y), vec2(2. * COUNT.x, COUNT.y)); return fract(vec2(dot(c, vec2(.38197, .7549)), dot(c, vec2(.56984, .2361)))); }`,
      )
      .replace(
        '#include <map_fragment>',
        `
vec3 met = vHere;
#ifdef COVERS
// The net is coarser than the land, and from low down one would see its corners in the outlines of the pools. So beside the water each pixel looks
// for the place where its ray really meets the land. Farther away rays run so flat that they would jump over the rim of a bar, and nobody sees the corners.
vec3 across = dFdx(vHere), away = dFdy(vHere), falls = (vHere - cameraPosition) / max(.1, cameraPosition.y - vHere.y); // From pixel to pixel, and along the ray while it sinks by one metre.
float near = 1. - smoothstep(9., 16., length(falls));
if (near > 0.) for (int k = 0; k < 3; k++) {
  vec3 found = textureLod(land, (met.xz + vec2(walked, 0.)) / WORLD + .5, 0.).rgb;
  float high = mix(LOW, HIGH, found.r), beside = near * (1. - smoothstep(.05, .12, high - WATER));
  if (beside <= 0.) break;
  met += falls * (met.y - high) * beside / (1. + max(0., dot((found.gb - .5) * 2. * LAND_SLOPE, falls.xz)));
}
#endif
Print print = pressed(met);
float fresh = max(print.trodden, print.swells); // Where feet have turned the soil over.
vec2 spot = print.place + vec2(walked, 0.);
vec4 lie = texture2D(land, spot / WORLD + .5);
#ifdef COVERS
vec3 cover = texture2D(covers, spot / WORLD + .5).rgb; // How much mud, pebbles and soil of the banks there is.
vec4 plate = vec4(0.); float plates = 0., stones = 0.;
#endif
#ifdef LEAVES
float path = 1. - smoothstep(1.6, 3.4, abs(vHere.z + .5) + 2. * (lie.a - .3)); // Where the animal and the robot walk, less lies about.
#else
const float path = 0.;
#endif

vec2 at = spot / TILE, dx = dFdx(vHere.xz) / TILE, dy = dFdy(vHere.xz) / TILE;
float seen = sqrt(max(dot(dx, dx), dot(dy, dy))) * TILE; // How much of the ground one pixel shows, in metres.
vec2 bent = spot + .55 * sin(spot.yx * vec2(27., 23.) * PI2 / WORLD) + .35 * sin(spot.yx * vec2(61., 67.) * PI2 / WORLD);
vec2 grid = vec2(bent.x * COUNT.x - .5 * bent.y * COUNT.y, bent.y * COUNT.y) / WORLD, cell = floor(grid), part = grid - cell;
bool upper = part.x + part.y > 1.;
vec3 share = upper ? vec3(part.x + part.y - 1., 1. - part.yx) : vec3(1. - part.x - part.y, part);
share = max(vec3(0.), share - max(share.x, max(share.y, share.z)) + mix(.18, .02, smoothstep(.03, .1, seen))); // Far away nobody sees where they meet.
share /= share.x + share.y + share.z;
vec4 mud = vec4(0.); vec3 leaves = vec3(1.);
for (int k = 0; k < 3; k++) {
  if (share[k] < .01) continue;
  vec2 here = at + shift(cell + (k == 0 ? vec2(upper) : k == 1 ? vec2(1., 0.) : vec2(0., 1.)));
  mud += share[k] * textureGrad(soil, here, dx * (1. + 3. * fresh), dy * (1. + 3. * fresh));
#ifdef LEAVES
  float thick = lie.a * share[k];
  vec4 leaf;
  if (seen < .4) leaf = textureGrad(strewn, here, dx, dy); else leaf = textureLod(strewn, here, 9.); // Far away only the mean of all leaves counts.
  float shown = smoothstep(0., .06, thick * 1.06 - leaf.a); // Whole leaves come and go.
  leaves *= mix(vec3(1.), leaf.rgb * 3., mix(shown, thick, smoothstep(.06, .4, seen)));
#endif
#ifdef COVERS
  if (cover.r > .02) { // Where two patches meet, the higher plate lies on top. If they were mixed, one would see cracks through cracks.
    vec4 next = textureGrad(crust, here, dx, dy);
    float counts = exp(20. * (share[k] + .4 * next.a));
    plate += counts * next; plates += counts;
  }
  if (cover.g > .01) { // Pebbles come and go like leaves.
    float thick = cover.g * share[k];
    vec4 stone = textureGrad(strewn, here * STONES, dx * STONES, dy * STONES);
    float shown = mix(smoothstep(0., .06, thick * 1.06 - stone.a), thick, smoothstep(.06, .4, seen));
    leaves *= mix(vec3(1.), stone.rgb * 3., shown); stones = max(stones, shown);
  }
#endif
}
mud = .5 + (mud - .5) / length(share); // Where several mix, they would be flatter than one.
#ifdef LEAVES
// From near, the tile is too coarse. Then a small copy of it, turned, gives the grain. In sand that would draw ripples across the ripples.
if (seen < .004) mud.rgb += (textureGrad(soil, 7.3 * at.yx, 7.3 * dx.yx, 7.3 * dy.yx).rbg - .5) * vec3(.45, .8, .8) * (1. - smoothstep(.002, .004, seen)) * (1. - .6 * fresh);
#endif
leaves = mix(leaves, vec3(1.), .8 * fresh);
#ifdef COVERS
// Dried mud comes up through the sand where there is more and more of it. Nearer to the water it is damp: its cracks close, and it gets smooth and dark.
plate = plates > 0. ? plate / plates : vec4(.5);
// Five broad patches fit exactly into the repeating land. Drying breaks up the rim of the crust as well as the waterline.
vec4 mottled = textureGrad(soil, spot.yx * (5. / WORLD), across.zx * (5. / WORLD), away.zx * (5. / WORLD));
float uneven = mottled.a - .5;
float shows = smoothstep(-.1, .1, cover.r - .2 + .25 * (plate.a - .6) + .2 * uneven), closes = smoothstep(.66, .95, cover.r);
float wet = smoothstep(.36, .92, cover.r + .16 * (.5 - plate.r) + .5 * uneven); // One plate dries sooner than the other.
// Water closes the cracks without putting sand ripples back in the mud. A foot flattens both surfaces.
plate = mix(plate, vec4(.5 + .3 * uneven, .5, .5, .6), max(.95 * closes, fresh));
mud = mix(mud, vec4(.5, .5, .5, mud.a), max(max(.8 * smoothstep(0., .5, cover.b), stones), fresh));
mud.gba = mix(mud.gba, vec3(plate.gb, .5 + .2 * (plate.a - .6) * CRUST / RELIEF), shows); // Water does not stand in cracks.
#endif

float rise = mix(LOW, HIGH, lie.r) + (mud.a - .5) * RELIEF * (1. - .5 * path) - print.deep;
#ifdef WET
float soft = max(.0015, .6 * fwidth(rise)), under = 1. - smoothstep(WATER - soft, WATER + soft, rise);
#ifdef COVERS
under *= smoothstep(.5, .8, cover.r); // Far away one pixel may show a whole bank. It is no pool, though its foot and its top lie so far apart.
float damp = max((1. - smoothstep(.006, .038, rise - WATER + .03 * (mud.r - .5))) * smoothstep(.55, .8, cover.r), print.damp * (.5 + .5 * shows)), seeped = 0.;
#else
float damp = max(1. - smoothstep(.006, .038, rise - WATER + .03 * (mud.r - .5)), print.damp);
float seeped = smoothstep(0., max(.0015, .3 * seen), print.water + (mud.a - .5) * .008); // Far away, one pixel shows the water and the mud around it.
#endif
#else
float under = 0., damp = 0.;
mud = mix(mud, vec4(.45, .5, .5, .5), fresh); leaves *= 1. - .45 * print.damp; // Feet wipe out the ripples, and damp sand comes to light.
#endif
#ifdef COVERS
float level = mix(LOW, HIGH, lie.r), earth = smoothstep(.5, 1., cover.b);
vec3 sand = mix(darkSoil, lightSoil, clamp(mud.r + .5 * smoothstep(-.12, .15, level) + .3 * min(cover.b, .5) - .3, 0., 1.));
// Where the water has stood for a while, it has left a line. Farther out sand has blown over the crust.
float lines = .07 * sin(95. * cover.r + 3. * mud.a) * smoothstep(.3, .6, cover.r) * (1. - smoothstep(.02, .08, seen));
vec3 crusted = mix(mix(darkMud, lightMud, clamp(plate.r + lines, 0., 1.)), wetMud * (.75 + .5 * plate.r + lines), max(wet, .8 * print.damp));
vec3 ground = mix(sand * (1. - .45 * print.damp), crusted, shows * (.55 + .45 * smoothstep(.2, .5, cover.r)));
if (earth > 0.) { // The steep sides show what the river once left, layer by layer, with clefts between the clods and the dark soil of the plain on top.
  float wall = smoothstep(.65, 1.25, length(lie.gb - .5) * 2. * LAND_SLOPE); // Where the bank has slumped it is all loose.
  vec3 side = vec3(spot, vHere.y).xzy * vec3(1., .6, 1.) / TILE, sideX = across * vec3(1., .6, 1.) / TILE, sideY = away * vec3(1., .6, 1.) / TILE;
  vec2 faces = abs(lie.gb - .5); faces /= faces.x + faces.y + .001; // Whether a side faces along x or along z.
  float clods = faces.x * textureGrad(crust, side.zy, sideX.zy, sideY.zy).r + faces.y * textureGrad(crust, side.xy, sideX.xy, sideY.xy).r;
  clods = mix(textureGrad(crust, at, dx, dy).r, clods, wall);
  vec2 scale = vec2(1. / WORLD, .19);
  float layer = textureGrad(soil, scale * vec2(spot.x, vHere.y), scale * across.xy, scale * away.xy).r;
  float loose = mottled.r;
  vec3 layers = mix(vec3(.80, .80, .82), vec3(1.16, 1.10, .98), smoothstep(.3, .7, layer)) * mix(1.06, .66, smoothstep(.95, 1.35, vHere.y));
  ground = mix(ground, bankSoil * (.5 + .75 * clods) * mix(vec3(.6 + .8 * loose), layers, wall), earth);
}
diffuseColor.rgb *= ground * leaves * (1. + .15 * print.swells);
#else
float dry = smoothstep(.41, .75, lie.r) - .4;
diffuseColor.rgb *= mix(darkSoil, lightSoil, clamp(mud.r + .28 * dry, 0., 1.)) * leaves * mix(1., .45, damp) * (1. - .12 * path) * (1. + .15 * print.swells);
#endif
#ifdef COVERS
diffuseColor.rgb = mix(diffuseColor.rgb, mix(murk, diffuseColor.rgb, exp((rise - WATER) * vec3(13., 15., 19.))), under); // This water is full of mud, so one doesn't see far into it.
#elif defined(WET)
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .85 * exp((rise - WATER) * vec3(9., 12., 17.)), under) * (1. - .55 * seeped); // The deeper the water, the darker and browner.
#endif
#ifdef WET
under = max(under, seeped);
#endif`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
vec2 slope = (lie.gb - .5) * 2. * LAND_SLOPE + (mud.gb - .5) * 2. * TILE_SLOPE * (1. - .5 * path) * (1. - .4 * fresh) - print.slope;
vec3 upright = normalize(vec3(-slope.x, 1., -slope.y));
normal = normalize(mat3(viewMatrix) * mix(upright, vec3(0., 1., 0.), under));`,
      )
      .replace(
        '#include <aomap_fragment>',
        `
float free = open(vHere) * (1. - print.trodden * (.1 + .1 * min(1., length(print.slope)))); // In a print the sunny side lights the other one a little.
reflectedLight.directDiffuse *= print.sun${banks ? ' * lie.a' : ''}; reflectedLight.indirectDiffuse *= free;`,
      )
      .replace(
        '#include <envmap_fragment>',
        `
// Mud glistens a little toward the sun, more so in hollows and where it is trodden, and it mirrors the sky where it is wet.
#ifdef COVERS
damp = shows * max(damp, smoothstep(.70, 1., cover.r + .7 * uneven)); // Sand swallows the water. Only mud stays wet, and most of all beside a pool.
float moist = .7 * damp, shine = (.06 + .2 * damp) * (1. - under) * print.sun * lie.a;
#elif defined(WET)
float moist = max(damp, .6 * max(path, 1. - smoothstep(.41, .59, lie.r))), shine = (.3 + .5 * moist) * (1. - under) * print.sun;
#else
const float moist = 0.; float shine = .06 * print.sun;
#endif
float rough = mix(.6, .32, moist) + .12 * print.trodden, narrow = pow4(rough);
vec3 between = normalize(directLight.direction + geometryViewDir);
float facing = saturate(dot(normal, between)), along = saturate(dot(between, directLight.direction));
outgoingLight += shine * directLight.color * saturate(dot(normal, directLight.direction)) * .04 * narrow
  / (4. * PI * pow2(facing * facing * (narrow - 1.) + 1.) * max(.1, along * along) * (rough + .5));
if (damp > .02 && under < .99) outgoingLight += SHEEN * damp * (1. - under) * free * getIBLRadiance(geometryViewDir, normal, rough)
  * (.04 + (1. - rough) * exp2(-9.28 * max(.05, dot(normal, geometryViewDir))));`,
      )
      .replace(
        '#include <fog_fragment>',
        `
if (under > 0.) {
  vec3 look = normalize(vHere - cameraPosition); look.y = min(look.y, -.001);
  vec3 shows;
  if (mirrors > .5) { // The water is level, whatever the net does: each pixel looks for the place where its ray meets it.
    vec4 there = mirrorAt * vec4(cameraPosition + look * (WATER - cameraPosition.y) / look.y, 1.);
    shows = texture2D(mirror, there.xy / there.w).rgb;
  } else { // Without that picture: the sky, and a darker band as uneven as the tops of trees.
    float way = atan(look.z, look.x), tops = .2 + .07 * sin(7. * way + 1.) + .05 * sin(17. * way) + .03 * sin(43. * way);
    shows = airColor(vec3(look.x, -look.y, look.z)) * mix(.8, 1., smoothstep(tops - .09, tops + .06, -look.y));
  }
  // The colors are ready for the screen here. Raised like this, they mix about as light does.
  vec3 both = mix(pow(gl_FragColor.rgb, vec3(2.4)), pow(shows, vec3(2.4)), .03 + .97 * pow(max(0., 1. + look.y), 4.5));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, pow(both, vec3(1. / 2.4)), under);
}
#include <fog_fragment>`,
      );
  });

  const sizes = banks
    ? RIVER
    : hilly
      ? [
          [16, GAP],
          [48, 1],
          [128, 2],
        ]
      : [
          [16, GAP],
          [40, 2],
          [128, 8],
        ];
  const group = new Group(),
    rows = banks && rowsBeside(banks.between),
    nets = sizes.map(([half, gap], k) => {
      // Each net lies up to one gap farther back than the finer one in its hole, and slopes down to that hole for another one. The finer one has to cover both.
      const hole = k && sizes[k - 1][0] - 2 * gap;
      const mesh = new Mesh(
        rows && k ? net(half, gap, hole, k > 1 ? Infinity : hole, rows) : net(half, gap, hole),
        material,
      );
      mesh.receiveShadow = !hole;
      mesh.frustumCulled = false;
      mesh.renderOrder = 1; // Drawn last: much of it is hidden by then.
      group.add(mesh);
      return {mesh, gap};
    });
  nets.at(-1)!.mesh.onAfterRender = () => {
    mirrors.value = 0;
  }; // The mirror picture is good for one drawing only.
  const leaves = place.ground.leaves && makeLeaves(place.ground.leaves, GAP, uniforms, shared);
  if (leaves) group.add(leaves.mesh);

  // ---------- what the water mirrors ----------
  const below = new PerspectiveCamera(),
    up = new Vector3(),
    eye = new Vector3(),
    ahead = new Vector3(),
    surface = new Plane(),
    cut = new Vector4(),
    corner = new Vector4();
  let picture: FramebufferTexture | null = null;
  /** Draws the view from below the water into a corner of the canvas and keeps it as a picture. That way everything keeps its colors. */
  function reflect(scene: Scene, camera: PerspectiveCamera, share: number) {
    const size = renderer.getDrawingBufferSize(new Vector2()),
      width = Math.floor(size.x * share),
      height = Math.floor(size.y * share);
    if (picture?.image.width !== width || picture.image.height !== height) {
      picture?.dispose();
      picture = new FramebufferTexture(width, height);
      mirror.value = picture;
      picture.minFilter = picture.magFilter = LinearFilter;
    }
    eye.setFromMatrixPosition(camera.matrixWorld);
    camera.getWorldDirection(ahead);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    below.position.set(eye.x, 2 * water - eye.y, eye.z);
    below.up.set(up.x, -up.y, up.z).negate();
    below.lookAt(eye.x + ahead.x, 2 * water - eye.y - ahead.y, eye.z + ahead.z);
    below.updateMatrixWorld();
    below.projectionMatrix.copy(camera.projectionMatrix).elements[9] *= -1; // It stands on its head, so the view that is shifted up is shifted down here.
    mirrorAt.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(below.projectionMatrix)
      .multiply(below.matrixWorldInverse);
    // Nothing below the water may show: the near side of the view is tilted into its surface.
    surface.set(up.set(0, 1, 0), -water).applyMatrix4(below.matrixWorldInverse);
    cut.set(surface.normal.x, surface.normal.y, surface.normal.z, surface.constant);
    const p = below.projectionMatrix.elements;
    corner.set((Math.sign(cut.x) + p[8]) / p[0], (Math.sign(cut.y) + p[9]) / p[5], -1, (1 + p[10]) / p[14]);
    cut.multiplyScalar(2 / cut.dot(corner));
    p[2] = cut.x;
    p[6] = cut.y;
    p[10] = cut.z + 1;
    p[14] = cut.w;
    below.projectionMatrixInverse.copy(below.projectionMatrix).invert();
    const ratio = renderer.getPixelRatio(),
      shadows = renderer.shadowMap.autoUpdate;
    group.visible = false;
    renderer.shadowMap.autoUpdate = false;
    mirrors.value = 0;
    renderer.setViewport(0, 0, width / ratio, height / ratio);
    renderer.render(scene, below);
    renderer.copyFramebufferToTexture(picture!);
    renderer.setViewport(0, 0, size.x / ratio, size.y / ratio);
    group.visible = true;
    renderer.shadowMap.autoUpdate = shadows;
    mirrors.value = 1;
  }

  return {
    group,
    reflect: water > low ? reflect : undefined, // Where nothing lies under water, nothing is mirrored.
    /** How far the animal has come, and the balls that shade the ground. */
    at(metres: number, balls: Vector4[]) {
      uniforms.walked.value = metres % WORLD;
      for (const {mesh, gap} of nets) {
        mesh.position.x = -(metres % gap);
        mesh.updateMatrixWorld();
      }
      balls.slice(0, BALLS).forEach((ball, k) => uniforms.balls.value[k].copy(ball));
      uniforms.ballCount.value = Math.min(BALLS, balls.length);
      uniforms.shaded.value.set(Math.min(...balls.map(ball => ball.x)) - 4, Math.max(...balls.map(ball => ball.x)) + 4);
    },
    dispose() {
      for (const part of [...Object.values(pictures), covers, picture, material, leaves]) part?.dispose();
      for (const {mesh} of nets) mesh.geometry.dispose();
    },
  };
}
export type Ground = Awaited<ReturnType<typeof makeGround>>;
