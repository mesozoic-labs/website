// Writes a 3D file (.glb): bodies, skins, pictures and one clip.
import {Quaternion, Vector3} from 'three';
import {use} from './use.mjs';

const {pack: gltfpack} = await use('gltfpack');
const SIZES = {SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16},
  TYPES = new Map([
    [Float32Array, 5126],
    [Uint32Array, 5125],
    [Uint16Array, 5123],
    [Uint8Array, 5121],
  ]);

/** Collects the parts of the file. */
export class Glb {
  chunks = [];
  length = 0;
  json = {
    asset: {version: '2.0', generator: 'tools/walker.mjs'},
    extensionsUsed: [],
    extensionsRequired: [],
    scene: 0,
    scenes: [{nodes: [0]}],
    nodes: [],
    meshes: [],
    materials: [],
    textures: [],
    images: [],
    samplers: [{magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497}],
    skins: [],
    animations: [],
    accessors: [],
    bufferViews: [],
    buffers: [],
  };
  view(bytes, target) {
    const buffer = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength),
      gap = -buffer.length & 3;
    this.json.bufferViews.push({
      buffer: 0,
      byteOffset: this.length,
      byteLength: buffer.length,
      ...(target && {target}),
    });
    this.chunks.push(buffer, Buffer.alloc(gap));
    this.length += buffer.length + gap;
    return this.json.bufferViews.length - 1;
  }
  accessor(values, type, target, bounds = false) {
    const size = SIZES[type],
      entry = {
        bufferView: this.view(values, target),
        componentType: TYPES.get(values.constructor),
        count: values.length / size,
        type,
      };
    if (bounds) {
      entry.min = Array(size).fill(Infinity);
      entry.max = Array(size).fill(-Infinity);
      values.forEach((value, k) => {
        entry.min[k % size] = Math.min(entry.min[k % size], value);
        entry.max[k % size] = Math.max(entry.max[k % size], value);
      });
    }
    return this.json.accessors.push(entry) - 1;
  }
  /** A picture for materials to refer to. */
  texture(webp) {
    this.uses('EXT_texture_webp', true);
    const source = this.json.images.push({bufferView: this.view(webp), mimeType: 'image/webp'}) - 1;
    return {index: this.json.textures.push({sampler: 0, extensions: {EXT_texture_webp: {source}}}) - 1};
  }
  uses(extension, needed = false) {
    for (const list of [this.json.extensionsUsed, ...(needed ? [this.json.extensionsRequired] : [])])
      if (!list.includes(extension)) list.push(extension);
  }
  /** One node for each body. The first node turns MuJoCo's frame (z up) into that of 3D files (y up), and round if it is `turned`. `raise` puts the feet on the ground. */
  bodies(bodies, raise, turned = false) {
    const {nodes} = this.json;
    nodes.push({
      name: 'model',
      rotation: turned ? [0, Math.SQRT1_2, Math.SQRT1_2, 0] : [-Math.SQRT1_2, 0, 0, Math.SQRT1_2],
      children: [],
    });
    for (const {name, parent, place} of bodies) {
      const move = new Vector3(),
        turn = new Quaternion();
      (parent ? parent.place.clone().invert().multiply(place) : place).decompose(move, turn, new Vector3());
      if (!parent) move.z += raise;
      (nodes[parent ? 1 + bodies.indexOf(parent) : 0].children ??= []).push(nodes.length);
      nodes.push({name, translation: move.toArray(), rotation: turn.toArray()});
    }
  }
  /** Meshes that bend with the bodies. All of them share one set of bones. */
  skins(meshes) {
    const binds = new Map(meshes.flatMap(mesh => [...mesh.binds])),
      joints = [...binds.keys()].sort((a, b) => a - b),
      {json} = this;
    json.skins.push({
      joints: joints.map(bone => 1 + bone),
      inverseBindMatrices: this.accessor(
        Float32Array.from(joints.flatMap(bone => binds.get(bone).clone().invert().elements)),
        'MAT4',
      ),
    });
    const primitives = meshes.map(({material, faces, points, normals, place, bones, weights, more = {}}) => ({
      material: json.materials.push(material) - 1,
      indices: this.accessor(faces, 'SCALAR', 34963),
      attributes: {
        POSITION: this.accessor(points, 'VEC3', 34962, true),
        NORMAL: this.accessor(normals, 'VEC3', 34962),
        TEXCOORD_0: this.accessor(place, 'VEC2', 34962),
        JOINTS_0: this.accessor(
          Uint16Array.from(bones, (bone, k) => (weights[k] ? joints.indexOf(bone) : 0)),
          'VEC4',
          34962,
        ),
        WEIGHTS_0: this.accessor(weights, 'VEC4', 34962),
        ...Object.fromEntries(
          Object.entries(more).map(([name, [values, type]]) => [name, this.accessor(values, type, 34962)]),
        ),
      },
    }));
    json.meshes.push({primitives});
    json.scenes[0].nodes.push(json.nodes.push({name: 'skin', mesh: json.meshes.length - 1, skin: 0}) - 1);
  }
  /** The clip in which it walks on the spot. Bodies that keep still are left out. */
  clip(name, {frames, times}, raise) {
    const {json} = this,
      input = this.accessor(Float32Array.from(times), 'SCALAR', undefined, true),
      clip = {name, samplers: [], channels: []};
    frames.forEach((list, k) => {
      const node = 1 + k,
        top = json.nodes[0].children.includes(node);
      for (const [path, values, size] of [
        ['translation', list.flatMap(({move: {x, y, z}}) => [x, y, top ? z + raise : z]), 3],
        ['rotation', list.flatMap(({turn}) => turn.toArray()), 4],
      ]) {
        if (values.every((value, i) => Math.abs(value - json.nodes[node][path][i % size]) < 1e-5)) continue;
        clip.samplers.push({
          input,
          output: this.accessor(Float32Array.from(values), size === 3 ? 'VEC3' : 'VEC4'),
          interpolation: 'LINEAR',
        });
        clip.channels.push({sampler: clip.samplers.length - 1, target: {node, path}});
      }
    });
    json.animations.push(clip);
  }
  bytes() {
    const json = Object.fromEntries(
      Object.entries({...this.json, buffers: [{byteLength: this.length}]}).filter(
        ([, value]) => !Array.isArray(value) || value.length,
      ),
    );
    let text = Buffer.from(JSON.stringify(json));
    text = Buffer.concat([text, Buffer.alloc(-text.length & 3, ' ')]);
    const words = (...values) => {
      const out = Buffer.alloc(4 * values.length);
      values.forEach((value, i) => out.writeUInt32LE(value, 4 * i));
      return out;
    };
    return Buffer.concat([
      words(0x46546c67, 2, 28 + text.length + this.length, text.length, 0x4e4f534a),
      text,
      words(this.length, 0x004e4942),
      ...this.chunks,
    ]);
  }
  /** The finished file, with its numbers packed as small as the eye allows. */
  async packed() {
    const raw = this.bytes();
    let out;
    await gltfpack(
      [
        '-i',
        'raw.glb',
        '-o',
        'packed.glb',
        '-vp',
        '14',
        '-vt',
        '14',
        '-vn',
        '10',
        '-kn',
        '-km',
        '-ke',
        '-cc',
        '-ce',
        'ext',
      ],
      {
        read: () => new Uint8Array(raw),
        write: (_, bytes) => {
          out = Buffer.from(bytes);
        },
      },
    );
    return out;
  }
}
