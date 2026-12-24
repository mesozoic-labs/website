// The pages under /play, as search engines, shared links and the other pages of the site see them.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const build = new URL('../../build/', import.meta.url);
const {readExhibits} = createRequire(import.meta.url)('../../plugins/play-pages.cjs');
const exhibits = readExhibits(fileURLToPath(new URL('../../static/exhibits', import.meta.url)));
const html = path => readFileSync(new URL(path + '.html', build), 'utf8');
/** A text the way React writes it into a page. */
const written = text => text.replace(/[&<>"']/g, sign => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;'})[sign]);

test('every animal and robot has a page of its own, and the other pages link to it', () => {
  for (const {id, question, page} of exhibits) {
    const own = html('play/' + id);
    assert.ok(own.includes(`>${written(question)}</h1>`), `${id} has to ask its question`);
    assert.equal(own.match(/rel="canonical"/g).length, 1);
    assert.ok(own.includes(`rel="canonical" href="https://mesozoiclabs.com/play/${id}"`));
    assert.ok(own.includes(`property="og:image" content="https://mesozoiclabs.com/exhibits/${id}/share.jpg"`));
    assert.ok(existsSync(new URL(`exhibits/${id}/share.jpg`, build)));
    if (page) assert.ok(html(page.slice(1)).includes(`href="/play/${id}"`), `${page} has to link to its question`);
    for (const [, license] of own.matchAll(/href="\/(licenses\/[^"]+)"/g)) assert.ok(existsSync(new URL(license, build)), `${license} is missing`);
  }
});

test('/play opens with the first question, and the home page asks it', () => {
  const [{id, question}] = exhibits;
  assert.ok(html('play').includes(`rel="canonical" href="https://mesozoiclabs.com/play/${id}"`));
  assert.ok(html('index').includes(`href="/play/${id}">${written(question)}</a>`));
});
