// Whether every folder in walkers/ and places/ is complete, and whether the words fit the files: npm test
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {test} from 'node:test';
import sharp from 'sharp';
import {address, description, facts, robotLine, title} from '../src/words.ts';

const read = path => JSON.parse(readFileSync(path, 'utf8')), size = path => statSync(path).size, folders = name => readdirSync(name).filter(id => statSync(`${name}/${id}`).isDirectory());
const places = Object.fromEntries(folders('places').map(id => [id, read(`places/${id}/place.json`)]));
const walkers = folders('walkers').map(id => ({id, folder: `walkers/${id}`, about: read(`walkers/${id}/about.json`), measured: read(`walkers/${id}/measured.json`)}));
const animals = walkers.filter(({about}) => about.kind === 'animal'), robots = walkers.filter(({about}) => about.kind === 'robot');
const swims = ({about}) => places[about.place].ground.water > 0;

/** What stands at the beginning of a glb file: its parts, without their numbers. */
function parts(path) {
  const file = readFileSync(path);
  assert.equal(file.toString('latin1', 0, 4), 'glTF', path);
  return JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
}
/** How large the files of a place are together. */
const weight = id => readdirSync(`places/${id}`).reduce((sum, name) => sum + size(`places/${id}/${name}`), 0);

for (const {id, folder, about, measured} of walkers) test(`${id}: its folder is complete`, () => {
  for (const key of ['name', 'place', 'facts', 'madeFrom', 'view', 'tall', ...about.kind === 'animal' ? ['species', 'picture'] : []]) assert.ok(about[key], `about.json says nothing about "${key}"`);
  assert.ok(places[about.place], `there is no folder places/${about.place}`);
  assert.match(about.sources, /^https:\/\/github\.com\/mesozoic-labs\//);
  for (const view of [about.view, about.tall]) for (const key of ['yaw', 'pitch', 'far', 'up', 'ahead']) assert.equal(typeof view[key], 'number', key);
  const {animations, skins, extensionsRequired = []} = parts(`${folder}/model.glb`);
  assert.equal(animations?.length, 1, 'model.glb needs exactly one movement, which is walked on the spot');
  assert.ok(skins?.length, 'model.glb needs bones');
  assert.ok(extensionsRequired.includes('EXT_meshopt_compression'), 'model.glb is not packed');
  assert.ok(size(`${folder}/model.glb`) < (about.kind === 'robot' ? 5e5 : 4e6), 'model.glb is too large for a phone');
  assert.ok(measured.walk.length > 0 && measured.walk.seconds > 0 && measured.bodies.length, 'measured.json is not complete');
});

for (const animal of animals) test(`${animal.id}: its first pictures are there`, async () => {
  for (const [name, width, height] of [['wide.webp', 2880, 900], ['tall.webp', 868, 1400], ['share.jpg', 1200, 630]]) {
    assert.ok(existsSync(`${animal.folder}/${name}`), `${name} is missing: npm run pictures -- ${animal.id}`);
    const picture = await sharp(`${animal.folder}/${name}`).metadata();
    assert.deepEqual([picture.width, picture.height], [width, height], name);
    assert.ok(size(`${animal.folder}/${name}`) < 3e5, name);
  }
});

for (const [id, {light, ground, flecks}] of Object.entries(places)) test(`${id}: this place is complete`, () => {
  const needed = ['land.webp', 'soil.webp', ...ground.leaves ? ['patches.webp', 'strewn.webp', 'order.webp'] : [], ...light.net ? ['net.webp'] : []];
  for (const name of needed) assert.ok(existsSync(`places/${id}/${name}`), `${name} is missing`);
  assert.equal(Boolean(flecks), ground.water > 0, 'flecks float in the sea, and only there');
  assert.ok(ground.water > 0 ? ground.high < 0 : ground.low < 0 && ground.high > 0, 'animals walk at height 0 and swim above the ground');
});

test('the first visit stays small', () => {
  const robot = robots.reduce((sum, {folder}) => sum + size(`${folder}/model.glb`), 0);
  for (const animal of animals) {
    const all = size(`${animal.folder}/model.glb`) + weight(animal.about.place) + (swims(animal) ? 0 : robot);
    assert.ok(all < 8e6, `${animal.id} needs ${(all / 1e6).toFixed(1)} MB`);
  }
});

test('the sizes in the facts are those of the models', () => {
  // The horns of a Triceratops reach farther than its beak, from where its length counts.
  for (const animal of animals.filter(animal => !swims(animal))) {
    const said = Number(/([\d.]+) m long/.exec(animal.about.facts)[1]), {front, back} = animal.measured.size;
    assert.ok(said / (front - back) > .94 && said / (front - back) < 1.02, `${animal.id}: ${said} m said, ${(front - back).toFixed(2)} m measured`);
  }
});

test('the words say what is shown', () => {
  assert.equal(robots.length, 1, 'one robot walks along');
  assert.match(robotLine(false), /simulation/, 'nobody may think that the robot has been built');
  assert.equal(new Set(animals.map(({about}) => address(about))).size, animals.length, 'every animal needs an address of its own');
  for (const animal of animals) {
    const who = {...animal, swims: swims(animal)};
    assert.match(facts(who), swims(animal) ? /, swimming at \d+\.\d\skm\/h\./ : /, walking at \d+\.\d\skm\/h\./);
    assert.ok(title(animal.about).length <= 70 && description(who).length <= 200, animal.id);
  }
});
