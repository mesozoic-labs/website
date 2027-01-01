// The playground has a site of its own. The menu, the front page and the old addresses under /play have to lead there.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {load} from '../load-typescript.mjs';

const {PLAYGROUND} = load('data/links.ts');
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
    ['animals/keuppia_levante', 'keuppia/'],
  ]) {
    const links = [...built(path + '.html').matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>Playground<\/a>/g)];
    assert.deepEqual(
      links.map(link => link[1]),
      [PLAYGROUND + scene, PLAYGROUND + scene],
      path,
    );
  }
});

test('the old play addresses lead to the playground', () => {
  const rules = built('_redirects')
    .split('\n')
    .filter(line => line && !line.startsWith('#'))
    .map(line => line.split(' '));
  // Cloudflare takes the first rule that fits. A star at the end stands for anything, also for nothing.
  const leads = address =>
    rules.find(([from]) => (from.endsWith('*') ? address.startsWith(from.slice(0, -1)) : address === from))?.slice(1);
  // People shared these with and without the slash at the end.
  for (const address of ['/play/tyrannosaurus_rex', '/play/tyrannosaurus_rex/'])
    assert.deepEqual(leads(address), [PLAYGROUND + 'tyrannosaurus-rex/', '301'], address);
  assert.deepEqual(leads('/play'), [PLAYGROUND, '301']);
  for (const address of ['/play/', '/play/triceratops_robot', '/play/triceratops_robot/'])
    assert.deepEqual(leads(address), [PLAYGROUND, '302'], address);
  assert.equal(leads('/animals'), undefined);
});
