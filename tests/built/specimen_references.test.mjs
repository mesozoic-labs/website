// Follow the same collection → specimen → fossil record links a visitor sees.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import catalog from '../../src/data/scenes.json' with {type: 'json'};
import cards from '../../src/data/fossil-cards.json' with {type: 'json'};

const build = new URL('../../build/', import.meta.url);

function page(route) {
  return readFileSync(new URL(route.slice(1) + '.html', build), 'utf8');
}

function mainContent(route, html = page(route)) {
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

test('each profile shows one reviewed skin when available or its MuJoCo turntable', () => {
  const skins = new Map();
  for (const {profile} of catalog.animals) {
    const card = cards['/animals/' + profile];
    if (card) skins.set(profile, card.image);
  }
  assert.equal(new Set(skins.values()).size, skins.size, 'Each profile needs a unique skin image');
  for (const [, slug] of mainContent('/animals').matchAll(/<article\b[^>]*>[\s\S]*?href="\/animals\/([a-z_]+)"/g)) {
    const path = '/animals/' + slug;
    const html = mainContent(path);
    const skin = skins.get(slug);
    const posters = [...html.matchAll(/data-model="(\w+)"/g)].map(match => match[1]);
    assert.deepEqual(posters, skin ? [skin] : [], slug);
    assert.equal(html.includes('/videos/turntables/'), !skin, slug);
    assert.doesNotMatch(html, /\.glb["?]/, slug);
    if (skin) {
      assert.ok(html.includes('Life reconstruction'), slug);
      assert.ok(html.includes('src="/img/fossils/' + skin + '.webp"'), slug);
      assert.ok(html.includes('Open Playground'), slug);
      assert.doesNotMatch(mainContent(path + '/simulations'), /data-model=/, slug);
      skins.delete(slug);
    }
  }
  assert.equal(skins.size, 0);
});

test('profiles distinguish a Playground scene from the reconstruction or model on the page', () => {
  for (const [slug, scene, study] of [
    ['keuppia_levante', 'Keuppia swimming', 'Robot simulation'],
    ['nanaimoteuthis_haggarti', 'Nanaimoteuthis swimming', 'Anatomical model'],
    ['quetzalcoatlus_northropi', 'Quetzalcoatlus gliding', 'Anatomical model'],
    ['stegosaurus', 'Stegosaurus walking', 'Life reconstruction'],
    ['triceratops', 'Triceratops walking', 'Life reconstruction'],
  ]) {
    const profile = mainContent('/animals/' + slug).replaceAll('<!-- -->', '');
    assert.ok(profile.includes('Animated reconstruction of ' + scene), slug);
    assert.ok(profile.includes(study), slug);
  }
});

test('every animal links its three indexed pages and identifies the current page', () => {
  const sitemap = readFileSync(new URL('sitemap.xml', build), 'utf8');
  const profiles = [...mainContent('/animals').matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)];
  assert.equal(profiles.length, 11);
  const simulations = [];
  for (const [, card] of profiles) {
    const route = card.match(/href="(\/animals\/[a-z_]+)"/)[1];
    const name = card.match(/<h2>([^<]+)<\/h2>/)[1];
    simulations.push(route + '/simulations');
    const destinations = [
      [route, 'Animal profile'],
      [route + '/fossils', 'Fossil record'],
      [route + '/simulations', 'Simulations'],
    ];
    for (const [path] of destinations) {
      const html = page(path);
      const canonical = new URL(path, catalog.playground).href;
      assert.ok(sitemap.includes(`<loc>${canonical}</loc>`), path);
      assert.ok(html.includes(`rel="canonical" href="${canonical}"`), path);
      const content = mainContent(path, html);
      assert.doesNotMatch(content, /role="(?:tab|tablist|tabpanel)"/, path);
      const nav = content.match(new RegExp(`<nav[^>]*aria-label="${name} pages"[^>]*>([\\s\\S]*?)</nav>`))?.[1];
      assert.ok(nav, path);
      const links = [...nav.matchAll(/<a\b([^>]*)>([^<]+)<\/a>/g)];
      assert.deepEqual(
        links.map(([, attrs, text]) => [
          attrs.match(/href="([^"]+)"/)?.[1],
          text,
          attrs.match(/aria-current="([^"]+)"/)?.[1],
        ]),
        destinations.map(([to, text]) => [to, text, to === path ? 'page' : undefined]),
        path,
      );
    }
  }
  assert.deepEqual(
    [...sitemap.matchAll(/<loc>https:\/\/mesozoiclabs\.com(\/animals\/[a-z_]+\/simulations)<\/loc>/g)]
      .map(match => match[1])
      .sort(),
    simulations.sort(),
    'Each species has one indexed simulations page, including the two Triceratops models',
  );
});

test('the two life reconstructions keep the anatomical turntable on the simulations page', () => {
  for (const [slug, model] of [
    ['triceratops', 'triceratops-anatomical'],
    ['stegosaurus', 'stegosaurus_stenops-anatomical'],
  ]) {
    const route = '/animals/' + slug;
    const profile = mainContent(route);
    assert.ok(profile.includes(`src="/img/fossils/${slug}.webp"`), route);
    assert.doesNotMatch(profile, /\/videos\/turntables\//, route);
    const simulations = mainContent(route + '/simulations');
    assert.match(simulations, /Anatomical model/, route);
    assert.ok(simulations.includes(`src="/videos/turntables/${model}.webp"`), route);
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
    assert.ok(record.includes(`aria-label="${species} fossil record"`), referenceRoute);
    assert.ok(record.includes(`<i>${species}</i>`), referenceRoute);
    const target = route === '/animals/stegosaurus' ? 'walk' : 'measurements';
    assert.ok(profile.includes('href="' + route + '/simulations#' + target + '">Explore results'), route);
    assert.match(
      mainContent(route + '/simulations'),
      new RegExp('<h2 id="' + target + '"[^>]*>Trial measurements'),
      route,
    );
    const anchor =
      {
        '/animals/keuppia_levante': 'replay',
        '/animals/nanaimoteuthis_haggarti': 'replay',
        '/animals/quetzalcoatlus_northropi': 'glide',
      }[route] ?? 'simulation';
    assert.ok(record.includes(`href="${route}/simulations#${anchor}"`), referenceRoute);
    assert.ok(mainContent(route + '/simulations').includes(`id="${anchor}"`), route);
    if (!['/animals/triceratops', '/animals/stegosaurus'].includes(route)) {
      const slug = route.split('/').at(-1);
      const model = slug === 'keuppia_levante' ? 'robot' : 'anatomical';
      const image = `/img/animals/${slug}-${model}.webp`;
      assert.ok(record.includes(`src="${image}"`), referenceRoute);
      assert.ok(record.includes('href="/licenses/animal-media.txt"'), referenceRoute);
      assert.ok(readFileSync(new URL(image.slice(1), build)).length > 0, image);
    }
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
  const simulations = mainContent(triceratops + '/simulations');
  assert.ok(simulations.includes(`href="${robotRoute}"`), 'Triceratops must link to its training robot');
  const robot = mainContent(robotRoute);
  assert.ok(robot.includes('href="/animals/triceratops/fossils"'));
  assert.ok(robot.includes('href="/animals/triceratops_horridus?version=anatomical"'));
  assert.ok(simulations.includes('href="/docs/models/triceratops_horridus/anatomical#training-the-adult"'));
  assert.ok(simulations.includes('href="/docs/models/triceratops_horridus/robot#training"'));
  for (const species of ['triceratops_horridus', 'stegosaurus_stenops']) {
    const slug = species.split('_')[0];
    const base = '/animals/' + slug;
    const result = mainContent(base + '/simulations');
    assert.ok(result.includes(`href="/docs/models/${species}/anatomical#run-the-simulation"`));
    assert.ok(result.includes('href="/robot"'));
    assert.ok(
      result.includes(
        `href="https://github.com/mesozoic-labs/mesozoic-labs/tree/main/environments/${species}/anatomical${slug === 'triceratops' ? '/reference' : ''}"`,
      ),
    );
  }
});

test('sculpt guides follow main while the rendered flight study cites its original skin', () => {
  const skins = 'https://github.com/mesozoic-labs/mesozoic-skins/tree/';
  const species = 'quetzalcoatlus_northropi';
  const model = '/docs/models/' + species + '/anatomical';
  for (const route of ['/animals/' + species, '/animals/' + species + '/fossils', model]) {
    assert.ok(mainContent(route).includes(`href="${skins}main/${species}/sculpt"`), route);
  }
  assert.ok(mainContent('/animals/stegosaurus/fossils').includes(`href="${skins}main/stegosaurus_stenops/sculpt"`));
  const revision = 'a0e9a5cd9db83ef5c7ac73481c3bf098044c4ab8';
  const original = `${skins}${revision}/${species}/sculpt`;
  assert.ok(mainContent(model).includes(`href="${original}"`));
  for (const path of ['img/animals/SOURCES.md', 'licenses/animal-media.txt']) {
    assert.ok(readFileSync(new URL(path, build), 'utf8').includes(original), path);
  }
});

test('each profile reconstruction credits the exact Playground skin revision and its research', () => {
  const credits = readFileSync(new URL('licenses/fossil-media.txt', build), 'utf8');
  const skins = 'https://github.com/mesozoic-labs/mesozoic-skins';
  for (const {id, profile} of catalog.animals) {
    const card = cards['/animals/' + profile];
    if (!card) continue;
    const html = mainContent('/animals/' + profile);
    const walker = 'apps/playground/walkers/' + id;
    const {skinCommit} = JSON.parse(readFileSync(new URL(`../../${walker}/about.json`, import.meta.url), 'utf8'));
    const sculpt = `${skins}/tree/${skinCommit}/${id}/sculpt`;
    const poster = '/img/fossils/' + card.image + '.webp';
    for (const path of [poster, walker + '/model.glb', sculpt]) assert.ok(credits.includes(path), path);
    for (const href of [sculpt, `${skins}/blob/${skinCommit}/LICENSE`, '/licenses/fossil-media.txt']) {
      assert.ok(html.includes(`href="${href}"`), id + ' → ' + href);
    }
    assert.ok(html.includes(poster), id);
    assert.ok(!html.includes('.glb"'), 'Only fetch the skin after opting in');
  }
  assert.ok(mainContent('/animals/triceratops').includes('https://creativecommons.org/publicdomain/zero/1.0/'));
  for (const profile of ['stegosaurus', 'tyrannosaurus_rex', 'keuppia_levante']) {
    assert.ok(mainContent('/animals/' + profile).includes('https://creativecommons.org/licenses/by/4.0/'), profile);
  }
  assert.ok(credits.includes('https://doi.org/10.1371/journal.pone.0138352.s001'));
  assert.ok(credits.includes('Copyright (c) 2025 Michael Kudlaty'));
});

test('museum scans and the skin photograph retain their own credits', () => {
  const credits = readFileSync(new URL('licenses/fossil-media.txt', build), 'utf8');
  for (const [slug, specimen, accession] of [
    ['triceratops', 'hatcher', 'USNM PAL 500000'],
    ['stegosaurus', 'spike', 'USNM V6531'],
  ]) {
    const record = mainContent('/animals/' + slug + '/fossils');
    const model = '/models/fossils/' + specimen + '.glb';
    assert.equal(readFileSync(new URL(model.slice(1), build)).toString('ascii', 0, 4), 'glTF');
    assert.ok(credits.includes(model));
    assert.ok(credits.includes('/img/fossils/' + specimen + '.webp'));
    assert.ok(record.includes(accession) && credits.includes(accession));
    assert.ok(record.includes('https://creativecommons.org/publicdomain/zero/1.0/'));
    assert.ok(record.includes('href="/licenses/fossil-media.txt"'));
    assert.ok(!record.includes('.glb"'), 'Only fetch the scan after opting in');
  }
  assert.ok(mainContent('/animals/triceratops/fossils').includes('TheUltimateGrass'));
});
