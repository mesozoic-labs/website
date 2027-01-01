// Whether the robot's file is small enough, its feet stand still on the ground, and its walk closes: npm test
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {AnimationMixer, Vector3} from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

globalThis.self = globalThis; // GLTFLoader expects a browser.
const read = path => JSON.parse(readFileSync(path, 'utf8')),
  mm = metres => `${(metres * 1000).toFixed(2)} mm`;

for (const id of readdirSync('walkers').filter(id => read(`walkers/${id}/about.json`).kind === 'robot'))
  test(`${id}: how it is made and how it walks`, async t => {
    const {walk, bodies} = read(`walkers/${id}/measured.json`),
      bytes = readFileSync(`walkers/${id}/model.glb`),
      loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
      meshes = [];
    loader.register(() => ({name: 'EXT_texture_webp', loadTexture: async () => null})); // No pictures: a plugin of this name comes before the one that would load them.
    const {
      scene,
      animations: [clip],
    } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    scene.traverse(part => {
      if (part.isMesh) meshes.push(part);
    });
    const [skin] = meshes,
      {position, skinIndex} = skin.geometry.attributes,
      triangles = skin.geometry.index.count / 3;
    assert.equal(meshes.length, 1, 'one mesh, so that it is drawn at once');
    assert.ok(
      skin.isSkinnedMesh && triangles <= 25_000 && bytes.length <= 4e5,
      `${triangles} triangles, ${bytes.length} bytes`,
    );
    for (const {name} of bodies)
      assert.ok(
        skin.skeleton.bones.some(bone => bone.name === name),
        `no joint has the name ${name}`,
      );

    // The clip ends where it begins, and goes on there as smoothly as everywhere.
    for (const {name, times, values} of clip.tracks) {
      const wide = values.length / times.length,
        step = k =>
          Math.hypot(
            ...Array.from(
              {length: wide},
              (_, i) =>
                values[(k + 1) * wide + i] -
                2 * values[k * wide + i] +
                values[(k ? k - 1 : times.length - 2) * wide + i],
            ),
          );
      for (let i = 0; i < wide; i++) assert.ok(Math.abs(values[i] - values.at(i - wide)) < 1e-4, `${name} jumps`);
      assert.ok(
        step(0) <= 1.5 * Math.max(...Array.from({length: times.length - 2}, (_, k) => step(k + 1))),
        `${name} jerks`,
      );
    }

    const mixer = new AnimationMixer(scene),
      action = mixer.clipAction(clip).play(),
      spot = new Vector3(),
      MOMENTS = 480;
    const pose = k => {
      action.time = (k / MOMENTS) * walk.seconds;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      skin.skeleton.update();
    };
    const place = i => skin.getVertexPosition(i, spot).applyMatrix4(skin.matrixWorld);
    let sinks = 0;
    const low = new Set();
    for (let k = 0; k < MOMENTS; k += 20) {
      pose(k);
      for (let i = 0; i < position.count; i++) if (place(i).y < 0.004) low.add(i);
    }
    /** Where each corner of a sole has touched the ground: how far ahead and to the side, at least and at most. */
    const prints = new Map(),
      standing = [];
    for (let k = 0; k < MOMENTS; k++) {
      pose(k);
      const feet = new Set(),
        here = (k / MOMENTS) * walk.length;
      for (const i of low) {
        const {x, y, z} = place(i),
          foot = skinIndex.getX(i);
        sinks = Math.max(sinks, -y);
        if (y > 0.0005) continue;
        feet.add(foot);
        // Each foot comes down once in a stride. If it still stands when the clip begins again, that is a stride farther ahead.
        const print =
          prints.get(i) ??
          prints.set(i, {last: k, from: [Infinity, Infinity], to: [-Infinity, -Infinity], stride: 0}).get(i);
        if (k - print.last > MOMENTS / 4) print.stride = -walk.length;
        print.last = k;
        [x + here + print.stride, z].forEach((value, axis) => {
          print.from[axis] = Math.min(print.from[axis], value);
          print.to[axis] = Math.max(print.to[axis], value);
        });
      }
      standing.push(feet.size);
    }
    const slips = Math.max(...[...prints.values()].map(({from, to}) => Math.hypot(to[0] - from[0], to[1] - from[1])));
    t.diagnostic(
      `${triangles} triangles, ${Math.round(bytes.length / 1000)} kB. A foot that stands slips by up to ${mm(slips)} and sinks in by up to ${mm(sinks)}. ${Math.min(...standing)} to ${Math.max(...standing)} feet stand at a time`,
    );
    assert.ok(slips < 0.003, `a foot slips by ${mm(slips)}`);
    assert.ok(sinks < 0.003, `a foot sinks in by ${mm(sinks)}`);
    assert.ok(Math.min(...standing) > 0, 'it floats');
  });
