import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {crc32} from 'node:zlib';
import sharp from 'sharp';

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
  checkPage('animals.html', 'Animals', 'Animals');
  checkPage('animals/fossil-record.html', 'Fossil record', 'Fossil record');
  checkPage('animals/triceratops.html', 'Triceratops', 'Triceratops');
  checkPage('animals/triceratops/simulations.html', 'Triceratops simulations', 'Triceratops');
  checkPage('animals/stegosaurus/simulations.html', 'Stegosaurus simulations', 'Stegosaurus');
  checkPage('animals/keuppia_levante.html', 'Keuppia levante', 'Keuppia');
});

test('species records identify the fossil record in the tab and keep the animal name as the heading', () => {
  const index = readFileSync(new URL('animals/fossil-record.html', build), 'utf8');
  const records = [...index.matchAll(/href="\/animals\/([a-z_]+)\/fossils"/g)];
  assert.ok(records.length);
  const featured = {
    triceratops: ['Triceratops fossils, skeleton and skin', 'Triceratops'],
    stegosaurus: ['Stegosaurus fossils, plates and tail spikes', 'Stegosaurus'],
  };
  for (const [, slug] of records) {
    const name = slug[0].toUpperCase() + slug.slice(1).replaceAll('_', ' ');
    const [title, heading] = featured[slug] ?? [`${name} fossils`, name];
    checkPage(`animals/${slug}/fossils.html`, title, heading);
  }
});

test('every sitemap page advertises its own social card on both platforms', async () => {
  const sitemap = readFileSync(new URL('sitemap.xml', build), 'utf8');
  const cards = new Set();
  for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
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
