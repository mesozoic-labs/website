// Turns an animal from mesozoic-skins into the files that the page shows:
//
//   node tools/walker.mjs triceratops_horridus MODEL.xml BUILD
//   node tools/walker.mjs quetzalcoatlus_northropi MODEL.xml BUILD flight.npz
//
// writes walkers/triceratops_horridus/model.glb and measured.json. MODEL.xml is the walking model, with its walk.npz
// beside it, or swim.npz for one that swims. A glider takes an explicit trace as the fourth argument.
// BUILD is the folder that `make.py` of the same animal wrote: skin.npz, and textures/ with the plain
// colors, the reliefs and the roughness. How fine it gets stands in walkers/triceratops_horridus/skin.json:
//
//   picture       how wide the pictures are that its parts share, in texels
//   quality       of the colors, the normal map and the roughness, from 1 to 100
//   pits          false for an animal without nostrils, lids and lips, like an octopus. Else colors get dark in such holes and slits
//   head          point on the torso to zoom to when the head has no body of its own, in model axes
//   feathers      for parts that are made of feathers. BUILD then has to hold form.npz
//     picture     how wide the picture is in which each has its place
//     barbs       how wide the picture of the finest barbs is, which all of them share
//     quality     of the colors, the edges and the barbs
//     roughness   one number
//   parts         for each part:
//     triangles   how many faces it keeps
//     finer       how much more detail its pictures deserve than others, for pieces that hang on these bodies or for "all"
//     ease        how many metres of skin around a place share the pull where the walk stretches it too much, as between a leg and the belly
//     roughness   of its hollows and its tops, or one number, where BUILD has no picture of it
//     contrast    above 1 for more of it in the colors than in BUILD, where the pale mist of the page would wash them out
//     grain       for a skin whose finest scales are too fine for its pictures: one more picture of `scales` along each side, which repeats
//                 every `wide` metres where the relief leaves room for them
//     pictures    the name of its pictures in BUILD, if it isn't the part's own
//     plain       true for a part of many tiny pieces: its faces alone say how it leans, not the normal map
//     apart       how wide a picture of its own is, for a part that can't share a material with the others
//     coat        how much a wet layer on top mirrors, and how rough that is. Only for a part with a picture of its own
//     feathers    true for a part that is made of feathers. Each of them that shows becomes a card
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Vector3} from 'three';
import {ease} from './walker/bend.mjs';
import {arrange, barbs, cards, look, nooks, plumage, readFeathers, settle, under} from './walker/feathers.mjs';
import {Glb} from './walker/glb.mjs';
import {pebbles, roomIn} from './walker/grain.mjs';
import {bodiesOf, posed, readArrays, readModel, skinsOf, strideOf} from './walker/model.mjs';
import {openness, painted, readPicture, webp} from './walker/paint.mjs';
import {acrossOf, joined, lay, normalsOf, spotsOf, thinned} from './walker/shape.mjs';

const [id, source, build, trace] = process.argv.slice(2),
  folder = join(dirname(fileURLToPath(import.meta.url)), '../walkers', id ?? '');
if (!build) {
  console.error(
    'Name an animal, its model and its build folder: node tools/walker.mjs triceratops_horridus MODEL.xml BUILD',
  );
  process.exit(1);
}
const {
    picture,
    quality,
    feathers,
    pits = true,
    parts,
    head: onTorso,
  } = JSON.parse(readFileSync(join(folder, 'skin.json'), 'utf8')),
  {flightHeight} = JSON.parse(readFileSync(join(folder, 'about.json'), 'utf8')),
  round = (value, digits = 4) => Number(value.toFixed(digits));
if (flightHeight !== undefined && !(Number.isFinite(flightHeight) && flightHeight > 0))
  throw new Error('flightHeight must be a positive height in metres.');
if (Boolean(trace) !== Boolean(flightHeight))
  throw new Error('A flying animal needs a glide trace as the fourth argument.');
const start = Date.now(),
  tell = text => console.log(`${((Date.now() - start) / 1000).toFixed(0).padStart(4)} s  ${text}`),
  count = number => Math.round(number).toLocaleString('en');

const loaded = readModel(source),
  bodies = bodiesOf(loaded),
  named = skinsOf(loaded, bodies),
  swims = existsSync(join(dirname(source), 'swim.npz')),
  stride = strideOf(loaded, bodies, trace ?? join(dirname(source), swims ? 'swim.npz' : 'walk.npz'), Boolean(trace));
const missing = [...named.keys()].filter(name => !parts[name]);
if (missing.length)
  throw new Error(
    `skin.json says nothing about ${missing.join(', ')}. The model has these parts: ${[...named.keys()].join(', ')}.`,
  );
const skins = [...named].map(([name, skin]) => Object.assign(skin, {name, ...parts[name]}));
tell(`read ${skins.length} skins, ${bodies.length} bodies`);

// ---------- how it bends ----------
const spots = spotsOf(skins),
  shared = new Map(),
  some = many => Array.from({length: many}, (_, k) => stride.poses[Math.round((k / many) * (stride.poses.length - 1))]);
// Two skins have to keep the points where they meet.
spots.forEach((spots, k) =>
  spots.forEach(spot => shared.set(spot, shared.has(spot) && shared.get(spot) !== k ? -1 : k)),
);
skins.forEach((skin, k) => {
  if (!skin.ease) return;
  const [before, after] = ease(skin, spots[k], spot => shared.get(spot) < 0, some(8), skin.ease);
  tell(`${skin.name}: the walk pulls it up to ${after.toFixed(1)} times as long, not ${before.toFixed(1)} times`);
});

// ---------- what it measures ----------
/** The box around it in some poses. */
function box(poses) {
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (const places of poses)
    for (const skin of skins)
      posed(skin, places).forEach((value, k) => {
        low[k % 3] = Math.min(low[k % 3], value);
        high[k % 3] = Math.max(high[k % 3], value);
      });
  return {
    back: turned ? -high[0] : low[0],
    front: turned ? -low[0] : high[0],
    low: low[2],
    high: high[2],
    side: Math.max(-low[1], high[1]),
  };
}
// Some models look the other way than they swim. They get turned round. Walkers stand on their feet, and swimmers hang at height 0.
const turned = stride.length < 0,
  still = box([bodies.map(({place}) => place)]),
  moving = box(stride.poses),
  raise = flightHeight ? flightHeight - loaded.model.qpos0[2] : swims ? 0 : -still.low;
// Where its head is while it moves: from near, the page looks there.
const head = bodies.findIndex(({name}) => (onTorso ? name === 'torso' : name === 'skull' || name === 'head'));
if (head < 0) throw new Error(onTorso ? 'Missing "torso" body for the head point.' : 'Missing "skull" or "head" body.');
const [ahead, , up] = stride.poses
  .map(places => new Vector3(...(onTorso ?? bodies[head].centre)).applyMatrix4(places[head]))
  .reduce((sum, spot) => sum.add(spot))
  .divideScalar(stride.poses.length);
const measured = {
  size: {
    back: round(still.back),
    front: round(still.front),
    height: round(still.high - still.low),
    side: round(still.side),
  },
  reach: {
    back: round(moving.back),
    front: round(moving.front),
    low: round(moving.low + raise),
    high: round(moving.high + raise),
    side: round(moving.side),
  },
  head: {ahead: round(turned ? -ahead : ahead), up: round(up + raise)},
  walk: {length: round(Math.abs(stride.length)), seconds: round(stride.seconds)},
  bodies: bodies.map(({name, mass, centre}) => ({name, mass: round(mass), centre: centre.map(value => round(value))})),
};

// ---------- its shape ----------
const moments = some(5),
  poses = moments.map(places => {
    const points = skins.map(skin => posed(skin, places)),
      normals = normalsOf(
        skins.map(({faces}, k) => ({points: points[k], faces})),
        spots,
      );
    return points.map((points, k) => ({points, normals: normals[k]}));
  });
openness(skins, poses).forEach((open, k) => {
  skins[k].open = open;
});
// Nostrils and the slits of lids and lips are too small for the shadow that the sun throws on the page. A finer look finds them, and their colors get dark.
// Gaps between feathers are no such pits, so it looks at the skin without its feathers.
const coated = skins.filter(({feathers}) => feathers),
  bare = skins.filter(({feathers}) => !feathers),
  naked = poses.map(pose => pose.filter((_, k) => !skins[k].feathers));
const wide = feathers ? openness(bare, naked) : bare.map(({open}) => open);
if (pits)
  openness(bare, naked, 240, 3200).forEach((fine, k) => {
    bare[k].lit = fine.map((value, i) => Math.min(1, value / (0.9 * wide[k][i] || 1)) ** 3);
  });
else for (const skin of bare) skin.lit = skin.open.map(() => 1);
// What nobody ever sees, like the foot of a horn inside the head, is left out. Only a few directions lead into a mouth between eight arms, so it takes many of them to be sure.
const seen = openness(skins, poses, 4800);
for (const [m, skin] of skins.entries()) {
  const {faces} = skin,
    shows = f => [0, 1, 2].some(k => seen[m][faces[f + k]] > 0);
  Object.assign(skin, {all: faces, whole: faces.length / 3, faces: faces.filter((_, k) => shows(k - (k % 3)))});
}
normalsOf(skins, spots).forEach((normals, k) => {
  skins[k].normals = normals;
});
const plumes = feathers ? await readFeathers(build, coated) : [],
  raw = cards(plumes);
// Through the gaps between feathers some light gets down to the skin.
if (feathers)
  for (const skin of bare)
    if (!skin.apart) {
      skin.tint = under(skin, plumes, raw);
      skin.open = skin.open.map((open, i) => Math.max(open, 0.5 * skin.tint[4 * i + 3]));
    }
tell('looked at the sky from every point');

// ---------- its pictures ----------
const depths = readArrays(join(build, 'skin.npz')),
  files = readdirSync(join(build, 'textures'));
for (const skin of skins)
  if (!skin.feathers) {
    const {name, pictures = name, roughness = [0.92, 0.55], finer = {}} = skin;
    const read = async (kind, channels) => {
      const file =
        files.find(file => file.startsWith(`${pictures}_${kind}.`)) ??
        (kind === 'color' && files.find(file => file.startsWith(`${pictures}.`)));
      return file ? readPicture(join(build, 'textures', file), channels) : null;
    };
    // A part of one plain color has no picture in BUILD, and all its points lie in one spot. It is laid out as it looks from the side, a texel for each millimetre.
    const color =
      (await read('color', 3)) ?? (skin.tone && {width: 1, height: 1, channels: 3, values: skin.tone, most: 255});
    if (!color)
      throw new Error(`BUILD holds no picture of "${name}". Is it the folder that make.py of this animal wrote?`);
    if (color.values === skin.tone) skin.uv = skin.uv.map((_, i) => 1000 * skin.points[3 * (i >> 1) + 2 * (i % 2)]);
    Object.assign(skin, {
      color,
      relief: await read('relief', 1),
      rough: await read('rough', 1),
      roughness: [roughness, roughness].flat(),
      depth: (depths[`${pictures}_depth`] ?? depths.depth)?.values[0] ?? 0,
    });
    skin.roughness = [skin.roughness[0], skin.roughness.at(-1)];
    Object.assign(skin, {wide: skin.color.width, high: skin.color.height});
    if (skin.grain) skin.fine = roomIn(skin);
    skin.finer = points => (finer.all ?? 1) * (finer[bodies[mostly(skin, points)].name] ?? 1);
  }
/** The body that moves most of these points. */
function mostly({bones}, points) {
  const votes = new Map();
  for (const i of points) votes.set(bones[4 * i], (votes.get(bones[4 * i]) ?? 0) + 1);
  return [...votes].reduce((most, vote) => (vote[1] > most[1] ? vote : most))[0];
}

const glb = new Glb(),
  meshes = [];
glb.bodies(bodies, raise, turned);
/** Makes one mesh out of some parts, with pictures that they share. */
async function mesh(name, group, size) {
  const scale = lay(group, size);
  for (const skin of group)
    skin.thin = thinned(
      skin,
      skin.triangles,
      Uint8Array.from(spots[skins.indexOf(skin)], spot => shared.get(spot) < 0),
    );
  const {color, lean, feel} = painted(group, size),
    sizes = [];
  const add = async (picture, options) => {
    const file = await webp(picture, options);
    sizes.push(count(file.length / 1000));
    return glb.texture(file);
  };
  const material = {
      name,
      pbrMetallicRoughness: {metallicFactor: 0, baseColorTexture: await add(color, {quality: quality[0]})},
    },
    {coat} = group[0],
    scaly = group.find(({grain}) => grain);
  if (group.some(({relief}) => relief)) material.normalTexture = await add(lean, {quality: quality[1]});
  material.pbrMetallicRoughness.metallicRoughnessTexture = material.occlusionTexture = await add(feel, {
    quality: quality[2],
    size: size / 2,
  });
  if (scaly) {
    // The page takes the picture of a glow for it, because no animal glows.
    const times = acrossOf(scaly) / scaly.grain.wide;
    material.emissiveTexture = {
      ...(await add(pebbles(512, scaly.grain.scales), {quality: quality[1]})),
      extensions: {KHR_texture_transform: {scale: [times, times]}},
    };
    glb.uses('KHR_texture_transform');
  }
  if (coat) {
    material.extensions = {
      KHR_materials_clearcoat: {clearcoatFactor: coat[0], clearcoatRoughnessFactor: coat[1]},
      KHR_materials_specular: {specularFactor: 0},
    };
    glb.uses('KHR_materials_clearcoat');
    glb.uses('KHR_materials_specular');
  }
  meshes.push({...joined(group.map(({thin}) => thin)), material});
  for (const {name, thin, faces, whole} of group)
    tell(
      `${name}: ${count(thin.faces.length / 3)} of ${count(whole)} triangles (${count(whole - faces.length / 3)} never show), off by ${(1000 * thin.off).toFixed(1)} mm${thin.folds ? `, ${thin.folds} folds` : ''}`,
    );
  tell(`${name}: pictures ${size} wide, ${scale.toFixed(2)} times as fine as in the build, ${sizes.join(' + ')} kB`);
}
/** A coat of feathers: a card for each that shows, with a place of its own in a picture that all of them share. */
async function coat() {
  const {picture: size, quality: fine, roughness} = feathers;
  look(
    plumes,
    raw,
    moments.map(places => posed(raw, places)),
    moments.map(places => bare.map(skin => ({points: posed(skin, places), faces: skin.all}))),
  );
  tell('looked at the feathers');
  const shown = plumes.filter(({seen, length, width}) => seen > 0.02 * length * width),
    scale = arrange(shown, size),
    sheet = settle(cards(shown), shown, size),
    light = nooks(
      shown,
      sheet,
      [0, 2, 4].map(k => posed(sheet, moments[k])),
      size,
    ),
    sizes = [];
  tell('looked at the light between them');
  const add = async (picture, options) => {
    const file = await webp(picture, options);
    sizes.push(count(file.length / 1000));
    return glb.texture(file);
  };
  const material = {
    name: 'feathers',
    doubleSided: true,
    alphaMode: 'MASK',
    alphaCutoff: 0.5,
    extensions: {KHR_materials_specular: {specularFactor: 0.44}},
    pbrMetallicRoughness: {
      metallicFactor: 0,
      roughnessFactor: roughness,
      baseColorTexture: await add(plumage(shown, size, light), {quality: fine[0], alphaQuality: fine[1]}),
    },
    occlusionTexture: {
      ...(await add(await barbs(build), {quality: fine[2], size: feathers.barbs})),
      texCoord: 1,
      strength: 0.5,
    },
  };
  glb.uses('KHR_materials_specular');
  meshes.push({...sheet, material, more: {TEXCOORD_1: [sheet.barbs, 'VEC2']}});
  tell(
    `feathers: ${count(shown.length)} of ${count(plumes.length)}, ${count(sheet.faces.length / 3)} of ${count(coated.reduce((sum, {whole}) => sum + whole, 0))} triangles, ${count(sheet.points.length / 3)} points`,
  );
  tell(`feathers: pictures ${size} wide, ${scale.toFixed(2)} texels for each mm, ${sizes.join(' + ')} kB`);
}
await mesh(
  'skin',
  bare.filter(({apart}) => !apart),
  picture,
);
for (const skin of bare) if (skin.apart) await mesh(skin.name, [skin], skin.apart);
if (feathers) await coat();

// ---------- the files ----------
glb.skins(meshes);
glb.clip(flightHeight ? 'glide' : 'walk', stride, raise);
const bytes = await glb.packed();
writeFileSync(join(folder, 'model.glb'), bytes);
// One line for each entry, so that a new version shows what changed.
writeFileSync(
  join(folder, 'measured.json'),
  `{\n${Object.entries(measured)
    .map(
      ([key, value]) =>
        ` ${JSON.stringify(key)}: ${
          Array.isArray(value)
            ? `[\n${value.map(entry => '  ' + JSON.stringify(entry)).join(',\n')}\n ]`
            : JSON.stringify(value)
        }`,
    )
    .join(',\n')}\n}\n`,
);
tell(
  `${join(folder, 'model.glb')}: ${(bytes.length / 1e6).toFixed(2)} MB, ${count(meshes.reduce((sum, {faces}) => sum + faces.length / 3, 0))} triangles`,
);
