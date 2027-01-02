// Links to Playground navigate to a different Worker on the same domain.
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import scenes from '../../src/data/scenes.json' with {type: 'json'};
import {load} from '../load-typescript.mjs';

const {PLAYGROUND} = load('data/links.ts', {'./scenes.json': {default: scenes}});
const built = file => readFileSync(new URL('../../build/' + file, import.meta.url), 'utf8');

test('the menu opens the Playground and the size comparison opens the Triceratops scene', () => {
  const page = built('index.html');
  assert.match(page, new RegExp(`<a\\b[^>]*href="${PLAYGROUND}"[^>]*>Playground</a>`));
  assert.match(page, new RegExp(`<a\\b[^>]*href="${PLAYGROUND}triceratops/"[^>]*>View in 3D</a>`));
});

test('the menu and footer open the current animal when it has a scene', () => {
  const routes = [
    ['animals', ''],
    ['animals/fossil-record', ''],
    ['animals/triceratops_horridus', 'triceratops/'],
  ];
  for (const suffix of ['', '/fossils', '/simulations']) {
    for (const {profile, slug} of scenes.animals) {
      if (profile) routes.push(['animals/' + profile + suffix, slug + '/']);
    }
  }
  for (const [path, scene] of routes) {
    const links = [...built(path + '.html').matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>Playground<\/a>/g)];
    assert.deepEqual(
      links.map(link => link[1]),
      [PLAYGROUND + scene, PLAYGROUND + scene],
      path,
    );
  }
});

test('species without a scene offer the playable collection from all three pages', () => {
  for (const slug of [
    'allosaurus_fragilis',
    'brachiosaurus_altithorax',
    'compsognathus_longipes',
    'dibothrosuchus_elaphros',
  ]) {
    for (const suffix of ['', '/fossils', '/simulations']) {
      const path = 'animals/' + slug + suffix;
      const links = [...built(path + '.html').matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>Playground<\/a>/g)];
      assert.deepEqual(
        links.map(link => link[1].replace('&amp;', '&')),
        Array(2).fill('/animals?scenes=1&from=' + slug),
        path,
      );
    }
  }
});

function redirectLookup(...files) {
  const rules = files.flatMap(file =>
    file
      .split('\n')
      .filter(line => line && !line.startsWith('#'))
      .map(line => line.split(/\s+/)),
  );
  return address =>
    rules.find(([from]) => (from.endsWith('*') ? address.startsWith(from.slice(0, -1)) : address === from))?.slice(1);
}

test('the website and Playground preserve old addresses without redirecting current scenes', () => {
  const redirects = readFileSync(new URL('../../apps/playground/public/_redirects', import.meta.url), 'utf8');
  const leads = redirectLookup(built('_redirects'), redirects);
  for (const address of ['/play/tyrannosaurus_rex', '/play/tyrannosaurus_rex/'])
    assert.deepEqual(leads(address), ['/play/tyrannosaurus-rex/', '301'], address);
  assert.deepEqual(leads('/play'), ['/play/', '301']);
  for (const address of ['/animals', '/play/', ...scenes.animals.map(({slug}) => `/play/${slug}/`)])
    assert.equal(leads(address), undefined, address);
});

test('published fossil addresses redirect directly to their canonical, indexed animal pages', () => {
  // Keep these published slugs independent of the current collection so a removed species cannot silently lose its URL.
  const moved = new Map([['/docs/fossil-record', '/animals/fossil-record']]);
  for (const species of [
    'allosaurus_fragilis',
    'brachiosaurus_altithorax',
    'compsognathus_longipes',
    'dibothrosuchus_elaphros',
    'keuppia_levante',
    'nanaimoteuthis_haggarti',
    'quetzalcoatlus_northropi',
    'stegosaurus_stenops',
    'triceratops_horridus',
    'tyrannosaurus_rex',
    'velociraptor_mongoliensis',
  ]) {
    const slug = {stegosaurus_stenops: 'stegosaurus', triceratops_horridus: 'triceratops'}[species] ?? species;
    moved.set('/docs/fossil-record/' + species, `/animals/${slug}/fossils`);
  }
  const leads = redirectLookup(built('_redirects'));
  const sitemap = built('sitemap.xml');
  assert.ok(!sitemap.includes('/docs/fossil-record'));
  for (const [from, to] of moved) {
    for (const address of [from, from + '/']) assert.deepEqual(leads(address), [to, '301'], address);
    assert.equal(leads(to), undefined, to);
    const canonical = 'https://mesozoiclabs.com' + to;
    assert.ok(sitemap.includes(`<loc>${canonical}</loc>`), to);
    assert.ok(built(to.slice(1) + '.html').includes(`rel="canonical" href="${canonical}"`), to);
  }
});

test('the catalog and earlier Keuppia media URLs lead to the published files', () => {
  const leads = redirectLookup(built('_redirects'));
  for (const suffix of ['', '/fossils', '/simulations']) {
    const target = '/animals/stegosaurus' + suffix;
    assert.deepEqual(leads('/animals/stegosaurus_stenops' + suffix), [target, '301']);
    assert.ok(built(target.slice(1) + '.html').includes('Stegosaurus'));
  }
  assert.ok(!built('sitemap.xml').includes('/animals/stegosaurus_stenops'));
  for (const path of [
    'img/animals/keuppia_levante-robot.webp',
    ...['.mp4', '-dark.mp4', '.webp'].map(suffix => 'videos/turntables/keuppia_levante-robot' + suffix),
  ]) {
    const target = path.replace('-robot', '-anatomical');
    assert.deepEqual(leads('/' + path), ['/' + target, '301']);
    assert.ok(existsSync(new URL('../../build/' + target, import.meta.url)));
  }
});
