import assert from 'node:assert/strict';
import {test} from 'node:test';
import vm from 'node:vm';
import {readSource} from './load-typescript.mjs';

const script = readSource('colorMode.js');

function firstPaint(path, stored, dataset = {}) {
  const location = new URL(path, 'https://mesozoiclabs.com');
  const localStorage = {
    getItem: key => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value),
    removeItem: key => stored.delete(key),
  };
  vm.runInNewContext(script, {
    document: {documentElement: {dataset}},
    history: {replaceState: (_, __, url) => (location.href = url.href)},
    location,
    localStorage,
    matchMedia: () => ({matches: false}),
    URL,
  });
  return {dataset, location};
}

test('a direct Playground visit reads the website theme without a URL handoff', () => {
  const stored = new Map([['theme', 'dark']]);
  const {dataset, location} = firstPaint('/play/keuppia/?still', stored);
  assert.deepEqual(dataset, {themeChoice: 'dark', theme: 'dark'});
  assert.equal(location.href, 'https://mesozoiclabs.com/play/keuppia/?still');
  stored.delete('theme');
  assert.deepEqual(firstPaint('/play/', stored).dataset, {themeChoice: 'system', theme: 'light'});
});

test('a legacy theme fragment still restores the section and updates the shared preference', () => {
  const stored = new Map();
  const {location} = firstPaint('/#ml-theme=dark#robot', stored, {themeChoice: 'system', theme: 'light'});
  assert.equal(location.hash, '#robot');
  assert.equal(stored.get('theme'), 'dark');
  assert.equal(firstPaint('/play/#ml-theme=system', stored).location.hash, '');
  assert.equal(stored.has('theme'), false);
});
