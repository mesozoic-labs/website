// Turn a MuJoCo model into the files that a page under /play needs.
//
//   node scripts/export-exhibit.mjs MODEL.xml static/exhibits/NAME
//
// writes two files into the folder: model.glb, the animal to look at, and body.json, what its parts weigh and
// where its feet are. A walk.npz beside the model lets the animal walk in. Options:
//
//   --triangles 50000    how many triangles to keep: more look finer and load slower
//   --texture 2048       how wide the largest picture on its skin may be, in pixels
//   --pose NAME          the named pose to stand in, instead of the pose the model is built in
//   --tail NAME          the first body of the tail, if its name holds neither "tail" nor "caudal"
//   --head NAME          the body of the head, if its name holds neither "skull" nor "head"
//
// For a robot, --onto ROBOT.xml writes only skin.glb: the visible parts of MODEL.xml, hung on the bodies of the robot
// that have the same names. --rename OLD=NEW,OLD=NEW changes how a name in MODEL.xml begins, so that it finds its body.
//
// No Blender or Python is needed.
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {parseArgs} from 'node:util';
import {inflateRawSync} from 'node:zlib';
import loadMujoco from '@mujoco/mujoco';
import {pack} from 'gltfpack';
import sharp from 'sharp';
import {Color, Matrix3, Matrix4, Quaternion, SRGBColorSpace, Vector3} from 'three';
// The page draws robots with the same code, so both show a model in the same way.
import {chooseColor, isVisible, placeAt, shapeOf} from '../src/components/PlayPage/shapes.ts';

let options, source, folder;
try {
  ({values: options, positionals: [source, folder]} = parseArgs({allowPositionals: true, options: {
    triangles: {type: 'string', default: '50000'},
    texture: {type: 'string', default: '2048'},
    pose: {type: 'string'},
    tail: {type: 'string'},
    head: {type: 'string'},
    onto: {type: 'string'},
    rename: {type: 'string', default: ''},
  }}));
  for (const name of ['triangles', 'texture']) if (!(options[name] > 0)) throw new Error(`--${name} needs a number above zero.`);
  if (!folder) throw new Error('Name a model and a folder: node scripts/export-exhibit.mjs MODEL.xml static/exhibits/NAME');
} catch (error) {
  console.error(`${error.message}\nThe top of scripts/export-exhibit.mjs explains the options.`);
  process.exit(1);
}
const round = (value, digits = 4) => Number(value.toFixed(digits));

// ---------- reading the model ----------
const mj = await loadMujoco();

/** Loads a model file together with the files it names. */
function read(file) {
  const files = new mj.MjVFS(), missing = [];
  const add = path => {
    if (!existsSync(join(dirname(file), path))) { missing.push(path); return ''; }
    const content = readFileSync(join(dirname(file), path));
    files.addBuffer(path, content);
    return content.toString();
  };
  // The text of an included file counts as if it stood in the first one.
  const whole = text => text.replace(/<!--[^]*?-->/g, '').replace(/<include\b[^>]*?\bfile="([^"]+)"[^>]*>/g, (_, path) => whole(add(path)));
  const xml = whole(readFileSync(file, 'utf8')), place = name => [...xml.matchAll(new RegExp(`<compiler\\b[^>]*\\b${name}="([^"]*)"`, 'g'))].at(-1)?.[1];
  const parts = Array.from(xml.matchAll(/<(\w+)\b[^>]*?\bfile="([^"]+)"/g), ([, tag, name]) => join(place(tag === 'skin' ? 'meshdir' : tag + 'dir') || place('assetdir') || '', name));
  for (const path of new Set(parts)) add(path);
  if (missing.length) throw new Error(`${file} names files that are not there:\n  ${missing.join('\n  ')}`);
  const model = mj.MjModel.from_xml_string(readFileSync(file, 'utf8'), files);
  files.delete();
  const names = Array.from({length: model.nbody}, (_, b) => model.body(b).name);
  if (names.some((name, b) => b && !name)) throw new Error(`Every body in ${file} needs a name.`);
  return {model, data: new mj.MjData(model), names};
}

/** Puts the model into the pose it is built in, or into one of its named poses. */
function stand({model, data}, pose) {
  const poses = Array.from({length: model.nkey}, (_, k) => model.key(k).name);
  if (pose && !poses.includes(pose)) throw new Error(`${source} has no pose "${pose}". It has: ${poses.join(', ') || 'none'}`);
  if (pose) mj.mj_resetDataKeyframe(model, data, poses.indexOf(pose));
  else mj.mj_resetData(model, data);
  mj.mj_forward(model, data);
}

const bodyPlace = ({data}, body) => placeAt(data.xpos, data.xquat, body);

/** The arrays of an .npz file, which is a zip of .npy files. */
function readNpz(file) {
  const zip = readFileSync(file), arrays = {};
  let at = zip.readUInt32LE(zip.lastIndexOf('PK\x05\x06', undefined, 'latin1') + 16);
  while (zip.readUInt32LE(at) === 0x02014b50) {
    const [method, size] = [zip.readUInt16LE(at + 10), zip.readUInt32LE(at + 20)];
    const [name, extra, comment] = [28, 30, 32].map(offset => zip.readUInt16LE(at + offset));
    const local = zip.readUInt32LE(at + 42), start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const packed = zip.subarray(start, start + size), npy = method ? inflateRawSync(packed) : Buffer.from(packed);
    const head = npy.subarray(10, 10 + npy.readUInt16LE(8)).toString('latin1');
    const kind = {'<f8': Float64Array, '<f4': Float32Array}[head.match(/'descr': '([^']+)'/)[1]];
    if (kind && !head.includes("'fortran_order': True")) {
      const body = npy.subarray(10 + npy.readUInt16LE(8));
      const values = new kind(body.buffer.slice(body.byteOffset, body.byteOffset + body.length));
      const [rows, columns = 1] = head.match(/'shape': \(([^)]*)\)/)[1].split(',').filter(n => n.trim()).map(Number);
      arrays[zip.toString('latin1', at + 46, at + 46 + name).replace(/\.npy$/, '')] =
        Array.from({length: rows}, (_, i) => values.slice(i * columns, (i + 1) * columns));
    }
    at += 46 + name + extra + comment;
  }
  return arrays;
}

// ---------- what can be seen ----------
/** The points, normals and corners of one part, in the frame of its body. */
function shape(model, geom) {
  const found = shapeOf(mj, model, geom);
  if (!found) return null;
  const {position, normal, uv} = found.attributes, faces = found.index?.array ?? Array.from({length: position.count}, (_, k) => k);
  // Only meshes say where a picture goes on them.
  return {points: position.array, normals: normal.array, faces: Array.from(faces), uv: model.geom_type[geom] === mj.mjtGeom.mjGEOM_MESH.value && uv ? uv.array : null};
}
function moved(points, matrix) {
  const v = new Vector3(), out = new Float32Array(points.length);
  for (let k = 0; k < points.length; k += 3) v.fromArray(points, k).applyMatrix4(matrix).toArray(out, k);
  return out;
}
function turned(normals, matrix) {
  const v = new Vector3(), turn = new Matrix3().getNormalMatrix(matrix), out = new Float32Array(normals.length);
  for (let k = 0; k < normals.length; k += 3) v.fromArray(normals, k).applyMatrix3(turn).normalize().toArray(out, k);
  return out;
}

/** What a part looks like: its picture or its color, and how rough it is. The model's own files say so. */
function look(model, material, own) {
  const roles = model.nmat ? model.mat_texid.length / model.nmat : 0;
  const texture = material < 0 ? -1 : model.mat_texid[material * roles + mj.mjtTextureRole.mjTEXROLE_RGB.value];
  const roughness = material < 0 ? 0.7 : round(Math.max(0.05, 1 - model.mat_shininess[material]), 2);
  const repeat = material < 0 ? [1, 1] : model.mat_texrepeat.subarray(2 * material, 2 * material + 2);
  return {rgba: chooseColor(model, material, own), texture, roughness, repeat};
}
function pixels(model, texture) {
  const [width, height, channels] = [model.tex_width[texture], model.tex_height[texture], model.tex_nchannel[texture]], at = model.tex_adr[texture];
  return {width, height, channels, bytes: Buffer.from(model.tex_data.subarray(at, at + width * height * channels))};
}

/** Normals of a skin. Corners that lie on the same spot share one, so that no seam shows between two pieces of its picture. */
function smoothNormals(points, faces) {
  const spots = new Map(), spot = new Int32Array(points.length / 3);
  for (let i = 0; i < spot.length; i++) {
    const key = `${points[3 * i].toFixed(6)},${points[3 * i + 1].toFixed(6)},${points[3 * i + 2].toFixed(6)}`;
    if (!spots.has(key)) spots.set(key, spots.size);
    spot[i] = spots.get(key);
  }
  const sums = new Float64Array(3 * spots.size), [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let f = 0; f < faces.length; f += 3) {
    a.fromArray(points, 3 * faces[f]); b.fromArray(points, 3 * faces[f + 1]).sub(a); c.fromArray(points, 3 * faces[f + 2]).sub(a);
    b.cross(c);
    for (let k = 0; k < 3; k++) { const s = 3 * spot[faces[f + k]]; sums[s] += b.x; sums[s + 1] += b.y; sums[s + 2] += b.z; }
  }
  const out = new Float32Array(points.length);
  for (let i = 0; i < spot.length; i++) a.fromArray(sums, 3 * spot[i]).normalize().toArray(out, 3 * i);
  return out;
}

/** Everything visible, as pieces of a mesh: stiff ones that hang on one body and soft ones that follow several. */
function pieces({model}) {
  const out = [];
  for (let i = 0; i < model.ngeom; i++) {
    const part = isVisible(model, i) && shape(model, i);
    if (part) out.push({body: model.geom_bodyid[i], ...part, look: look(model, model.geom_matid[i], Array.from(model.geom_rgba.subarray(4 * i, 4 * i + 4)))});
  }
  for (let s = 0; s < model.nskin; s++) {
    if (model.skin_group[s] > 2) continue;
    const first = model.skin_vertadr[s], count = model.skin_vertnum[s], uvAt = model.skin_texcoordadr[s];
    const points = Float32Array.from(model.skin_vert.subarray(3 * first, 3 * (first + count)));
    const faces = Array.from(model.skin_face.subarray(3 * model.skin_faceadr[s], 3 * (model.skin_faceadr[s] + model.skin_facenum[s])));
    const normals = smoothNormals(points, faces), inflate = model.skin_inflate[s];
    if (inflate) for (let k = 0; k < points.length; k++) points[k] += inflate * normals[k];
    const weights = Array.from({length: count}, () => []), binds = new Map();
    for (let b = model.skin_boneadr[s]; b < model.skin_boneadr[s] + model.skin_bonenum[s]; b++) {
      const body = model.skin_bonebodyid[b], from = model.skin_bonevertadr[b];
      binds.set(body, placeAt(model.skin_bonebindpos, model.skin_bonebindquat, b));
      for (let k = from; k < from + model.skin_bonevertnum[b]; k++) weights[model.skin_bonevertid[k]].push([body, model.skin_bonevertweight[k]]);
    }
    // A 3D file keeps four bodies for each corner. The strongest four carry nearly all of the weight.
    for (const list of weights) {
      list.sort((a, b) => b[1] - a[1]).splice(4);
      const sum = list.reduce((total, [, weight]) => total + weight, 0) || 1;
      for (const entry of list) entry[1] /= sum;
    }
    out.push({
      points, normals, faces, weights, binds, look: look(model, model.skin_matid[s], Array.from(model.skin_rgba.subarray(4 * s, 4 * s + 4))),
      uv: uvAt < 0 ? null : Float32Array.from(model.skin_texcoord.subarray(2 * uvAt, 2 * (uvAt + count))),
    });
  }
  if (!out.length) throw new Error(`${source} shows nothing: it has no visible skin, mesh or shape.`);
  return out;
}

// ---------- writing a 3D file ----------
const linear = rgb => new Color().setRGB(...rgb.slice(0, 3), SRGBColorSpace).toArray();

/** Collects the parts of a .glb file. */
class Glb {
  chunks = []; length = 0; json = {
    asset: {version: '2.0', generator: 'scripts/export-exhibit.mjs'}, extensionsUsed: [], extensionsRequired: [], scene: 0, scenes: [{nodes: [0]}],
    nodes: [], meshes: [], materials: [], textures: [], images: [], samplers: [], skins: [], animations: [], accessors: [], bufferViews: [], buffers: [],
  };
  view(bytes, target) {
    const buffer = Buffer.from(bytes.buffer ?? bytes, bytes.byteOffset, bytes.byteLength), gap = -buffer.length & 3;
    this.json.bufferViews.push({buffer: 0, byteOffset: this.length, byteLength: buffer.length, ...(target && {target})});
    this.chunks.push(buffer, Buffer.alloc(gap)); this.length += buffer.length + gap;
    return this.json.bufferViews.length - 1;
  }
  accessor(values, type, {target, bounds} = {}) {
    const size = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16}[type];
    const componentType = values instanceof Float32Array ? 5126 : values instanceof Uint32Array ? 5125 : 5123;
    const entry = {bufferView: this.view(values, target), componentType, count: values.length / size, type};
    if (bounds) {
      entry.min = Array(size).fill(Infinity); entry.max = Array(size).fill(-Infinity);
      values.forEach((value, k) => { entry.min[k % size] = Math.min(entry.min[k % size], value); entry.max[k % size] = Math.max(entry.max[k % size], value); });
    }
    this.json.accessors.push(entry);
    return this.json.accessors.length - 1;
  }
  bytes() {
    const json = Object.fromEntries(Object.entries({...this.json, buffers: [{byteLength: this.length}]}).filter(([, value]) => !Array.isArray(value) || value.length));
    let text = Buffer.from(JSON.stringify(json)); text = Buffer.concat([text, Buffer.alloc(-text.length & 3, ' ')]);
    const word = (...values) => { const b = Buffer.alloc(4 * values.length); values.forEach((value, i) => b.writeUInt32LE(value, 4 * i)); return b; };
    return Buffer.concat([word(0x46546c67, 2, 28 + text.length + this.length, text.length, 0x4e4f534a), text, word(this.length, 0x004e4942), ...this.chunks]);
  }
}

async function write(file, {model}, parts, places, stride) {
  const glb = new Glb(), {json} = glb, materials = new Map();
  const largest = Math.max(1, ...parts.filter(p => p.uv && p.look.texture >= 0).map(p => Math.max(model.tex_width[p.look.texture], model.tex_height[p.look.texture])));
  const shrink = Math.min(1, Number(options.texture) / largest);

  /** A part with a picture gets a material of its own. Plain parts share one for each roughness and carry their color themselves. */
  async function material({look, uv}) {
    const {texture, roughness, rgba, repeat} = look, clear = rgba[3] < 1;
    const flat = model.tex_type?.[texture] === mj.mjtTexture.mjTEXTURE_2D.value;
    const key = texture >= 0 && uv && flat ? `picture ${texture} ${rgba} ${repeat} ${roughness}` : `plain ${roughness} ${clear}`;
    if (materials.has(key)) return materials.get(key);
    const entry = {name: key, pbrMetallicRoughness: {metallicFactor: 0, roughnessFactor: roughness}, ...(clear && {alphaMode: 'BLEND'})};
    if (key.startsWith('picture')) {
      const {width, height, channels, bytes} = pixels(model, texture), small = Math.max(width, height) <= 128;
      const size = small ? 1 : Math.max(shrink, Math.min(1, 512 / Math.max(width, height)));
      let image = sharp(bytes, {raw: {width, height, channels}});
      if (size < 1) image = image.resize(Math.round(width * size), Math.round(height * size), {kernel: 'lanczos3'});
      json.images.push({bufferView: glb.view(await image.webp(small ? {lossless: true} : {quality: 82, effort: 6}).toBuffer()), mimeType: 'image/webp'});
      // Tiny pictures are color ramps. Smaller copies of them would bleed one color into the next.
      json.samplers.push({magFilter: 9729, minFilter: small ? 9729 : 9987, wrapS: 10497, wrapT: 10497});
      json.textures.push({sampler: json.samplers.length - 1, extensions: {EXT_texture_webp: {source: json.images.length - 1}}});
      json.extensionsUsed = json.extensionsRequired = ['EXT_texture_webp'];
      entry.pbrMetallicRoughness.baseColorTexture = {index: json.textures.length - 1};
      if (rgba.some(value => value !== 1)) entry.pbrMetallicRoughness.baseColorFactor = [...linear(rgba), rgba[3]];
    }
    json.materials.push(entry); materials.set(key, json.materials.length - 1);
    return json.materials.length - 1;
  }
  /** The color of a plain part. A picture that is wrapped around a shape in some other way counts with its average color. */
  const averages = new Map();
  function color({texture, rgba}) {
    const own = linear(rgba);
    if (texture < 0) return [...own, rgba[3]];
    if (!averages.has(texture)) {
      const {channels, bytes} = pixels(model, texture), sum = [0, 0, 0];
      for (let k = 0; k < bytes.length; k += channels) for (let c = 0; c < 3; c++) sum[c] += bytes[k + (channels < 3 ? 0 : c)];
      averages.set(texture, linear(sum.map(value => value / (bytes.length / channels) / 255)));
    }
    return [...own.map((value, c) => value * averages.get(texture)[c]), rgba[3]];
  }

  // One node for each body, in the standing pose. The first node turns MuJoCo's frame (z up) into that of 3D files (y up).
  json.nodes.push({name: 'model', rotation: [-Math.SQRT1_2, 0, 0, Math.SQRT1_2], children: []});
  const node = new Map([[0, 0]]);
  for (const [body, place] of places) {
    const p = new Vector3(), q = new Quaternion();
    (body.parent ? places.get(body.parent).clone().invert().multiply(place) : place).decompose(p, q, new Vector3());
    node.set(body, json.nodes.length);
    (json.nodes[body.parent ? node.get(body.parent) : 0].children ??= []).push(json.nodes.length);
    json.nodes.push({name: body.name, translation: p.toArray(), rotation: q.toArray()});
  }
  const byId = new Map([...places.keys()].map(body => [body.id, body]));

  // Pieces with the same look and the same bodies become one mesh.
  const meshes = new Map();
  for (const part of parts) {
    const look = await material(part);
    let key = part.weights ? 'soft' : part.body;
    if (part.weights) {
      // Two skins can only share a mesh if they were fitted to the same pose.
      for (let n = 0; ; n++) {
        const same = meshes.get(`soft ${n}`);
        if (!same || [...part.binds].every(([body, bind]) => !same.binds.has(body) || same.binds.get(body).elements.every((v, k) => Math.abs(v - bind.elements[k]) < 1e-6))) { key = `soft ${n}`; break; }
      }
    }
    if (!meshes.has(key)) meshes.set(key, {binds: new Map(), body: part.body, looks: new Map()});
    const mesh = meshes.get(key);
    for (const [body, bind] of part.binds ?? []) mesh.binds.set(body, bind);
    if (!mesh.looks.has(look)) mesh.looks.set(look, []);
    mesh.looks.get(look).push(part);
  }
  for (const [key, {binds, body, looks}] of meshes) {
    const joints = [...binds.keys()], primitives = [];
    for (const [look, list] of looks) {
      const total = list.reduce((sum, part) => sum + part.points.length / 3, 0), soft = Boolean(list[0].weights);
      const pictured = Boolean(json.materials[look].pbrMetallicRoughness.baseColorTexture);
      const points = new Float32Array(3 * total), normals = new Float32Array(3 * total), faces = [];
      const paint = new Float32Array((pictured ? 2 : 4) * total), bones = new Uint16Array(soft ? 4 * total : 0), weights = new Float32Array(soft ? 4 * total : 0);
      let at = 0;
      for (const part of list) {
        const count = part.points.length / 3, plain = pictured ? null : color(part.look);
        points.set(part.points, 3 * at); normals.set(part.normals, 3 * at);
        for (const corner of part.faces) faces.push(corner + at);
        for (let i = 0; i < count; i++) {
          if (pictured) { paint[2 * (at + i)] = part.uv[2 * i] * part.look.repeat[0]; paint[2 * (at + i) + 1] = part.uv[2 * i + 1] * part.look.repeat[1]; }
          else paint.set(plain, 4 * (at + i));
          part.weights?.[i].forEach(([bone, weight], k) => { bones[4 * (at + i) + k] = joints.indexOf(bone); weights[4 * (at + i) + k] = weight; });
        }
        at += count;
      }
      primitives.push({material: look, indices: glb.accessor(Uint32Array.from(faces), 'SCALAR', {target: 34963}), attributes: {
        POSITION: glb.accessor(points, 'VEC3', {target: 34962, bounds: true}), NORMAL: glb.accessor(normals, 'VEC3', {target: 34962}),
        ...(pictured ? {TEXCOORD_0: glb.accessor(paint, 'VEC2', {target: 34962})} : {COLOR_0: glb.accessor(paint, 'VEC4', {target: 34962})}),
        ...(soft && {JOINTS_0: glb.accessor(bones, 'VEC4', {target: 34962}), WEIGHTS_0: glb.accessor(weights, 'VEC4', {target: 34962})}),
      }});
    }
    json.meshes.push({primitives});
    if (!joints.length) { json.nodes[node.get(byId.get(body))].mesh = json.meshes.length - 1; continue; }
    const inverse = Float32Array.from(joints.flatMap(bone => binds.get(bone).clone().invert().elements));
    json.skins.push({joints: joints.map(bone => node.get(byId.get(bone))), inverseBindMatrices: glb.accessor(inverse, 'MAT4')});
    json.nodes.push({name: `${key} skin`.replace('soft 0 ', ''), mesh: json.meshes.length - 1, skin: json.skins.length - 1});
    json.scenes[0].nodes.push(json.nodes.length - 1);
  }

  if (stride) {
    const time = glb.accessor(Float32Array.from(stride.times), 'SCALAR', {bounds: true}), animation = {name: 'walk', samplers: [], channels: []};
    for (const [body, frames] of stride.frames) for (const path of ['translation', 'rotation']) {
      const values = Float32Array.from(frames.flatMap(frame => frame[path])), size = path === 'rotation' ? 4 : 3;
      if (values.every((value, k) => Math.abs(value - values[k % size]) < 1e-5)) {
        // A part that keeps still while walking may still stand differently from the standing pose.
        const rest = json.nodes[node.get(body)][path];
        if (rest.every((value, k) => Math.abs(value - values[k]) < 1e-5)) continue;
      }
      animation.samplers.push({input: time, output: glb.accessor(values, path === 'rotation' ? 'VEC4' : 'VEC3'), interpolation: 'LINEAR'});
      animation.channels.push({sampler: animation.samplers.length - 1, target: {node: node.get(body), path}});
    }
    json.animations.push(animation);
  }

  const triangles = parts.reduce((sum, part) => sum + part.faces.length / 3, 0), keep = Math.min(1, Number(options.triangles) / triangles);
  const raw = glb.bytes(); let packed;
  await pack(['-i', 'raw.glb', '-o', 'packed.glb', '-si', String(round(keep, 6)), '-se', '0.003', '-vp', '14', '-vt', '12', '-vn', '8', '-kn', '-km', '-cc', '-ce', 'ext'],
    {read: () => new Uint8Array(raw), write: (_, bytes) => { packed = Buffer.from(bytes); }});
  mkdirSync(dirname(file), {recursive: true});
  writeFileSync(file, packed);
  console.log(`${file}: ${(packed.length / 1e6).toFixed(2)} MB, ${Math.round(triangles * keep).toLocaleString('en')} of ${triangles.toLocaleString('en')} triangles, ${json.nodes.length} parts`);
}

// ---------- what an animal needs to stand and to fall ----------
/** The corners of the smallest outline around some points, seen from the side. */
function outline(points) {
  const sorted = [...points].sort((a, b) => a.x - b.x || a.z - b.z), turn = (o, a, b) => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);
  const half = list => { const out = []; for (const p of list) { while (out.length > 1 && turn(out.at(-2), out.at(-1), p) <= 0) out.pop(); out.push(p); } return out.slice(0, -1); };
  return [...half(sorted), ...half(sorted.reverse())];
}

function weigh(loaded, parts, places) {
  const {model, names} = loaded, bodies = [...places.keys()];
  const first = (wanted, pattern, what) => {
    const found = wanted ? bodies.find(b => b.name === wanted) : bodies.find(b => pattern.test(b.name) && !(b.parent && pattern.test(b.parent.name)));
    if (!found) throw new Error(`Which body is the ${what}? Name it with --${what}. The bodies are: ${names.slice(1).join(', ')}`);
    return found;
  };
  const tail = first(options.tail, /tail|caudal/i, 'tail'), head = first(options.head, /skull|head/i, 'head');
  const within = (b, top) => { for (let at = b; at; at = at.parent) if (at === top) return true; return false; };

  // Every visible corner in the standing pose, with the body that moves it most.
  const corners = [], v = new Vector3(), sum = new Vector3();
  for (const part of parts) {
    const moves = new Map([...(part.binds ?? [])].map(([id, bind]) => [id, places.get(bodies.find(b => b.id === id)).clone().multiply(bind.clone().invert())]));
    for (let i = 0; i < part.points.length / 3; i++) {
      v.fromArray(part.points, 3 * i);
      if (part.weights && !part.weights[i].length) continue;
      if (part.weights) { sum.set(0, 0, 0); for (const [id, weight] of part.weights[i]) sum.addScaledVector(v.clone().applyMatrix4(moves.get(id)), weight); }
      else sum.copy(v).applyMatrix4(places.get(bodies.find(b => b.id === part.body)));
      corners.push({x: sum.x, y: sum.y, z: sum.z, body: bodies.find(b => b.id === (part.weights ? part.weights[i][0][0] : part.body))});
    }
  }
  const span = key => { let low = Infinity, high = -Infinity; for (const c of corners) { low = Math.min(low, c[key]); high = Math.max(high, c[key]); } return [low, high]; };
  const [length, width, height] = ['x', 'y', 'z'].map(span), nose = corners.find(c => c.x === length[1]).body;
  if (!within(nose, head)) console.warn(`The frontmost point hangs on "${nose.name}" and not on "${head.name}". If it is the nose, a bigger head would not show: hang it on the head in the model.`);
  // The feet are what lies on the ground: the lowest part of the body, up to a two-hundredth of its height.
  const lowest = height[0], down = corners.filter(c => c.z < lowest + (height[1] - lowest) / 200);
  const feet = {back: Math.min(...down.map(c => c.x)), front: Math.max(...down.map(c => c.x)), side: Math.max(...down.map(c => Math.abs(c.y)))};
  // Falling, it lands on whatever sticks out: its chin, its chest or its tail. Its outline shows which spots can.
  const edge = [b => within(b, tail), b => within(b, head), b => !within(b, tail) && !within(b, head)].flatMap(mine => {
    const spots = [];
    for (const c of outline(corners.filter(c => mine(c.body)))) if (!spots.length || Math.hypot(c.x - spots.at(-1).x, c.z - spots.at(-1).z) > (length[1] - length[0]) / 40) spots.push(c);
    return spots.map(c => ({body: c.body.name, at: new Vector3(c.x, c.y, c.z).applyMatrix4(places.get(c.body).clone().invert()).toArray().map(n => round(n))}));
  });
  const legs = bodies.filter(b => b.parent && !b.parent.parent && down.some(c => within(c.body, b)));
  return {lowest, facts: {
    size: {back: round(length[0]), front: round(length[1]), height: round(height[1] - lowest), side: round(Math.max(-width[0], width[1]))},
    feet: Object.fromEntries(Object.entries(feet).map(([key, value]) => [key, round(value)])),
    legs: legs.map(b => b.name), tail: tail.name, head: head.name,
    bodies: bodies.map(({id, name}) => ({name, mass: round(model.body_mass[id]), centre: Array.from(model.body_ipos.subarray(3 * id, 3 * id + 3), n => round(n))})),
    edge,
  }};
}

/** One stride of a recorded walk: from the first frame to the first one that looks the same again. */
function walk(loaded, file, bodies) {
  const {model, data} = loaded, {qpos, times} = readNpz(file);
  const same = (a, b) => a.every((value, k) => k === 0 || Math.abs(value - b[k]) < 1e-3);
  const end = qpos.findIndex((pose, i) => i > 5 && same(pose, qpos[0]));
  if (end < 0) throw new Error(`${file} does not repeat, so it cannot be shown as a walk.`);
  const length = qpos[end][0] - qpos[0][0], frames = new Map(bodies.map(body => [body, []]));
  const time = i => (times ? times[i][0] - times[0][0] : i / 24);
  for (let i = 0; i <= end; i++) {
    data.qpos.set(qpos[i]);
    data.qpos[0] = qpos[i][0] - qpos[0][0] - length * (time(i) / time(end)); // It walks on the spot. The page moves it forward.
    mj.mj_kinematics(model, data);
    for (const body of bodies) {
      const p = new Vector3(), q = new Quaternion(), at = bodyPlace(loaded, body.id);
      (body.parent ? bodyPlace(loaded, body.parent.id).invert().multiply(at) : at).decompose(p, q, new Vector3());
      const last = frames.get(body).at(-1)?.rotation;
      if (last && q.dot(new Quaternion(...last)) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      frames.get(body).push({translation: p.toArray(), rotation: q.toArray()});
    }
  }
  return {frames, times: Array.from({length: end + 1}, (_, i) => time(i)), length: round(length), seconds: round(time(end))};
}

// ---------- start ----------
/** The bodies with their places, parents first. */
function skeleton(loaded) {
  const {model, names} = loaded, list = new Map(), places = new Map();
  for (let id = 1; id < model.nbody; id++) {
    const body = {id, name: names[id], parent: list.get(model.body_parentid[id])};
    list.set(id, body); places.set(body, bodyPlace(loaded, id));
  }
  return places;
}

/** One line for each entry, so that a new version shows in a pull request what changed. */
const text = facts => `{\n${Object.entries(facts).map(([key, value]) => ` ${JSON.stringify(key)}: ${Array.isArray(value) && typeof value[0] === 'object'
  ? `[\n${value.map(entry => '  ' + JSON.stringify(entry)).join(',\n')}\n ]` : JSON.stringify(value)}`).join(',\n')}\n}\n`;

async function animal() {
  const loaded = read(source), file = join(dirname(source), 'walk.npz');
  stand(loaded, options.pose);
  const places = skeleton(loaded), parts = pieces(loaded), {facts, lowest} = weigh(loaded, parts, places), [middle] = loaded.data.subtree_com;
  const stride = existsSync(file) ? walk(loaded, file, [...places.keys()]) : null;
  for (const place of places.values()) place.premultiply(new Matrix4().makeTranslation(0, 0, -lowest));
  if (stride) facts.walk = {length: stride.length, seconds: stride.seconds};
  await write(join(folder, 'model.glb'), loaded, parts, places, stride);
  writeFileSync(join(folder, 'body.json'), text(facts));
  const {size, feet, bodies} = facts, mass = bodies.reduce((total, part) => total + part.mass, 0);
  console.log(`${join(folder, 'body.json')}: ${round(mass, 1).toLocaleString('en')} kg, ${round(size.front - size.back, 2)} m long, its feet reach from ${feet.back} to ${feet.front} m, its balance point is at ${round(middle)} m`
    + (stride ? `, it walks ${round(stride.length / stride.seconds, 2)} m a second` : ''));
}

async function robotSkin() {
  const dressed = read(source), robot = read(options.onto), renames = options.rename.split(',').filter(Boolean).map(pair => pair.split('='));
  stand(dressed); stand(robot);
  const from = skeleton(dressed), to = skeleton(robot), lost = new Set(), trunk = places => [...places.values()][0].clone().invert();
  const partner = name => renames.reduce((found, [old, now]) => (name.startsWith(old) ? now + name.slice(old.length) : found), name);
  const parts = pieces(dressed).flatMap(part => {
    if (part.weights) throw new Error(`${source} has a skin that bends. A robot can only wear stiff parts.`);
    const [here, place] = [...from].find(([body]) => body.id === part.body), [there, target] = [...to].find(([body]) => body.name === partner(here.name)) ?? [];
    if (!there) { lost.add(here.name); return []; }
    // Both robots stand with their trunks in the same spot. The part keeps its place there and moves with its new body.
    const fit = trunk(to).multiply(target).invert().multiply(trunk(from).multiply(place));
    return {...part, body: there.id, points: moved(part.points, fit), normals: turned(part.normals, fit)};
  });
  if (lost.size) console.log(`Left out, because ${options.onto} has no body for them: ${[...lost].join(', ')}`);
  await write(join(folder, 'skin.glb'), dressed, parts, to);
}

try {
  await (options.onto ? robotSkin() : animal());
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
