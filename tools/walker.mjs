// Turns an animal from mesozoic-skins into the files that the page shows:
//
//   node tools/walker.mjs triceratops_horridus MODEL.xml BUILD
//
// writes walkers/triceratops_horridus/model.glb and measured.json. MODEL.xml is the walking model, with its walk.npz
// beside it, or swim.npz for one that swims. BUILD is the folder that `make.py` of the same animal wrote: skin.npz, and textures/ with the plain
// colors, the reliefs and the roughness. How fine it gets stands in walkers/triceratops_horridus/skin.json:
//
//   picture       how wide the pictures are that its parts share, in texels
//   quality       of the colors, the normal map and the roughness, from 1 to 100
//   feathers      for parts that are made of feathers. BUILD then has to hold form.npz
//     picture     how wide the picture is in which each has its place
//     barbs       how wide the picture of the finest barbs is, which all of them share
//     quality     of the colors, the edges and the barbs
//     roughness   one number
//   parts         for each part:
//     triangles   how many faces it keeps
//     finer       how much more detail its pictures deserve than others, for pieces that hang on these bodies or for "all"
//     roughness   of its hollows and its tops, or one number, where BUILD has no picture of it
//     pictures    the name of its pictures in BUILD, if it isn't the part's own
//     plain       true for a part of many tiny pieces: its faces alone say how it leans, not the normal map
//     apart       how wide a picture of its own is, for a part that can't share a material with the others
//     coat        how much a wet layer on top mirrors, and how rough that is. Only for a part with a picture of its own
//     feathers    true for a part that is made of feathers. Each of them that shows becomes a card
import {existsSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {arrange, barbs, cards, look, nooks, plumage, readFeathers, settle} from './walker/feathers.mjs';
import {Glb} from './walker/glb.mjs';
import {bodiesOf, posed, readArrays, readModel, skinsOf, strideOf} from './walker/model.mjs';
import {openness, painted, readPicture, webp} from './walker/paint.mjs';
import {joined, lay, normalsOf, spotsOf, thinned} from './walker/shape.mjs';

const [id, source, build] = process.argv.slice(2), folder = join(dirname(fileURLToPath(import.meta.url)), '../walkers', id ?? '');
if (!build) { console.error('Name an animal, its model and its build folder: node tools/walker.mjs triceratops_horridus MODEL.xml BUILD'); process.exit(1); }
const {picture, quality, feathers, parts} = JSON.parse(readFileSync(join(folder, 'skin.json'), 'utf8')), round = (value, digits = 4) => Number(value.toFixed(digits));
const start = Date.now(), tell = text => console.log(`${((Date.now() - start) / 1000).toFixed(0).padStart(4)} s  ${text}`), count = number => Math.round(number).toLocaleString('en');

const loaded = readModel(source), bodies = bodiesOf(loaded), named = skinsOf(loaded, bodies), swims = existsSync(join(dirname(source), 'swim.npz')), stride = strideOf(loaded, bodies, join(dirname(source), swims ? 'swim.npz' : 'walk.npz'));
for (const name of named.keys()) if (!parts[name]) throw new Error(`skin.json says nothing about "${name}".`);
const skins = [...named].map(([name, skin]) => Object.assign(skin, {name, ...parts[name]}));
tell(`read ${skins.length} skins, ${bodies.length} bodies`);

// ---------- what it measures ----------
const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
for (const skin of skins) posed(skin, bodies.map(({place}) => place)).forEach((value, k) => { low[k % 3] = Math.min(low[k % 3], value); high[k % 3] = Math.max(high[k % 3], value); });
// Some models look the other way than they swim. They get turned round. Walkers stand on their feet, and swimmers hang at height 0.
const turned = stride.length < 0, raise = swims ? 0 : -low[2];
const measured = {
  size: {back: round(turned ? -high[0] : low[0]), front: round(turned ? -low[0] : high[0]), height: round(high[2] - low[2]), side: round(Math.max(-low[1], high[1]))},
  walk: {length: round(Math.abs(stride.length)), seconds: round(stride.seconds)},
  bodies: bodies.map(({name, mass, centre}) => ({name, mass: round(mass), centre: centre.map(value => round(value))})),
};

// ---------- its shape ----------
const moments = [0, .2, .4, .6, .8].map(share => stride.poses[Math.round(share * (stride.poses.length - 1))]), spots = spotsOf(skins), poses = moments.map(places => {
  const points = skins.map(skin => posed(skin, places)), normals = normalsOf(skins.map(({faces}, k) => ({points: points[k], faces})), spots);
  return points.map((points, k) => ({points, normals: normals[k]}));
});
openness(skins, poses).forEach((open, k) => { skins[k].open = open; });
// What nobody ever sees, like the foot of a horn inside the head, is left out.
for (const skin of skins) {
  const {faces, open} = skin, shows = f => [0, 1, 2].some(k => open[faces[f + k]] > 0);
  Object.assign(skin, {all: faces, whole: faces.length / 3, faces: faces.filter((_, k) => shows(k - k % 3))});
}
// Through the gaps between feathers some light gets down to the skin.
if (feathers) for (const skin of skins) if (!skin.feathers) skin.open = skin.open.map(open => Math.max(open, .35));
normalsOf(skins, spots).forEach((normals, k) => { skins[k].normals = normals; });
tell('looked at the sky from every point');

// ---------- its pictures ----------
const depths = readArrays(join(build, 'skin.npz')), files = readdirSync(join(build, 'textures'));
for (const skin of skins) if (!skin.feathers) {
  const {name, pictures = name, roughness = [.92, .55], finer = {}} = skin;
  const read = async (kind, channels) => { const file = files.find(file => file.startsWith(`${pictures}_${kind}.`)) ?? (kind === 'color' && files.find(file => file.startsWith(`${pictures}.`))); return file ? readPicture(join(build, 'textures', file), channels) : null; };
  Object.assign(skin, {color: await read('color', 3), relief: await read('relief', 1), rough: await read('rough', 1), roughness: [roughness, roughness].flat(), depth: (depths[`${pictures}_depth`] ?? depths.depth)?.values[0] ?? 0});
  skin.roughness = [skin.roughness[0], skin.roughness.at(-1)];
  Object.assign(skin, {wide: skin.color.width, high: skin.color.height});
  skin.finer = points => (finer.all ?? 1) * (finer[bodies[mostly(skin, points)].name] ?? 1);
}
/** The body that moves most of these points. */
function mostly({bones}, points) {
  const votes = new Map();
  for (const i of points) votes.set(bones[4 * i], (votes.get(bones[4 * i]) ?? 0) + 1);
  return [...votes].reduce((most, vote) => (vote[1] > most[1] ? vote : most))[0];
}

const glb = new Glb(), meshes = [], shared = new Map();
// Two skins have to keep the points where they meet.
spots.forEach((spots, k) => spots.forEach(spot => shared.set(spot, shared.has(spot) && shared.get(spot) !== k ? -1 : k)));
glb.bodies(bodies, raise, turned);
/** Makes one mesh out of some parts, with pictures that they share. */
async function mesh(name, group, size) {
  const scale = lay(group, size);
  for (const skin of group) skin.thin = thinned(skin, skin.triangles, Uint8Array.from(spots[skins.indexOf(skin)], spot => shared.get(spot) < 0));
  const {color, lean, feel} = painted(group, size), sizes = [];
  const add = async (picture, options) => { const file = await webp(picture, options); sizes.push(count(file.length / 1000)); return glb.texture(file); };
  const material = {name, pbrMetallicRoughness: {metallicFactor: 0, baseColorTexture: await add(color, {quality: quality[0]})}}, {coat} = group[0];
  if (group.some(({relief}) => relief)) material.normalTexture = await add(lean, {quality: quality[1]});
  material.pbrMetallicRoughness.metallicRoughnessTexture = material.occlusionTexture = await add(feel, {quality: quality[2], size: size / 2});
  if (coat) {
    material.extensions = {KHR_materials_clearcoat: {clearcoatFactor: coat[0], clearcoatRoughnessFactor: coat[1]}, KHR_materials_specular: {specularFactor: 0}};
    glb.uses('KHR_materials_clearcoat'); glb.uses('KHR_materials_specular');
  }
  meshes.push({...joined(group.map(({thin}) => thin)), material});
  for (const {name, thin, faces, whole} of group) tell(`${name}: ${count(thin.faces.length / 3)} of ${count(whole)} triangles (${count(whole - faces.length / 3)} never show), off by ${(1000 * thin.off).toFixed(1)} mm${thin.folds ? `, ${thin.folds} folds` : ''}`);
  tell(`${name}: pictures ${size} wide, ${scale.toFixed(2)} times as fine as in the build, ${sizes.join(' + ')} kB`);
}
/** A coat of feathers: a card for each that shows, with a place of its own in a picture that all of them share. */
async function coat(group, others) {
  const {picture: size, quality: fine, roughness} = feathers, all = await readFeathers(build, group), first = cards(all);
  look(all, first, moments.map(places => posed(first, places)), moments.map(places => others.map(skin => ({points: posed(skin, places), faces: skin.all}))));
  tell('looked at the feathers');
  const shown = all.filter(({seen, length, width}) => seen > .02 * length * width), scale = arrange(shown, size), sheet = settle(cards(shown), shown, size), light = nooks(shown, sheet, [0, 2, 4].map(k => posed(sheet, moments[k])), size), sizes = [];
  tell('looked at the light between them');
  const add = async (picture, options) => { const file = await webp(picture, options); sizes.push(count(file.length / 1000)); return glb.texture(file); };
  const material = {
    name: 'feathers', doubleSided: true, alphaMode: 'MASK', alphaCutoff: .5, extensions: {KHR_materials_specular: {specularFactor: .44}},
    pbrMetallicRoughness: {metallicFactor: 0, roughnessFactor: roughness, baseColorTexture: await add(plumage(shown, size, light), {quality: fine[0], alphaQuality: fine[1]})},
    occlusionTexture: {...await add(await barbs(build), {quality: fine[2], size: feathers.barbs}), texCoord: 1, strength: .5},
  };
  glb.uses('KHR_materials_specular');
  meshes.push({...sheet, material, more: {TEXCOORD_1: [sheet.barbs, 'VEC2']}});
  tell(`feathers: ${count(shown.length)} of ${count(all.length)}, ${count(sheet.faces.length / 3)} of ${count(group.reduce((sum, {whole}) => sum + whole, 0))} triangles, ${count(sheet.points.length / 3)} points`);
  tell(`feathers: pictures ${size} wide, ${scale.toFixed(2)} texels for each mm, ${sizes.join(' + ')} kB`);
}
const bare = skins.filter(({feathers}) => !feathers);
await mesh('skin', bare.filter(({apart}) => !apart), picture);
for (const skin of bare) if (skin.apart) await mesh(skin.name, [skin], skin.apart);
if (feathers) await coat(skins.filter(({feathers}) => feathers), bare);

// ---------- the files ----------
glb.skins(meshes);
glb.clip('walk', stride, raise);
const bytes = await glb.packed();
writeFileSync(join(folder, 'model.glb'), bytes);
// One line for each entry, so that a new version shows what changed.
writeFileSync(join(folder, 'measured.json'), `{\n${Object.entries(measured).map(([key, value]) => ` ${JSON.stringify(key)}: ${Array.isArray(value)
  ? `[\n${value.map(entry => '  ' + JSON.stringify(entry)).join(',\n')}\n ]` : JSON.stringify(value)}`).join(',\n')}\n}\n`);
tell(`${join(folder, 'model.glb')}: ${(bytes.length / 1e6).toFixed(2)} MB, ${count(meshes.reduce((sum, {faces}) => sum + faces.length / 3, 0))} triangles`);
