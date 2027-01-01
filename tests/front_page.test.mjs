import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';
import sharp from 'sharp';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const front = new URL('../static/img/front/', import.meta.url);
const size = async (name, folder = front) => {
  const {width, height} = await sharp(readFileSync(new URL(name, folder))).metadata();
  return [width, height];
};
const PAGE = read('src/pages/index.tsx');
const wide = ['alive-wide', 'half-wide', ...[...PAGE.matchAll(/ picture="(.+?)"/g)].map(([, name]) => name)];

test('every picture of the front page is there in both sizes', async () => {
  assert.equal(wide.length, 6);
  for (const name of wide) {
    const [width, height] = await size(name + '.webp'),
      [large, tall] = await size(name + '-large.webp');
    assert.deepEqual([width, large], [1920, 2880], `${name}: scripts/front-pictures.mjs makes both sizes`);
    assert.ok(Math.abs(tall / large - height / width) < 0.002, `${name} has a different shape in its two sizes`);
  }
});

test('the living animal and the half robot fit onto each other', async () => {
  for (const shape of ['wide', 'tall'])
    assert.deepEqual(await size(`alive-${shape}.webp`), await size(`half-${shape}.webp`), shape);
});

test('every film of the front page is there for all browsers', () => {
  for (const [, name] of PAGE.matchAll(/ film="(.+?)"/g))
    for (const type of ['mp4', 'webm']) assert.ok(existsSync(new URL(`${name}.${type}`, front)), `${name}.${type}`);
});

test('the pictures of shared links have the size that the page announces', async () => {
  const share = new URL('../static/img/share/', import.meta.url),
    names = [...read('src/components/SharePreview/index.tsx').matchAll(/^\s+(\w+):\s*'/gm)].map(
      ([, name]) => name + '.jpg',
    );
  assert.deepEqual(readdirSync(share).sort(), names.sort());
  for (const name of names) assert.deepEqual(await size(name, share), [1200, 630], name);
});
