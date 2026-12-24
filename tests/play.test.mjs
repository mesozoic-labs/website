// Every animal and robot under /play, as its files in static/exhibits describe it. A new one, or a new design of a
// robot, has to pass before it goes live.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {createRequire} from 'node:module';
import loadMujoco from '@mujoco/mujoco';
import {MeshBasicMaterial} from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Animal} from '../src/components/PlayPage/balance.ts';
import {pushesFor, Robot} from '../src/components/PlayPage/robot.ts';

const here = path => new URL('../' + path, import.meta.url);
const exhibits = createRequire(import.meta.url)('../plugins/play-pages.cjs').readExhibits(here('static/exhibits').pathname);
const WHOLE = {tail: 1, head: 1, tilt: 0};
const nameOf = part => part.userData.name ?? part.name;

async function open(file) {
  const bytes = readFileSync(here('static/exhibits/' + file));
  // A plain material avoids the browser's image decoder.
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(() => ({name: 'geometry-only', loadMaterial: async () => new MeshBasicMaterial()}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}

for (const exhibit of exhibits) {
  const {id, toy, question, page, sizes, designs, sure, credits} = exhibit;

  test(`${id} asks a question, names its sources and loads quickly`, () => {
    assert.match(question, /\?$/, 'question');
    assert.ok(sure.length && credits.length, '"sure" and "credits" need at least one entry each');
    for (const {text, source, link} of [...sure, ...credits]) {
      assert.match(text, /[.?!]$/, `"${text}" needs a full stop`);
      assert.equal(Boolean(source), Boolean(link), `"${text}" needs both "source" and "link", or neither`);
      if (link?.startsWith('/')) assert.ok(existsSync(here('static' + link)), `${link} is not in static/`);
      else if (link) assert.match(link, /^https:\/\//);
    }
    if (page) assert.match(page, /^\/animals\/\w+$/, '"page" is the address of the animal\u2019s own page, like /animals/tyrannosaurus_rex');
    // Visitors on a phone wait for these files. Fewer triangles or a smaller picture make them smaller: see scripts/export-exhibit.mjs.
    for (const [file, most] of Object.entries({'model.glb': 1.5e6, 'skin.glb': 0.75e6})) {
      if (sizes[file]) assert.ok(sizes[file] <= most, `${file} has ${(sizes[file] / 1e6).toFixed(1)} MB. At most ${most / 1e6} MB load quickly enough.`);
    }
    for (const picture of ['poster.webp', 'poster-dark.webp', 'share.jpg']) {
      assert.ok(statSync(here(`static/exhibits/${id}/${picture}`)).size < 150_000, `${picture} is over 150 KB`);
    }
  });

  if (toy === 'balance') test(`${id} stands with its tail and falls the way its balance point says`, async () => {
    const {scene} = await open(id + '/model.glb'), facts = JSON.parse(readFileSync(here(`static/exhibits/${id}/body.json`), 'utf8'));
    const animal = new Animal(scene, facts), end = build => {
      const result = animal.set(build);
      animal.finish();
      return result;
    };
    const whole = end(WHOLE);
    assert.equal(whole.falls, 0, `Its balance point has to be above its feet. It is ${whole.behindToes.toFixed(2)} m behind the toes and ${whole.aheadOfHeels.toFixed(2)} m in front of the heels.`);
    assert.equal(animal.fallen, 0);
    const {falls} = end({...WHOLE, tail: 0});
    assert.equal(Math.sign(animal.fallen), falls, 'It has to fall toward its balance point.');
    assert.equal(animal.down, falls !== 0, 'It has to come to rest on the ground.');
    end(WHOLE);
    assert.equal(animal.fallen, 0, 'It has to stand up again once it has its tail back.');
  });

  if (toy === 'push') {
    const read = ({file}) => readFileSync(here(`static/exhibits/${id}/${file}`), 'utf8');

    test(`${id}: every design stands, tips over sideways and takes the first push from behind`, async t => {
      const mj = await loadMujoco(), robots = designs.map(design => {
        const xml = read(design), names = xml.match(/\bfile="[^"]+"/);
        assert.ok(!names, `${design.file} needs another file (${names}). The page can only show robots that are described in one file.`);
        return {design, robot: new Robot(mj, xml)};
      });
      t.after(() => { for (const {robot} of robots) robot.dispose(); });
      const {first, most} = pushesFor(robots[0].robot.mass);
      for (const {design, robot} of robots) {
        const after = (newtons, way) => {
          robot.reset();
          if (newtons) robot.push(newtons, way);
          robot.advance(5);
          return robot;
        };
        assert.ok(!after(0).fallen && robot.resting, `${design.file}: it has to stand still on its own.`);
        assert.ok(robot.stance.length > 0 && robot.stance.width > 0, `${design.file}: its feet have to touch the ground.`);
        assert.ok(after(most, 'side').outcome.fell, `${design.file}: the hardest push, ${most} N from the side, has to tip it over.`);
        assert.ok(!after(first, 'behind').outcome.fell, `${design.file}: the first push, ${first} N from behind, must not tip it over.`);
      }
    });

    if (sizes['skin.glb']) test(`${id}: its skin fits every design`, async () => {
      const {scene} = await open(id + '/skin.glb'), owners = new Set();
      scene.traverse(part => {
        if (!part.isMesh) return;
        const line = [];
        for (let at = part; at; at = at.parent) line.push(nameOf(at));
        owners.add(line);
      });
      for (const design of designs) {
        const bodies = new Set([...read(design).matchAll(/<body\b[^>]*\bname="([^"]+)"/g)].map(([, name]) => name));
        for (const line of owners) assert.ok(line.some(name => bodies.has(name)), `${design.file} has no body for this piece of skin.glb: ${line.join(' in ')}`);
      }
    });
  }
}
