import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {scenes} from '../../src/scenes.ts';

const read = file => readFileSync('dist/' + file, 'utf8');

test('the Stegosaurus page shares the dry river scene and links back to the anatomical study', () => {
  const page = read('play/stegosaurus/index.html');
  assert.match(page, /<meta property="og:description" content="Watch a Stegosaurus walk along a dry riverbed/);
  assert.ok(page.includes('property="og:image" content="https://mesozoiclabs.com/play/stegosaurus/share.jpg"'));
  assert.ok(page.includes('class="profile" href="https://mesozoiclabs.com/animals/stegosaurus"'));
  assert.ok(!page.includes('class="robot" hidden'));
});

test('all scenes link to the dedicated project pages before JavaScript loads', () => {
  for (const dir of ['', ...scenes.map(scene => scene.address + '/')]) {
    const page = read(`play/${dir}index.html`);
    const menu = page.match(/<div class="links">([\s\S]*?)<\/div>/)?.[1] ?? '';
    assert.deepEqual(
      [...menu.matchAll(/<a\b[^>]*>([^<]+)<\/a>/g)].map(([, label]) => label),
      ['Animals', 'Playground', 'The Robot', 'Timeline', 'Docs', 'Join in'],
      dir,
    );
    assert.ok(menu.includes('href="https://mesozoiclabs.com/robot">The Robot</a>'), dir);
    assert.ok(menu.includes('href="https://mesozoiclabs.com/collaborate">Join in</a>'), dir);
    assert.ok(page.includes('href="https://mesozoiclabs.com/robot">See the build plan</a>'), dir);
  }
});

test('every generated page loads its assets from the Playground Worker', () => {
  for (const scene of scenes) {
    const page = read(`play/${scene.address}/index.html`);
    assert.ok(page.includes(`rel="canonical" href="${scene.canonical}"`));
    if (scene.profile) {
      assert.ok(page.includes(`class="profile" href="${scene.profile}"`));
      assert.ok(page.includes(`class="simulations" href="${scene.profile}/simulations"`));
      assert.ok(page.includes('>Animal profile</a>'));
      assert.ok(page.includes('>Simulations</a>'));
    }
    for (const other of scenes) assert.ok(page.includes(`href="/play/${other.address}/"`));
  }
  for (const dir of ['', ...scenes.map(scene => scene.address + '/')]) {
    const page = read(`play/${dir}index.html`);
    const assets = [...page.matchAll(/(?:src|srcset|href)="(\/[^"?]+)(?:\?[^"]*)?"/g)];
    assert.ok(
      assets.some(([, path]) => path.endsWith('.js')),
      dir,
    );
    for (const [, path] of assets) {
      assert.ok(path.startsWith('/play/'), path);
      assert.ok(existsSync('dist' + path), path);
    }
  }
});

test('old bookmarks redirect to existing pages and the new paths stay put', () => {
  const rules = read('_redirects')
    .split('\n')
    .filter(row => row.startsWith('/'))
    .map(row => row.split(' '));
  for (const path of ['/', ...scenes.flatMap(({address}) => ['/' + address, '/' + address + '/'])]) {
    const target = '/play' + (path.endsWith('/') ? path : path + '/');
    assert.deepEqual(
      rules.find(([from]) => from === path),
      [path, 'https://mesozoiclabs.com' + target, '301'],
    );
    assert.ok(existsSync('dist' + target + 'index.html'));
  }
  for (const [source, destination] of rules) {
    assert.notEqual(source, '/*');
    assert.ok(!destination.includes('play.mesozoiclabs.com'));
    if (source.startsWith('/play/')) assert.ok(existsSync('dist' + destination + 'index.html'), destination);
  }
  assert.match(read('404.html'), /Scene not found/);
});

test('the published credits include the model notices', () => {
  const credits = read('play/licenses.txt');
  for (const id of ['stegosaurus_stenops', 'triceratops_robot'])
    assert.ok(credits.includes(readFileSync(`walkers/${id}/NOTICE`, 'utf8')), id);
});
