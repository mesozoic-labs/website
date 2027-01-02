// Follow the two wing bones through the recorded glide and its join.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loopGlide} from '../tools/walker/model.mjs';

test('the camera follows the mean descent and leaves the original poses intact', () => {
  const values = [0, 0, 100, 1, 0, 0, 0, 0, 2, 0, 99.7, 1, 0, 0, 0, 0.08, 8, 0, 98, 1, 0, 0, 0, 0.04];
  const trace = {time: {values: [0, 0.25, 1]}, qpos: {shape: [3, 8], values: Float64Array.from(values)}};
  const {qpos, times} = loopGlide(trace, 8);
  assert.equal(qpos.values[10], 100.2);
  assert.equal(qpos.values[18], 100);
  assert.equal(qpos.values[23], 0.04);
  assert.equal(qpos.values[24] / times.values.at(-1), 8);
  assert.deepEqual([...qpos.values.slice(25)], values.slice(1, 8));
  assert.throws(() => loopGlide(trace, 9), /free-root/);
  assert.throws(() => loopGlide({qpos: trace.qpos}, 8), /free-root/);
  assert.throws(() => loopGlide({...trace, time: {values: [0, 1, 1]}}, 8), /free-root/);
});

test('Quetzalcoatlus glides clear of the ground, at measured speed and with both wings moving', async () => {
  const folder = 'walkers/quetzalcoatlus_northropi';
  const {reach, walk} = JSON.parse(readFileSync(folder + '/measured.json'));
  assert.ok(Math.abs(walk.length / walk.seconds - 95.149516 / 4) < 0.001);
  assert.ok(reach.low > 14 && reach.high < 17);
  globalThis.self = globalThis;
  const bytes = readFileSync(folder + '/model.glb');
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({name: 'EXT_texture_webp', loadTexture: async () => null}));
  const {
    animations: [clip],
  } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  assert.equal(clip.name, 'glide');
  assert.ok(Math.abs(clip.duration - walk.seconds) < 0.0001);
  for (const side of ['l', 'r']) {
    const {values} = clip.tracks.find(track => track.name === side + '_wing.quaternion');
    assert.ok(values.some((value, i) => Math.abs(value - values[i % 4]) > 0.03));
  }
  for (const {name, values, times} of clip.tracks) {
    const width = values.length / times.length;
    for (let i = 0; i < width; i++) assert.ok(Math.abs(values[i] - values.at(i - width)) < 1e-4, name);
  }
});
