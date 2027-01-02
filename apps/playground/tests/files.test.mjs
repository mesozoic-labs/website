// Whether every folder in walkers/ and places/ is complete, and whether the words fit the files: npm test
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync, statSync} from 'node:fs';
import {test} from 'node:test';
import {crc32} from 'node:zlib';
import sharp from 'sharp';
import {sceneFor, scenes} from '../src/scenes.ts';
import {description, facts, robotLine, title, walks} from '../src/words.ts';

/** Says which file is missing or can't be read, and not only that one is. */
const read = path => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (reason) {
    throw new Error(
      existsSync(path) ? `${path}: ${reason.message}` : `${path} is missing. README.md says what makes it.`,
      {cause: reason},
    );
  }
};
const size = path => statSync(path).size,
  folders = name => readdirSync(name).filter(id => statSync(`${name}/${id}`).isDirectory());
const places = Object.fromEntries(folders('places').map(id => [id, read(`places/${id}/place.json`)]));
const walkers = folders('walkers').map(id => ({
  id,
  folder: `walkers/${id}`,
  about: read(`walkers/${id}/about.json`),
  measured: read(`walkers/${id}/measured.json`),
}));
const animals = walkers.filter(({about}) => about.kind === 'animal'),
  robots = walkers.filter(({about}) => about.kind === 'robot');
const swims = ({about}) => places[about.place].ground.water > 0;

/** What stands at the beginning of a glb file: its parts, without their numbers. */
function parts(path) {
  const file = readFileSync(path);
  assert.equal(file.toString('latin1', 0, 4), 'glTF', path);
  return JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
}
/** How large the files of a place are together. */
const weight = id => readdirSync(`places/${id}`).reduce((sum, name) => sum + size(`places/${id}/${name}`), 0);

for (const {id, folder, about, measured} of walkers)
  test(`${id}: its folder is complete`, () => {
    const animal = about.kind === 'animal';
    assert.ok(
      animal || about.kind === 'robot',
      `about.json: "kind" has to be "animal" or "robot", not "${about.kind}"`,
    );
    assert.ok(
      existsSync(`${folder}/model.glb`),
      `model.glb is missing: node tools/${animal ? 'walker.mjs' : 'robot.py'}`,
    );
    for (const key of ['name', 'place', 'facts', 'madeFrom', 'view', 'tall', ...(animal ? ['species', 'picture'] : [])])
      assert.ok(about[key], `about.json says nothing about "${key}"`);
    for (const key of ['sinks', 'nearest'])
      assert.equal(typeof about[key], 'number', `about.json says nothing about "${key}"`);
    assert.ok(places[about.place], `there is no folder places/${about.place}`);
    assert.match(about.sources, /^https:\/\/github\.com\/mesozoic-labs\//);
    if (animal) {
      assert.equal(about.sources, `https://github.com/mesozoic-labs/mesozoic-skins/tree/main/${id}/sculpt`);
      assert.match(about.skinCommit, /^[0-9a-f]{40}$/, 'Record the exact skins commit used for model.glb');
    }
    for (const view of [about.view, about.tall])
      for (const key of ['yaw', 'pitch', 'far', 'up', 'ahead']) assert.equal(typeof view[key], 'number', key);
    const {animations, skins, extensionsRequired = []} = parts(`${folder}/model.glb`);
    assert.equal(animations?.length, 1, 'model.glb needs exactly one movement, which is walked on the spot');
    assert.ok(skins?.length, 'model.glb needs bones');
    assert.ok(extensionsRequired.includes('EXT_meshopt_compression'), 'model.glb is not packed');
    const large = size(`${folder}/model.glb`) / 1e6,
      most = animal ? 4 : 0.5;
    assert.ok(
      large < most,
      `model.glb is too large for a phone: ${large.toFixed(2)} MB, not below ${most}.${animal ? ' Fewer "triangles" or smaller pictures in skin.json make it smaller' : ''}`,
    );
    assert.ok(
      measured.walk.length > 0 &&
        measured.walk.seconds > 0 &&
        measured.bodies.length &&
        (!animal || (measured.reach && measured.head)),
      'measured.json is not complete',
    );
    if (walks(about, swims({about}))) {
      for (const name of ['soles.json', 'soles.png'])
        assert.ok(existsSync(`${folder}/${name}`), `${name} is missing: node tools/soles.mjs ${id}`);
      assert.deepEqual(
        read(`${folder}/soles.json`).made,
        {model: crc32(readFileSync(`${folder}/model.glb`)), sinks: about.sinks},
        `the footprints belong to another model.glb, or to other "sinks": node tools/soles.mjs ${id}`,
      );
    }
  });

for (const animal of animals)
  test(`${animal.id}: its first pictures are there`, async () => {
    for (const [name, width, height] of [
      ['wide.webp', 2880, 900],
      ['middle.webp', 1440, 1080],
      ['tall.webp', 868, 1400],
      ['share.jpg', 1200, 630],
    ]) {
      assert.ok(existsSync(`${animal.folder}/${name}`), `${name} is missing: npm run pictures -- ${animal.id}`);
      const picture = await sharp(`${animal.folder}/${name}`).metadata();
      assert.deepEqual([picture.width, picture.height], [width, height], name);
      assert.ok(
        size(`${animal.folder}/${name}`) < 3e5,
        `${name} is too large for a phone: ${(size(`${animal.folder}/${name}`) / 1e3).toFixed(0)} kB, not below 300`,
      );
    }
  });

for (const [id, {light, ground, flecks, plants}] of Object.entries(places))
  test(`${id}: this place is complete`, () => {
    const needed = [
      'land.webp',
      'soil.webp',
      ...(plants || existsSync(`places/${id}/plants.bin`) ? ['plants.bin', 'leaves.webp', 'shade.webp'] : []),
      ...(ground.leaves ? ['patches.webp'] : []),
      ...(ground.leaves || ground.pebbles ? ['strewn.webp', 'order.webp'] : []),
      ...(ground.mud || ground.pebbles || ground.banks ? ['covers.webp'] : []),
      ...(ground.mud ? ['mud.webp'] : []),
      ...(light.net ? ['net.webp'] : []),
    ];
    for (const name of needed) assert.ok(existsSync(`places/${id}/${name}`), `${name} is missing`);
    assert.ok(!(ground.leaves && ground.pebbles), 'pebbles and leaves share one texture slot');
    if (id === 'dry_river') assert.ok(weight(id) < 1.8e6, 'the dry river landscape exceeds 1.8 MB');
    assert.equal(Boolean(flecks), ground.water > 0, 'flecks float in the sea, and only there');
    assert.ok(
      Number.isInteger(Number((160 / ground.tile).toFixed(6))),
      'the land repeats after 160 m, so its tile has to fit in without a rest',
    );
    assert.ok(
      ground.water > 0 ? ground.high < 0 : ground.low < 0 && ground.high > 0,
      'animals walk at height 0 and swim above the ground',
    );
  });

test('the Stegosaurus tracks match the stride and speed on its profile', () => {
  const {
    folder,
    about,
    measured: {walk},
  } = animals.find(({id}) => id === 'stegosaurus_stenops');
  assert.equal(about.place, 'dry_river');
  const {feet} = read(`${folder}/soles.json`);
  assert.equal(feet.length, 4);
  for (const {steps} of feet) assert.ok(Math.abs(walk.length / steps.length - 1.15) < 0.005);
  assert.ok(Math.abs(walk.length / walk.seconds - 0.58) < 0.01);
});

test('the first visit stays small', () => {
  const robot = robots.reduce((sum, {folder}) => sum + size(`${folder}/model.glb`), 0);
  for (const animal of animals) {
    const all =
      size(`${animal.folder}/model.glb`) +
      weight(animal.about.place) +
      (walks(animal.about, swims(animal)) ? robot : 0);
    assert.ok(all < 8e6, `${animal.id} needs ${(all / 1e6).toFixed(1)} MB`);
  }
});

test('each animal scene matches its anatomical model in the Labs catalog', () => {
  const {models} = read('../../src/data/species.generated.json');
  for (const animal of animals) {
    const {id, about} = animal;
    const model = models.find(entry => entry.species === id && entry.embodiment === 'anatomical');
    assert.ok(model, `Missing anatomical model for ${id}`);
    assert.equal(about.species, model.species_display_name);
    assert.equal(swims(animal), model.workflow === 'swim', id);
    assert.equal(Boolean(about.flightHeight), model.workflow === 'glide', id);
  }
});

test('each animal folder has one stable scene URL, independent of its display name', () => {
  assert.deepEqual(scenes.map(scene => scene.id).sort(), animals.map(animal => animal.id).sort());
  assert.equal(new Set(scenes.map(scene => scene.address)).size, scenes.length);
  assert.equal(scenes[0].id, 'triceratops_horridus');
  assert.equal(scenes[0].canonical, 'https://mesozoiclabs.com/play/');
  for (const scene of scenes) {
    assert.match(scene.address, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    const base = `https://mesozoiclabs.com/play/${scene.address}/`;
    if (scene !== scenes[0]) assert.equal(scene.canonical, base);
    assert.equal(scene.image, base + 'share.jpg');
  }
});

test('the published profiles point to the collection, including the shorter Triceratops and Stegosaurus addresses', () => {
  for (const id of [
    'keuppia_levante',
    'nanaimoteuthis_haggarti',
    'quetzalcoatlus_northropi',
    'stegosaurus_stenops',
    'triceratops_horridus',
    'tyrannosaurus_rex',
    'velociraptor_mongoliensis',
  ]) {
    const slug = {triceratops_horridus: 'triceratops', stegosaurus_stenops: 'stegosaurus'}[id] ?? id;
    assert.equal(sceneFor(id).profile, `https://mesozoiclabs.com/animals/${slug}`);
    assert.equal(sceneFor(id).simulations, `https://mesozoiclabs.com/animals/${slug}/simulations`);
  }
});

test('the sizes in the facts are those of the models', () => {
  const compare = ({id, about}, word, measured, least, most) => {
    const [, number, unit] =
        new RegExp(`([\\d.]+) (c?m) ${word}`).exec(about.facts) ??
        assert.fail(`${id}: the facts need a size like "7 m ${word}"`),
      said = number * (unit === 'cm' ? 0.01 : 1);
    assert.ok(
      said / measured > least && said / measured < most,
      `${id}: ${said} m said, ${measured.toFixed(2)} m measured`,
    );
  };
  // The horns of a Triceratops reach farther than its beak, from where its length counts.
  for (const animal of animals.filter(animal => !swims(animal)))
    if (animal.about.flightHeight) compare(animal, 'wingspan', 2 * animal.measured.size.side, 0.99, 1.01);
    else compare(animal, 'long', animal.measured.size.front - animal.measured.size.back, 0.94, 1.02);
  for (const robot of robots) compare(robot, 'tall', robot.measured.size.height, 0.98, 1.02);
});

test('the words say what is shown', () => {
  assert.equal(robots.length, 1, 'one robot walks along');
  assert.match(
    robotLine(robots[0].about, false),
    /Proposed robot, \d+\scm tall · Scripted walk in simulation\./,
    'nobody may think that the robot has been built',
  );
  for (const animal of animals) {
    const who = {...animal, swims: swims(animal)};
    assert.match(
      facts(who),
      animal.about.flightHeight
        ? /, shown gliding at \d+\.\d\skm\/h\./
        : swims(animal)
          ? /, shown swimming at \d+\.\d\skm\/h\./
          : /, shown walking at \d+\.\d\skm\/h\./,
    );
    assert.equal(title(animal.about), `3D ${animal.about.name} | Mesozoic Labs Playground`);
    assert.ok(title(animal.about).length <= 70 && description(who).length <= 200, animal.id);
  }
});
