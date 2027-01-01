import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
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
  checkPage('collaborate.html', 'Join In', 'Collaborate with Mesozoic Labs');
  checkPage('docs.html', 'Documentation', 'Welcome to Mesozoic Labs');
  checkPage('blog/welcome.html', 'Introducing the Lab', 'Welcome to Mesozoic Labs');
  checkPage('animals.html', 'Animals', 'Animals');
  checkPage('animals/triceratops.html', 'Triceratops', 'Triceratops');
  checkPage('animals/keuppia_levante.html', 'Keuppia levante', 'Keuppia');
});

test('species records identify the fossil record in the tab and keep the taxon as the heading', () => {
  const records = readdirSync(new URL('docs/fossil-record/', build)).filter(file => file.endsWith('.html'));
  assert.ok(records.length);
  for (const file of records) {
    const name = file[0].toUpperCase() + file.slice(1, -5).replaceAll('_', ' ');
    checkPage(`docs/fossil-record/${file}`, `Fossil Record · ${name}`, name);
  }
});
