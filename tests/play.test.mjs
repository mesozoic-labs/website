// Every animal and robot under /play, as its files in static/exhibits describe it. A new one, or a new design of a
// robot, has to pass before it goes live.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import loadMujoco from '@mujoco/mujoco';
import {MeshBasicMaterial, Vector3} from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Animal} from '../src/components/PlayPage/balance.ts';
import {pushesFor, Robot} from '../src/components/PlayPage/robot.ts';

const here = path => new URL('../' + path, import.meta.url);
const {readExhibits} = createRequire(import.meta.url)('../plugins/play-pages.cjs');
const WHOLE = {tail: 1, head: 1, tilt: 0};

let exhibits = [];
try { exhibits = readExhibits(fileURLToPath(here('static/exhibits')), true); } catch (error) {
  test('every folder in static/exhibits is complete', () => { throw error; });
}

async function open(file) {
  const bytes = readFileSync(here('static/exhibits/' + file));
  // A plain material avoids the browser's image decoder.
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
    .register(() => ({name: 'geometry-only', loadMaterial: async () => new MeshBasicMaterial()}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
}

/** The bodies that a skin was made for, and those of them that wear a piece of it. */
function readSkin(file) {
  const bytes = readFileSync(here('static/exhibits/' + file)), {nodes} = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  const bodies = nodes.filter(({name}) => name), piece = ({name, mesh}) => !name && mesh !== undefined;
  return {knows: bodies.map(({name}) => name), dressed: bodies.filter(({mesh, children = []}) => mesh !== undefined || children.some(i => piece(nodes[i]))).map(({name}) => name)};
}

for (const exhibit of exhibits) {
  const {id, toy, question, page, sizes, designs, sure, credits} = exhibit;

  test(`${id} asks a question, names its sources and loads quickly`, () => {
    assert.match(question, /\?$/, '"question" has to end with a question mark');
    assert.ok(sure.length && credits.length, '"sure" and "credits" need at least one entry each');
    for (const {text, source, link} of [...sure, ...credits]) {
      assert.equal(typeof text, 'string', 'Every entry of "sure" and "credits" needs a "text"');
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
      const file = here(`static/exhibits/${id}/${picture}`);
      assert.ok(existsSync(file), `${picture} is missing. This takes it: node scripts/exhibit-pictures.mjs ${id}`);
      assert.ok(statSync(file).size < 150_000, `${picture} is over 150 KB`);
    }
  });

  if (toy === 'balance') test(`${id} stands with its tail and falls the way its balance point says`, async () => {
    const {scene} = await open(id + '/model.glb'), facts = JSON.parse(readFileSync(here(`static/exhibits/${id}/body.json`), 'utf8'));
    const animal = new Animal(scene, facts), parts = new Map(), end = build => {
      const result = animal.set(build);
      animal.finish();
      assert.ok(!animal.advance(1 / 60), 'It has to come to rest.');
      return result;
    };
    scene.traverse(part => parts.set(part.userData.name ?? part.name, part));
    const whole = end(WHOLE);
    assert.equal(whole.falls, 0, `Its balance point has to be above its feet. It is ${whole.behindToes.toFixed(2)} m behind the toes and ${whole.aheadOfHeels.toFixed(2)} m in front of the heels.`);
    assert.equal(animal.fallen, 0);
    assert.ok(end({...WHOLE, head: 1.6}).behindToes < whole.behindToes, 'A bigger head has to move its balance point forward.');
    const {falls, behindToes} = end({...WHOLE, tail: 0});
    assert.equal(Math.sign(animal.fallen), falls, 'It has to fall toward its balance point.');
    assert.equal(animal.down, falls !== 0, 'It has to lie on the ground after a fall.');
    // What visitors see has to agree: the tail is gone, and a part ahead of its toes or behind its heels meets the ground.
    assert.ok(Math.min(...parts.get(facts.tail).scale) < 0.1, 'Its tail has to come off.');
    const {size: {height}, feet} = facts, spots = () => facts.edge.map(({body, at}) => parts.get(body).localToWorld(new Vector3(...at)));
    const lands = ({x, y}) => (falls > 0 ? x - feet.front : feet.back - x) > 0.05 * height && Math.abs(y) < 0.01 * height;
    if (falls) assert.ok(spots().some(lands), 'It has to come down on the ground, on the side to which it falls.');
    if (animal.canTilt) assert.ok(end({tail: 0, head: 1, tilt: 45}).behindToes > behindToes, 'Standing up straighter has to move its balance point back.');
    end(WHOLE);
    assert.equal(animal.fallen, 0, 'It has to stand up again once it has its tail back.');
    end({tail: 1.4, head: 1, tilt: animal.canTilt ? 45 : 0});
    const lowest = Math.min(...spots().map(({y}) => y));
    assert.ok(lowest > -0.01 * height, `Tilted up, it sinks ${(-lowest).toFixed(2)} m into the ground.`);
  });

  if (toy === 'push') {
    const read = ({file}) => readFileSync(here(`static/exhibits/${id}/${file}`), 'utf8').replace(/<!--[^]*?-->/g, '');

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
        const stands = robot.height;
        robot.reset();
        assert.ok(stands > 0.8 * robot.height, `${design.file}: its motors have to hold it up, and its file has to start it on the ground. It sinks from ${robot.height.toFixed(2)} to ${stands.toFixed(2)} m.`);
        assert.ok(robot.stance.length > 0 && robot.stance.width > 0, `${design.file}: its feet have to touch the ground.`);
        // A push on the side of its nose turns it. A second push has to meet it standing still, in the same spot and facing the same way.
        const {trunk} = robot, nose = () => Array.from(robot.data.xipos.subarray(3 * trunk, 3 * trunk + 3), (value, axis) => (axis ? value : value + robot.stance.length / 2));
        for (const seconds of [0.03, 0.3]) {
          robot.reset();
          robot.push(first, 'touch', {body: trunk, point: nose(), direction: [0, 1]});
          robot.advance(seconds);
          const {place: [x, y], heading, fallen} = robot;
          robot.push(first, 'behind');
          assert.ok(robot.data.qvel.every(speed => speed === 0), `${design.file}: a second push has to meet it standing still.`);
          // A small robot may lie on the ground by now. Then it gets up at its start.
          assert.ok(fallen || Math.hypot(robot.place[0] - x, robot.place[1] - y) < 1e-3 && Math.abs(robot.heading - heading) < 0.01, `${design.file}: a second push must not move or turn it first.`);
        }
        assert.ok(after(most, 'side').outcome.fell, `${design.file}: the hardest push, ${most} N from the side, has to tip it over.`);
        assert.ok(!after(first, 'behind').outcome.fell, `${design.file}: the first push, ${first} N from behind, must not tip it over.`);
      }
    });

    if (sizes['skin.glb']) test(`${id}: its skin fits every design`, () => {
      const {knows, dressed} = readSkin(id + '/skin.glb');
      for (const design of designs) {
        const bodies = Array.from(read(design).matchAll(/<body\b[^>]*\bname="([^"]+)"/g), ([, name]) => name);
        // A design may lack parts or have more of them. Both at once means new names, and the page would hang the skin on the wrong parts.
        const added = bodies.filter(name => !knows.includes(name)), gone = dressed.filter(name => !bodies.includes(name));
        assert.ok(!added.length || !gone.length, `${design.file} has parts that skin.glb doesn't know (${added.join(', ')}) and lacks others that it covers (${gone.join(', ')}). `
          + 'Export the skin again onto the newest design. static/exhibits/SOURCES.md has the command: change its date and names. Then delete the designs that the new skin doesn\u2019t fit. '
          + 'Or delete skin.glb and what exhibit.json says about it.');
      }
    });
  }
}
