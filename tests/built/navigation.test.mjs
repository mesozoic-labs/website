import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import menu from '../../src/data/navigation.json' with {type: 'json'};
import catalog from '../../src/data/scenes.json' with {type: 'json'};

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('every shared menu destination exists in the website build', () => {
  assert.equal(catalog.playground, menu.website + '/play/');
  for (const {path} of menu.items) {
    if (!path) continue;
    const {pathname, hash} = new URL(path, menu.website);
    const page = read('build' + (pathname === '/' ? '/index' : pathname) + '.html');
    if (hash) assert.ok(page.includes(`id="${hash.slice(1)}"`), path);
  }
});

test('each 3D scene has a model description and its published profile links back', () => {
  for (const {id, profile, slug} of catalog.animals) {
    const about = JSON.parse(read(`apps/playground/walkers/${id}/about.json`));
    assert.equal(about.kind, 'animal', id);
    if (!profile) continue;
    const page = read(`build/animals/${profile}.html`);
    assert.ok(page.includes(`href="${catalog.playground}${slug}/"`), id);
  }
});
