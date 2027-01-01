// Links to Playground navigate to a different Worker on the same domain.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
  for (const [path, scene] of [
    ['animals', ''],
    ['animals/allosaurus_fragilis', ''],
    ['animals/triceratops', 'triceratops/'],
    ['animals/triceratops_horridus', 'triceratops/'],
    ['animals/tyrannosaurus_rex', 'tyrannosaurus-rex/'],
    ['animals/stegosaurus', 'stegosaurus/'],
    ['animals/keuppia_levante', 'keuppia/'],
    ['animals/quetzalcoatlus_northropi', 'quetzalcoatlus/'],
  ]) {
    const links = [...built(path + '.html').matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>Playground<\/a>/g)];
    assert.deepEqual(
      links.map(link => link[1]),
      [PLAYGROUND + scene, PLAYGROUND + scene],
      path,
    );
  }
});

test('the website and Playground preserve old addresses without redirecting current scenes', () => {
  const redirects = readFileSync(new URL('../../apps/playground/public/_redirects', import.meta.url), 'utf8');
  const rules = [built('_redirects'), redirects].flatMap(file =>
    file
      .split('\n')
      .filter(line => line && !line.startsWith('#'))
      .map(line => line.split(/\s+/)),
  );
  const leads = address =>
    rules.find(([from]) => (from.endsWith('*') ? address.startsWith(from.slice(0, -1)) : address === from))?.slice(1);
  for (const address of ['/play/tyrannosaurus_rex', '/play/tyrannosaurus_rex/'])
    assert.deepEqual(leads(address), ['/play/tyrannosaurus-rex/', '301'], address);
  assert.deepEqual(leads('/play'), ['/play/', '301']);
  for (const address of ['/animals', '/play/', ...scenes.animals.map(({slug}) => `/play/${slug}/`)])
    assert.equal(leads(address), undefined, address);
});
