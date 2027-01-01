import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import menu from '../../src/data/navigation.json' with {type: 'json'};
import catalog from '../../src/data/scenes.json' with {type: 'json'};

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');

test('the shared menu opens distinct pages in the website build', () => {
  assert.equal(catalog.playground, menu.website + '/play/');
  const paths = menu.items.filter(item => !item.playground).map(item => item.path);
  assert.deepEqual(paths, ['/animals', '/robot', '/timeline', '/docs', '/collaborate']);
  for (const path of paths) {
    const page = read('build' + path + '.html');
    assert.ok(page.includes('<h1'), path);
  }
  const home = read('build/index.html');
  for (const id of ['robot', 'join']) assert.ok(home.includes(`id="${id}"`), 'existing bookmark #' + id);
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
