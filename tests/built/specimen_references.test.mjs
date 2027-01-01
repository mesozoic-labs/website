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
    ['quetzalcoatlus_northropi', 'Quetzalcoatlus gliding', 'Anatomical model'],
    ['stegosaurus', 'Stegosaurus walking', 'Anatomical model'],
    ['triceratops', 'Triceratops walking', 'Anatomical model'],
  ]) {
    const profile = mainContent('/animals/' + slug).replaceAll('<!-- -->', '');
    assert.ok(profile.includes('Animated reconstruction of ' + scene), slug);
    const overview = profile.split('role="tabpanel"')[1];
    assert.ok(overview.includes(study), slug);
  }
});

test('every collection card opens its species fossil record', () => {
  const cards = [...mainContent('/animals').matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)];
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
    const referenceRoute = '/docs/fossil-record/' + species.toLowerCase().replaceAll(' ', '_');
    assert.ok(profile.includes(`href="${referenceRoute}"`), `Missing ${referenceRoute} link on ${route}`);
    const record = mainContent(referenceRoute);
    assert.ok(record.includes(`<h1>${species}</h1>`), `Incorrect species heading on ${referenceRoute}`);
    assert.match(
      record,
      /<h2\b[^>]*id="reconstructing-the-model"/,
      `Missing reconstruction notes on ${referenceRoute}`,
    );
    const references = record.match(/<h2\b[^>]*id="references"[^>]*>[\s\S]*?<\/h2>([\s\S]*?)<\/ul>/)?.[1];
    assert.match(references ?? '', /href="https?:\/\//, `Missing published source links on ${referenceRoute}`);
  }

  const triceratops = speciesRoutes.get('Triceratops horridus');
  assert.equal(triceratops, '/animals/triceratops');
  const robotRoute = '/animals/triceratops_horridus';
  assert.ok(mainContent(triceratops).includes(`href="${robotRoute}"`), 'Triceratops must link to its training robot');
  const robot = mainContent(robotRoute);
  assert.ok(robot.includes('href="/docs/fossil-record/triceratops_horridus"'));
  assert.ok(robot.includes('href="/animals/triceratops_horridus?version=anatomical"'));
  assert.ok(mainContent(triceratops).includes('href="/docs/models/triceratops_horridus/anatomical"'));
});
