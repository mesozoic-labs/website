// Reads a MuJoCo model: its bodies, the skins that bend with them, and one stride of its walk.
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {inflateRawSync} from 'node:zlib';
import {Matrix4, Quaternion, Vector3} from 'three';
import {use} from './use.mjs';

const {default: loadMujoco} = await use('@mujoco/mujoco');
const mj = await loadMujoco();

const placeAt = (positions, turns, k) =>
  new Matrix4().compose(
    new Vector3().fromArray(positions, 3 * k),
    new Quaternion(turns[4 * k + 1], turns[4 * k + 2], turns[4 * k + 3], turns[4 * k]),
    new Vector3(1, 1, 1),
  );

/** Loads a model file together with the files it names, in the pose it is built in. */
export function readModel(file) {
  const files = new mj.MjVFS(),
    missing = [];
  const add = path => {
    if (!existsSync(join(dirname(file), path))) {
      missing.push(path);
      return '';
    }
    const content = readFileSync(join(dirname(file), path));
    files.addBuffer(path, content);
    return content.toString();
  };
  // The text of an included file counts as if it stood in the first one.
  const whole = text =>
    text.replace(/<!--[^]*?-->/g, '').replace(/<include\b[^>]*?\bfile="([^"]+)"[^>]*>/g, (_, path) => whole(add(path)));
  const xml = whole(readFileSync(file, 'utf8')),
    place = name => [...xml.matchAll(new RegExp(`<compiler\\b[^>]*\\b${name}="([^"]*)"`, 'g'))].at(-1)?.[1];
  const parts = Array.from(xml.matchAll(/<(\w+)\b[^>]*?\bfile="([^"]+)"/g), ([, tag, name]) =>
    join(place(tag === 'skin' ? 'meshdir' : tag + 'dir') || place('assetdir') || '', name),
  );
  for (const path of new Set(parts)) add(path);
  if (missing.length) throw new Error(`${file} names files that are not there:\n  ${missing.join('\n  ')}`);
  const model = mj.MjModel.from_xml_string(readFileSync(file, 'utf8'), files),
    data = new mj.MjData(model);
  files.delete();
  mj.mj_resetData(model, data);
  mj.mj_forward(model, data);
  return {model, data};
}

/** The bodies with their places, parents first. */
export function bodiesOf({model, data}) {
  const bodies = [];
  for (let id = 1; id < model.nbody; id++) {
    const name = model.body(id).name;
    if (!name) throw new Error(`Body ${id} needs a name.`);
    bodies.push({
      id,
      name,
      parent: bodies.find(body => body.id === model.body_parentid[id]) ?? null,
      place: placeAt(data.xpos, data.xquat, id),
      mass: model.body_mass[id],
      centre: Array.from(model.body_ipos.subarray(3 * id, 3 * id + 3)),
    });
  }
  return bodies;
}

/** The skins by name: points, corners, where the picture lies, and the four bodies that move each point most. */
export function skinsOf({model}, bodies) {
  const skins = new Map(),
    row = new Map(bodies.map((body, k) => [body.id, k]));
  for (let s = 0; s < model.nskin; s++) {
    const first = model.skin_vertadr[s],
      count = model.skin_vertnum[s],
      uvAt = model.skin_texcoordadr[s];
    const skin = {
      points: model.skin_vert.slice(3 * first, 3 * (first + count)),
      uv: model.skin_texcoord.slice(2 * uvAt, 2 * (uvAt + count)),
      faces: Uint32Array.from(
        model.skin_face.subarray(3 * model.skin_faceadr[s], 3 * (model.skin_faceadr[s] + model.skin_facenum[s])),
      ),
      bones: new Uint16Array(4 * count),
      weights: new Float32Array(4 * count),
      binds: new Map(),
    };
    for (let b = model.skin_boneadr[s]; b < model.skin_boneadr[s] + model.skin_bonenum[s]; b++) {
      const bone = row.get(model.skin_bonebodyid[b]),
        from = model.skin_bonevertadr[b];
      skin.binds.set(bone, placeAt(model.skin_bonebindpos, model.skin_bonebindquat, b));
      for (let k = from; k < from + model.skin_bonevertnum[b]; k++)
        keepStrongest(skin, 4 * model.skin_bonevertid[k], bone, model.skin_bonevertweight[k]);
    }
    for (let i = 0; i < 4 * count; i += 4) {
      const sum = skin.weights[i] + skin.weights[i + 1] + skin.weights[i + 2] + skin.weights[i + 3] || 1;
      for (let k = i; k < i + 4; k++) skin.weights[k] /= sum;
    }
    // A part of one plain color has no picture.
    const look = model.skin_matid[s],
      room = model.mat_texid.length / model.nmat;
    if (look >= 0 && model.mat_texid.subarray(room * look, room * (look + 1)).every(texture => texture < 0))
      skin.tone = Uint8Array.from(model.mat_rgba.subarray(4 * look, 4 * look + 3), value => Math.round(255 * value));
    skins.set(mj.mj_id2name(model, mj.mjtObj.mjOBJ_SKIN.value, s), skin);
  }
  if (!skins.size) throw new Error('The model has no skin.');
  return skins;
}
/** A 3D file has room for four bodies at each point. The strongest four carry nearly all of the weight. */
function keepStrongest({bones, weights}, at, bone, weight) {
  for (let k = at; k < at + 4; k++)
    if (weight > weights[k]) {
      [bones[k], bone] = [bone, bones[k]];
      [weights[k], weight] = [weight, weights[k]];
    }
}

/** Where the points of a skin stand while the bodies stand at these places. */
export function posed({points, bones, weights, binds}, places) {
  const moves = places.map((place, k) =>
      binds.has(k) ? place.clone().multiply(binds.get(k).clone().invert()).elements : null,
    ),
    out = new Float32Array(points.length);
  for (let i = 0; i < points.length / 3; i++)
    for (let k = 4 * i; k < 4 * i + 4; k++) {
      const weight = weights[k],
        m = moves[bones[k]],
        [x, y, z] = [points[3 * i], points[3 * i + 1], points[3 * i + 2]];
      if (weight)
        for (let c = 0; c < 3; c++) out[3 * i + c] += weight * (m[c] * x + m[4 + c] * y + m[8 + c] * z + m[12 + c]);
    }
  return out;
}

/** One stride of a recorded walk, on the spot: from the first frame to the first one that looks the same again. */
export function strideOf({model, data}, bodies, file, flight = false) {
  const {qpos, times} = flight ? loopGlide(readArrays(file), model.nq) : readArrays(file),
    [count, size] = qpos.shape,
    pose = i => qpos.values.subarray(i * size, (i + 1) * size),
    start = pose(0);
  const same = other => start.every((value, k) => k === 0 || Math.abs(value - other[k]) < 1e-3);
  let end = flight ? count - 1 : 6;
  while (end < count && !same(pose(end))) end++;
  if (end >= count) throw new Error(`${file} does not repeat, so it cannot be shown as a walk.`);
  const length = pose(end)[0] - start[0],
    time = i => (times ? times.values[i] - times.values[0] : i / 24),
    frames = bodies.map(() => []),
    poses = [];
  for (let i = 0; i <= end; i++) {
    data.qpos.set(pose(i));
    data.qpos[0] = pose(i)[0] - start[0] - length * (time(i) / time(end)); // The page moves it forward.
    mj.mj_kinematics(model, data);
    const places = bodies.map(body => placeAt(data.xpos, data.xquat, body.id));
    poses.push(places);
    bodies.forEach(({parent}, k) => {
      const move = new Vector3(),
        turn = new Quaternion(),
        last = frames[k].at(-1)?.turn;
      (parent ? places[bodies.indexOf(parent)].clone().invert().multiply(places[k]) : places[k]).decompose(
        move,
        turn,
        new Vector3(),
      );
      if (last && turn.dot(last) < 0) turn.set(-turn.x, -turn.y, -turn.z, -turn.w); // The short way round.
      frames[k].push({move, turn});
    });
  }
  return {frames, poses, times: Array.from({length: end + 1}, (_, i) => time(i)), length, seconds: time(end)};
}

/** A measured glide descends and ends in a different pose. For a loop, follow its
 * mean descent with the camera, and allow a third of a second to return to the first
 * pose. Keep every sampled orientation and the original mean horizontal speed. */
export function loopGlide({time, qpos}, nq) {
  const [count, width] = qpos?.shape ?? [],
    last = (count - 1) * width,
    t = time?.values;
  if (
    !Number.isInteger(count) ||
    count < 2 ||
    width !== nq ||
    qpos.values?.length !== count * width ||
    t?.length !== count ||
    t[0] !== 0 ||
    t.some((value, i) => !Number.isFinite(value) || (i && value <= t[i - 1])) ||
    !qpos.values.every(Number.isFinite) ||
    qpos.values[last] <= qpos.values[0]
  )
    throw new Error('Expected timed free-root poses of a forward glide.');
  const duration = t[count - 1],
    blend = 1 / 3,
    distance = qpos.values[last] - qpos.values[0],
    descent = qpos.values[last + 2] - qpos.values[2],
    values = new Float64Array((count + 1) * width);
  values.set(qpos.values);
  for (let i = 0; i < count; i++) values[i * width + 2] -= (descent * t[i]) / duration;
  values.set(values.subarray(0, width), count * width);
  values[count * width] += distance * (1 + blend / duration);
  return {qpos: {shape: [count + 1, width], values}, times: {values: [...t, duration + blend]}};
}

/** The arrays of an .npz file, which is a zip of .npy files. Texts are left out. */
export function readArrays(file) {
  const zip = readFileSync(file),
    arrays = {},
    kinds = {
      '<f8': Float64Array,
      '<f4': Float32Array,
      '<i8': BigInt64Array,
      '<i4': Int32Array,
      '<u4': Uint32Array,
      '<i2': Int16Array,
      '<u2': Uint16Array,
      '|u1': Uint8Array,
      '|i1': Int8Array,
      '|b1': Uint8Array,
    };
  let at = zip.readUInt32LE(zip.lastIndexOf('PK\x05\x06', undefined, 'latin1') + 16);
  while (zip.readUInt32LE(at) === 0x02014b50) {
    const [method, size] = [zip.readUInt16LE(at + 10), zip.readUInt32LE(at + 20)],
      [name, extra, comment] = [28, 30, 32].map(offset => zip.readUInt16LE(at + offset));
    const local = zip.readUInt32LE(at + 42),
      start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28),
      packed = zip.subarray(start, start + size);
    const npy = method ? inflateRawSync(packed) : packed,
      body = 10 + npy.readUInt16LE(8),
      head = npy.toString('latin1', 10, body);
    const kind = kinds[head.match(/'descr': '([^']+)'/)[1]],
      shape = head
        .match(/'shape': \(([^)]*)\)/)[1]
        .split(',')
        .filter(n => n.trim())
        .map(Number);
    if (kind) {
      if (shape.length > 1 && head.includes("'fortran_order': True"))
        throw new Error(`${file} holds columns before rows.`);
      const values = new kind(npy.buffer.slice(npy.byteOffset + body, npy.byteOffset + npy.length));
      arrays[zip.toString('latin1', at + 46, at + 46 + name).replace(/\.npy$/, '')] = {
        shape,
        values: kind === BigInt64Array ? Int32Array.from(values, Number) : values,
      };
    }
    at += 46 + name + extra + comment;
  }
  return arrays;
}
