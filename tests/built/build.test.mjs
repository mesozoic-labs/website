// The pages under Build after a build: nothing of the source is lost, and nothing on them leads nowhere.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync, statSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync, inflateRawSync} from 'node:zlib';
import {load} from 'cheerio';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import {unified} from 'unified';
import {visit} from 'unist-util-visit';

const build = fileURLToPath(new URL('../../build/', import.meta.url)), SITE = 'https://mesozoiclabs.com';
const plugins = createRequire(new URL('../../plugins/x.cjs', import.meta.url));
const {factsOf, readGuide} = plugins('./build-guides.cjs'), {readList} = plugins('./guide-manifest.cjs'), {LIMIT, readable} = plugins('./guide-files.cjs');
const list = readList(), guides = list.robots.filter(({repository}) => repository).map(robot => readGuide(robot, list));
const pages = guides.flatMap(guide => guide.pages.map(page => ({guide, page, ...page})));

const cache = new Map();
/** A built page, or null. */
function open(address) {
  const file = [`${address}.html`, `${address}/index.html`].map(file => join(build, file)).find(file => existsSync(file));
  if (!cache.has(address)) cache.set(address, file ? load(readFileSync(file, 'utf8')) : null);
  return cache.get(address);
}
const flat = text => text.replace(/\s+/g, ' ').trim();

test('every page says what it is, how old it is and who may use it', () => {
  const sitemap = readFileSync(join(build, 'sitemap.xml'), 'utf8');
  for (const {guide, page, address, home, title, file, source} of pages) {
    const $ = open(address), {day, commit, license} = factsOf(guide, page), foot = $('main footer').last();
    assert.ok($, `${address} is missing`);
    assert.deepEqual($('h1').map((_, node) => flat($(node).text())).get(), [title]);
    assert.ok($('title').text().includes(title) && $('title').text().includes(guide.name), $('title').text());
    assert.equal($('link[rel=canonical]').attr('href'), SITE + home);
    assert.ok($('meta[name=description]').attr('content'), `${address} needs a description`);
    assert.ok(flat(foot.text()).startsWith(`Version of ${readable(day)}, ${commit}. This page on GitHubMesozoic Labs, ${license.name}`), flat(foot.text()));
    assert.deepEqual(foot.find('a').map((_, {attribs}) => attribs.href).get(), [`https://github.com/${source.repository}/blob/${source.commit}/${file}`, license.address]);
    assert.equal($('main').text().includes('not published. Order nothing from it.'), guide.draft, address);
    assert.equal(/noindex/.test($('meta[name=robots]').attr('content')), guide.draft, address);
    assert.equal(sitemap.includes(`<loc>${SITE}${address}</loc>`), !guide.draft && address === home, address);
  }
});

test('a page has everything that its source has', () => {
  for (const {guide, address, kind, list: rows, file, source} of pages) {
    const $ = open(address), body = $('.theme-doc-markdown'), tree = unified().use(remarkParse).use(remarkGfm).parse(source.read(file).toString());
    if (kind === 'overview') { // The ladder stands in the place of this table and of the pictures above it.
      const start = tree.children.findIndex(node => node.type === 'heading' && open(guide.root)(`[id="${source.manifest.stages.table.split('#')[1]}"]`).text().startsWith(node.children[0].value));
      tree.children.splice(start + 1, tree.children.slice(start).findIndex(({type}) => type === 'table'));
    }
    const has = {headings: 0, tables: 0, pictures: 0, boxes: 0, code: 0, ticks: 0};
    visit(tree, node => {
      if (node.type === 'heading') has.headings++;
      if (node.type === 'table') { has.tables++; if (rows && node.children[0].children[0].children[0]?.value === 'Order') has.ticks += node.children.length - 1; }
      if (node.type === 'image') has.pictures++;
      if (node.type === 'blockquote' && /^\[![A-Z]+\]/.test(node.children[0]?.children?.[0]?.value)) has.boxes++;
      if (node.type === 'code') has.code++;
      if (node.type === 'listItem' && node.checked != null) has.ticks++;
    });
    const count = selector => body.find(selector).filter((_, node) => !$(node).closest('[data-added]').length).length;
    assert.deepEqual({headings: count('h1, h2, h3, h4, h5, h6'), tables: count('table'), pictures: body.find('img').length, boxes: count('.theme-admonition'), code: count('pre'), ticks: count('input')}, has, address);
  }
});

test('the line of credit to copy stands on one page of a robot', () => {
  for (const guide of guides) {
    const {credit, page: file} = guide.own.manifest.license, own = guide.pages.filter(({source}) => source === guide.own);
    assert.deepEqual(own.filter(({address}) => flat(open(address)('body').text()).includes(credit)).map(({file}) => file), [file]);
  }
});

test('every link, place and picture is there', () => {
  for (const address of [list.address, ...pages.map(({address}) => address)]) {
    const $ = open(address), ids = $('[id]').map((_, node) => node.attribs.id).get(), wrong = [];
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], `${address} has these places twice`);
    $('main a[href]').each((_, {attribs: {href}}) => {
      const {origin, protocol, pathname, hash} = new URL(href, SITE + address);
      if (origin !== SITE) { if (!/^(https|mailto):$/.test(protocol)) wrong.push(href); return; }
      const goal = open(decodeURI(pathname));
      if (!goal && !existsSync(join(build, decodeURI(pathname))) || hash.length > 1 && !goal(`[id="${decodeURIComponent(hash.slice(1))}"]`).length) wrong.push(href);
    });
    $('main img').each((_, {attribs: {src, alt, width, height}}) => {
      if (!alt || !width || !height || !src.startsWith('data:') && !existsSync(join(build, src))) wrong.push(src);
    });
    assert.deepEqual(wrong, [], address);
  }
});

test('a link to the page of all robots comes with a picture', () => {
  const picture = open(list.address)('meta[property="og:image"]').attr('content');
  assert.ok(picture?.startsWith(SITE) && existsSync(join(build, picture.slice(SITE.length))), picture);
});

test('other addresses lead to a page, and hide none', () => {
  // Cloudflare goes by these lines before it looks for a page.
  const lines = readFileSync(join(build, '_redirects'), 'utf8').trim().split('\n').map(line => line.split(' '));
  assert.deepEqual(lines.at(-1), ['/build/*', `${list.address}/:splat`, '301'], 'The first line that fits counts, so the one with the star comes last');
  for (const [from, to] of lines.slice(0, -1)) {
    const [path, place] = to.split('#'), goal = open(path);
    assert.ok(goal && (!place || goal(`[id="${place}"]`).length), `${from} leads to ${to}, and that is nowhere`);
    assert.equal(open(from.replace(/\/$/, '')), null, `Nobody sees the page ${from}, because it leads to ${to}`);
  }
});

test('the script that every page of the website loads has the addresses of a guide, and nothing else of it', () => {
  const folder = join(build, 'assets/js'), main = readFileSync(join(folder, readdirSync(folder).find(name => /^main\..*\.js$/.test(name))), 'utf8');
  for (const {page, source} of pages) {
    // One word could also stand in an address, or in another part of the website.
    const words = [page.description, ...page.headings.map(({text}) => text), ...page.needs, ...source.changes.map(({title}) => title)].filter(text => text.length > 15 && /[ :]/.test(text));
    assert.deepEqual(words.filter(text => main.includes(text)), [], page.address);
  }
  // Docusaurus needs the address and the file of each page. Compressed, as a visitor loads it, a guide of 18 pages costs 1.6 kB.
  for (const {root, sources} of guides) {
    const names = [`"${root}`, ...Object.keys(sources).map(name => `${name}/`)].join('|');
    const more = gzipSync(main).length - gzipSync(main.replace(new RegExp(`[^{}[\\]]*(?:${names})[^{}[\\]]*`, 'g'), '')).length;
    assert.ok(more < 5_000, `The guide under ${root} makes this script ${more} bytes larger`);
  }
});

/** The files of a ZIP archive. */
function unzip(archive) {
  const files = {};
  for (let place = 0; archive.readUInt32LE(place) === 0x04034b50;) {
    const [size, length] = [archive.readUInt32LE(place + 18), archive.readUInt16LE(place + 26)], start = place + 30 + length;
    files[archive.toString('utf8', place + 30, start)] = inflateRawSync(archive.subarray(start, place = start + size));
  }
  return files;
}

test('the files to download are those of the workshop folders', () => {
  for (const {guide, page, archives, workshop, source} of pages.filter(({workshop}) => workshop)) {
    const files = Object.assign({}, ...archives.map(({address}) => unzip(readFileSync(join(build, address))))), letter = files['READ-ME-FIRST.txt'].toString();
    for (const folder of workshop) for (const [number, {process, files: names, material}] of Object.entries(JSON.parse(source.read(`${folder}/manifest.json`)).parts)) {
      for (const text of [number, material, ...names]) assert.ok(letter.includes(text), `READ-ME-FIRST.txt does not name ${text}`);
      for (const name of names) assert.deepEqual(files[`${process}/${name.split('.').at(-1)}/${name}`], source.read(`${folder}/${name}`));
    }
    for (const text of [source.manifest.license.credit, source.commit.slice(0, 7), page.name]) assert.ok(letter.includes(text), `READ-ME-FIRST.txt does not say ${text}`);
    for (const file of source.manifest.license.downloads) assert.deepEqual(files[file.split('/').at(-1)], source.read(file));
    assert.equal(letter.startsWith('DRAFT of '), guide.draft);
  }
  // The same source makes the same bytes, or every build would upload the archives again.
  for (const {files, root} of guides) for (const [name, bytes] of files) assert.ok(bytes.equals(readFileSync(join(build, root, 'files', name))), name);
});

test('Cloudflare takes no more and no larger files', () => {
  const files = readdirSync(build, {recursive: true, withFileTypes: true}).filter(file => file.isFile());
  assert.ok(files.length < 20_000, `${files.length} files`);
  for (const file of files) assert.ok(statSync(join(file.parentPath, file.name)).size <= LIMIT, `${file.name} is larger than 25 MiB`);
});
