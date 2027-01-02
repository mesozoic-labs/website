import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {crc32} from 'node:zlib';
import sharp from 'sharp';
import catalog from '../../src/data/scenes.json' with {type: 'json'};

const build = new URL('../../build/', import.meta.url);

test('pages link to the root favicon and an opaque Apple touch icon', async () => {
  const version = crc32(readFileSync(new URL('favicon.ico', build))).toString(16);
  const {format, width, height, hasAlpha} = await sharp(
    readFileSync(new URL('apple-touch-icon.png', build)),
  ).metadata();
  assert.deepEqual([format, width, height, hasAlpha], ['png', 180, 180, false]);
  for (const path of ['index.html', 'animals/triceratops.html', 'docs.html', 'blog/welcome.html', '404.html']) {
    const links = readFileSync(new URL(path, build), 'utf8').match(/<link\b[^>]*>/g);
    const icons = rel => links.filter(tag => tag.includes(`rel="${rel}"`)).map(tag => tag.match(/href="([^"]+)"/)?.[1]);
    assert.deepEqual(icons('icon'), [`/favicon.ico?v=${version}`], path);
    assert.deepEqual(icons('apple-touch-icon'), ['/apple-touch-icon.png'], path);
  }
});

function checkPage(path, title, heading) {
  const html = readFileSync(new URL(path, build), 'utf8');
  // The inline logos have their own SVG titles outside the head.
  const [head] = html.split('</head>', 1);
  const expected = [`${title} | Mesozoic Labs`];
  assert.deepEqual(
    [...head.matchAll(/<title\b[^>]*>([^<]*)<\/title>/g)].map(match => match[1]),
    expected,
    path,
  );
  assert.deepEqual(
    [...head.matchAll(/property="og:title" content="([^"]*)"/g)].map(match => match[1]),
    expected,
    path,
  );
  assert.equal(html.match(/<h1\b[^>]*>([^<]*)<\/h1>/)?.[1], heading, path);
}

test('browser tabs distinguish pages that share a heading or animal name', () => {
  checkPage('index.html', 'Open-Source Triceratops Robot', 'We’re building a Triceratops');
  checkPage('robot.html', 'The Robot · Design and build plan', 'The Triceratops robot');
  checkPage('collaborate.html', 'Join in', 'Join in');
  checkPage('docs.html', 'Documentation', 'Welcome to Mesozoic Labs');
  checkPage('blog/welcome.html', 'Introducing the Lab', 'Welcome to Mesozoic Labs');
  checkPage('animals.html', 'Mesozoic animals, 3D models and simulations', 'Animals');
  checkPage('animals/fossil-record.html', 'Fossil records and animal reconstructions', 'Fossil record');
});

test('browser and social titles distinguish the three pages for every species', () => {
  const index = readFileSync(new URL('animals/fossil-record.html', build), 'utf8');
  const records = [...index.matchAll(/href="\/animals\/([a-z_]+)\/fossils"/g)];
  assert.equal(records.length, 11);
  const featured = {
    triceratops: 'Triceratops fossils, skeleton and skin',
    stegosaurus: 'Stegosaurus fossils, plates and tail spikes',
  };
  for (const [, slug] of records) {
    const species = catalog.animals.find(scene => scene.profile === slug)?.id ?? slug;
    const scientificName = species[0].toUpperCase() + species.slice(1).replaceAll('_', ' ');
    const [name] = scientificName.split(' ');
    const profile = readFileSync(new URL(`animals/${slug}.html`, build), 'utf8');
    const subject = profile.includes('data-model=') ? '3D reconstruction' : 'anatomy and movement';
    checkPage(`animals/${slug}.html`, scientificName + ' ' + subject, name);
    checkPage(`animals/${slug}/fossils.html`, featured[slug] ?? `${scientificName} fossils`, name);
    checkPage(`animals/${slug}/simulations.html`, `${name} simulations`, name);
  }
});

function sitemapUrls() {
  const sitemap = readFileSync(new URL('sitemap.xml', build), 'utf8');
  return [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
}

test('robots.txt points to one sitemap with every site page and canonical Playground scene exactly once', () => {
  const robots = readFileSync(new URL('robots.txt', build), 'utf8');
  assert.match(robots, /^Sitemap: https:\/\/mesozoiclabs\.com\/sitemap\.xml$/m);
  const pages = readdirSync(build, {recursive: true})
    .filter(file => file.endsWith('.html') && file !== '404.html')
    .map(file => new URL(file === 'index.html' ? '/' : file.slice(0, -5), 'https://mesozoiclabs.com/').href);
  const scenes = catalog.animals.map(({slug}, index) =>
    index === 0 ? catalog.playground : catalog.playground + slug + '/',
  );
  assert.deepEqual(sitemapUrls().sort(), [...pages, ...scenes].sort());
});

test('every website sitemap page advertises its own social card on both platforms', async () => {
  const cards = new Set();
  for (const url of sitemapUrls()) {
    // The Playground Worker builds and tests its own share images.
    if (url.startsWith(catalog.playground)) continue;
    const route = new URL(url).pathname.slice(1) || 'index';
    const html = readFileSync(new URL(route + '.html', build), 'utf8');
    const [card] = html.matchAll(/property="og:image" content="([^"]+)"/g);
    assert.ok(card, route);
    assert.equal(card[1], html.match(/name="twitter:image" content="([^"]+)"/)?.[1], route);
    const path = new URL(card[1]).pathname;
    assert.ok(!cards.has(path), path);
    cards.add(path);
    const {width, height} = await sharp(readFileSync(new URL(path.slice(1), build))).metadata();
    assert.deepEqual([width, height], [1200, 630], route);
  }
  assert.ok(cards.size > 0);
});

function metadata(url) {
  const route = new URL(url).pathname.slice(1) || 'index';
  const html = readFileSync(new URL(route + '.html', build), 'utf8');
  const [head] = html.split('</head>', 1);
  return {
    head,
    data: [...head.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)].map(match =>
      JSON.parse(match[1]),
    ),
  };
}

test('every indexed website page has a unique description and a single canonical URL', () => {
  const descriptions = new Set();
  for (const url of sitemapUrls()) {
    if (url.startsWith(catalog.playground)) continue;
    const {head} = metadata(url);
    const values = pattern => [...head.matchAll(pattern)].map(match => match[1]);
    assert.deepEqual(values(/rel="canonical" href="([^"]+)"/g), [url], url);
    assert.deepEqual(values(/property="og:url" content="([^"]+)"/g), [url], url);
    assert.doesNotMatch(head, /name="robots" content="[^"]*noindex/i, url);
    const desc = values(/name="description" content="([^"]+)"/g);
    assert.equal(desc.length, 1, url);
    assert.deepEqual(values(/property="og:description" content="([^"]+)"/g), desc, url);
    assert.ok(!descriptions.has(desc[0]), 'Duplicate description on ' + url);
    descriptions.add(desc[0]);
  }
});

test('home identifies the project and animal breadcrumbs lead to the exact tab without query parameters', () => {
  const home = new URL('/', catalog.playground).href;
  const site = metadata(home).data.find(item => item['@type'] === 'WebSite');
  assert.equal(site?.url, home);
  assert.equal(site.name, 'Mesozoic Labs');
  assert.equal(site.publisher['@type'], 'Organization');
  for (const url of sitemapUrls()) {
    const path = new URL(url).pathname;
    if (!path.startsWith('/animals/') || path === '/animals/triceratops_horridus') continue;
    const trails = metadata(url).data.filter(item => item['@type'] === 'BreadcrumbList');
    assert.equal(trails.length, 1, path);
    const items = trails[0].itemListElement;
    const expected = ['/animals'];
    if (path.endsWith('/fossils')) expected.push('/animals/fossil-record');
    if (path.endsWith('/simulations')) expected.push(path.slice(0, -'/simulations'.length));
    expected.push(path);
    assert.deepEqual(
      items.map(item => item.item),
      expected.map(href => new URL(href, home).href),
      path,
    );
    items.forEach((item, index) => {
      assert.equal(item.position, index + 1, path);
      assert.ok(item.name.trim(), path);
    });
  }
});
