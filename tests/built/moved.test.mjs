// The playground has a site of its own. The menu, the front page and the old addresses under /play have to lead there.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {load} from '../load-typescript.mjs';

const {PLAYGROUND} = load('data/links.ts');
const built = file => readFileSync(new URL('../../build/' + file, import.meta.url), 'utf8');

test('the menu and the front page lead to the playground', () => {
  const page = built('index.html');
  for (const words of ['Playground', 'Open the playground']) assert.match(page, new RegExp(`<a\\b[^>]*href="${PLAYGROUND}"[^>]*>${words}</a>`), words);
});

test('the old play addresses lead to the playground', () => {
  const rules = built('_redirects').split('\n').filter(line => line && !line.startsWith('#')).map(line => line.split(' '));
  // Cloudflare takes the first rule that fits. A star at the end stands for anything, also for nothing.
  const leads = address => rules.find(([from]) => from.endsWith('*') ? address.startsWith(from.slice(0, -1)) : address === from)?.slice(1);
  // People shared these with and without the slash at the end.
  for (const address of ['/play/tyrannosaurus_rex', '/play/tyrannosaurus_rex/']) assert.deepEqual(leads(address), [PLAYGROUND + 'tyrannosaurus-rex/', '301'], address);
  assert.deepEqual(leads('/play'), [PLAYGROUND, '301']);
  for (const address of ['/play/', '/play/triceratops_robot', '/play/triceratops_robot/']) assert.deepEqual(leads(address), [PLAYGROUND, '302'], address);
  assert.equal(leads('/animals'), undefined);
});
