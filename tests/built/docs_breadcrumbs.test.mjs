import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import menu from '../../src/data/navigation.json' with {type: 'json'};

const build = new URL('../../build/', import.meta.url);

test('Docs breadcrumbs connect the visible links to the canonical page, including standalone docs', () => {
  const files = readdirSync(build, {recursive: true}).filter(file => /^docs(?:\/.*)?\.html$/.test(file));
  assert.ok(files.includes('docs.html') && files.includes('docs/privacy.html'));
  for (const file of files) {
    const html = readFileSync(new URL(file, build), 'utf8');
    const nav = html.match(/<nav\b[^>]*aria-label="Breadcrumbs"[^>]*>.*?<\/nav>/s)?.[0];
    assert.ok(nav, file);
    assert.match(nav, /aria-current="page"/, file);
    const links = [...nav.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(match => new URL(match[1], menu.website).href);
    const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
    const trails = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)]
      .map(match => JSON.parse(match[1]))
      .filter(data => data['@type'] === 'BreadcrumbList');
    assert.equal(trails.length, 1, file);
    const items = trails[0].itemListElement;
    assert.deepEqual(
      items.map(item => item.item),
      [...links, canonical],
      file,
    );
    assert.deepEqual(
      items.slice(0, 2).map(item => item.item),
      [menu.website + '/', menu.website + '/docs'],
      file,
    );
    assert.equal(new Set(items.map(item => item.item)).size, items.length, file);
    items.forEach((item, index) => {
      assert.equal(item.position, index + 1, file);
      assert.ok(item.name.trim(), file);
    });
    if (file === 'docs/models/tyrannosaurus_rex/anatomical.html') {
      assert.equal(items.at(-1).name, 'Tyrannosaurus rex (Anatomical)');
      assert.match(nav, /Models.*Tyrannosaurus rex.*Anatomical/s);
    }
  }
});
