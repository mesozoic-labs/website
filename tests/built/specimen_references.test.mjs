// Follow the same collection → specimen → fossil record links a visitor sees.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import catalog from '../../src/data/scenes.json' with {type: 'json'};

const build = new URL('../../build/', import.meta.url);

function mainContent(route) {
  const html = readFileSync(new URL(route.slice(1) + '.html', build), 'utf8');
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/);
  assert.ok(main, `Missing main content on ${route}`);
  return main[1];
}

test('collection cards and their profiles link to the same published playground scene', () => {
  const scenes = new Map(catalog.animals.filter(scene => scene.profile).map(({profile, slug}) => [profile, slug]));
  const links = html => [...html.matchAll(/href="https:\/\/mesozoiclabs\.com\/play\/([^"]*)"/g)].map(match => match[1]);
  for (const [, card] of mainContent('/animals').matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)) {
    const slug = card.match(/href="\/animals\/([a-z_]+)"/)[1];
    const expected = scenes.has(slug) ? [scenes.get(slug) + '/'] : [];
    assert.deepEqual(links(card), expected, 'Collection card for ' + slug);
    const profile = mainContent('/animals/' + slug);
    assert.deepEqual(links(profile), expected, 'Profile for ' + slug);
    assert.equal(profile.includes('aria-describedby="scene-description"'), scenes.has(slug), slug);
    assert.equal(profile.includes('id="scene-description"'), scenes.has(slug), slug);
    scenes.delete(slug);
  }
  assert.deepEqual([...scenes.keys()], [], 'Missing collection cards');
  assert.deepEqual(links(mainContent('/animals/triceratops_horridus')), ['triceratops/']);
});

test('profiles distinguish a scene from the model studied on the page', () => {
  for (const [slug, scene, study] of [
    ['keuppia_levante', 'Keuppia swimming', 'Robot simulation'],
    ['nanaimoteuthis_haggarti', 'Nanaimoteuthis swimming', 'Anatomical model'],
    ['stegosaurus', 'Stegosaurus walking', 'Anatomical model'],
    ['triceratops', 'Triceratops walking', 'Anatomical model'],
  ]) {
    const profile = mainContent('/animals/' + slug).replaceAll('<!-- -->', '');
    assert.ok(profile.includes('Animated reconstruction of ' + scene), slug);
    const overview = profile.split('role="tabpanel"')[1];
    assert.ok(overview.includes(study), slug);
  }
});

test('the collection and fossil index lead to matching profiles and records in both directions', () => {
  const collection = mainContent('/animals');
  const index = mainContent('/animals/fossil-record');
  assert.ok(collection.includes('href="/animals/fossil-record"'));
  assert.ok(index.includes('href="/animals"'));
  const cards = [...collection.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)];
  assert.ok(cards.length > 0, 'Animal collection has no specimen cards');
  const names = cards.map(([, card]) => card.match(/<h2>([^<]+)<\/h2>/)[1]);
  assert.deepEqual(
    names,
    [...names].sort((a, b) => a.localeCompare(b, 'en')),
    'Collection should open in A–Z order',
  );
  const speciesRoutes = new Map();
  for (const [, card] of cards) {
    const route = card.match(/href="(\/animals\/[a-z_]+)"/)?.[1];
    const species = card.match(/<i>([^<]+)<\/i>/)?.[1];
    assert.ok(route && species, 'Each card needs a specimen route and scientific name');
    assert.ok(!speciesRoutes.has(species), `Duplicate collection entry for ${species}`);
    speciesRoutes.set(species, route);
    const profile = mainContent(route);
    const referenceRoute = route + '/fossils';
    assert.match(profile, new RegExp(`href="${referenceRoute}"[^>]*>Fossil record</a>`), route);
    const record = mainContent(referenceRoute);
    assert.match(record, new RegExp(`href="${route}"[^>]*>Animal profile</a>`), referenceRoute);
    assert.equal(record.match(/<h1\b[^>]*>([^<]+)<\/h1>/)?.[1], species, referenceRoute);
    assert.match(
      record,
      /<h2\b[^>]*id="reconstructing-the-model"/,
      `Missing reconstruction notes on ${referenceRoute}`,
    );
    const references = record.match(/<h2\b[^>]*id="references"[^>]*>[\s\S]*?<\/h2>([\s\S]*?)<\/ul>/)?.[1];
    assert.match(references ?? '', /href="https?:\/\//, `Missing published source links on ${referenceRoute}`);
  }
  assert.deepEqual(
    [...index.matchAll(/href="(\/animals\/[a-z_]+)\/fossils"/g)].map(match => match[1]).sort(),
    [...speciesRoutes.values()].sort(),
    'The fossil index should list one record per species',
  );

  const triceratops = speciesRoutes.get('Triceratops horridus');
  assert.equal(triceratops, '/animals/triceratops');
  const robotRoute = '/animals/triceratops_horridus';
  assert.ok(mainContent(triceratops).includes(`href="${robotRoute}"`), 'Triceratops must link to its training robot');
  const robot = mainContent(robotRoute);
  assert.ok(robot.includes('href="/animals/triceratops/fossils"'));
  assert.ok(robot.includes('href="/animals/triceratops_horridus?version=anatomical"'));
  assert.ok(mainContent(triceratops).includes('href="/docs/models/triceratops_horridus/anatomical"'));
});

test('the media shipped with each study include source credits and license notices', () => {
  const credits = readFileSync(new URL('licenses/fossil-media.txt', build), 'utf8');
  for (const [slug, specimen, accession, source] of [
    ['triceratops', 'hatcher', 'USNM PAL 500000', 'triceratops_horridus'],
    ['stegosaurus', 'spike', 'USNM V6531', 'stegosaurus_stenops'],
  ]) {
    const route = '/animals/' + slug;
    const record = mainContent(route + '/fossils');
    const profile = mainContent(route);
    const model = '/models/fossils/' + specimen + '.glb';
    assert.equal(readFileSync(new URL(model.slice(1), build)).toString('ascii', 0, 4), 'glTF');
    for (const file of [
      model,
      '/img/fossils/' + specimen + '.webp',
      '/img/fossils/' + slug + '.webp',
      'walkers/' + source + '/model.glb',
    ]) {
      assert.ok(credits.includes(file), file);
    }
    assert.ok(record.includes(accession) && credits.includes(accession));
    assert.ok(record.includes('https://creativecommons.org/publicdomain/zero/1.0/'));
    assert.ok(profile.includes('mesozoic-skins/tree/0.2.0/' + source + '/sculpt'));
    for (const html of [profile, record]) {
      assert.ok(html.includes('href="/licenses/fossil-media.txt"'));
      assert.ok(!html.includes('.glb"'), 'Only fetch the scan after opting in');
    }
  }
  assert.ok(mainContent('/animals/triceratops/fossils').includes('TheUltimateGrass'));
  assert.ok(mainContent('/animals/stegosaurus').includes('https://creativecommons.org/licenses/by/4.0/'));
  assert.ok(credits.includes('https://doi.org/10.1371/journal.pone.0138352.s001'));
  assert.ok(credits.includes('Copyright (c) 2025 Michael Kudlaty'));
});
