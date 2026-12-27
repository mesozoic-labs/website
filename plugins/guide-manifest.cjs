// Reads docs/site.yaml, in which the repository of a robot says what the website shows of it, and puts the guide
// together: pages, stages and files. scripts/take-guide.mjs reads it in the repository, build-guides.cjs in the copy.
const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

const SITE = path.resolve(__dirname, '..');
/** Tests and trials bring a list and copies of their own. */
const ELSEWHERE = process.env.GUIDES_FROM && path.resolve(process.env.GUIDES_FROM);
const GUIDES = ELSEWHERE || path.join(SITE, 'guides');

const MANIFEST = 'docs/site.yaml', SCHEMA = 'mesozoic.guide/v1', NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** So many characters of a description does a search engine show. */
const DESCRIPTION = 155;
/** The pages about a whole robot, and what else can't be the address of a chapter. */
const KINDS = ['overview', 'safety', 'stages', 'changes'], TAKEN = [...KINDS, 'license', 'files', 'parts'];

/** The form of the manifest. "?" marks a key that may be missing, "*" stands for any name. */
const CHAPTER = entry => entry && 'coming' in entry
  ? {coming: 'string', name: 'string', 'group?': 'string'}
  : {file: 'string', 'as?': 'string', 'group?': 'string', 'safety_first?': 'boolean', 'list?': 'string', 'workshop?': ['string']};
const FORM = {
  schema: 'string', robot: 'string', letters: 'string',
  pages: Object.fromEntries(KINDS.map(kind => [kind, 'string'])),
  stages: {data: 'string', table: 'string', path: [{number: 'number', 'ready?': 'boolean', 'block?': 'string', 'from?': 'string', 'begin?': 'string', 'before?': 'string'}]},
  blocks: {'*': {chapters: [CHAPTER], 'again?': {what: 'string', begin: 'string', chapters: ['string']}}},
  help: {form: 'string', where: 'string', version: 'string', 'contribute?': 'string'},
  license: {credit: 'string', page: 'string', downloads: ['string']},
  'about?': {'*': 'string'},
  'renamed?': {'*': 'string or null'},
};
const COSTS = {low: 'string', likely: 'string', high: 'string'};
const STAGE = {number: 'number', name: 'string', brings: 'string', state: 'string', likely: 'number', about: COSTS, about_so_far: COSTS, '*': 'anything'};

/** Has this value the form? `say` gets a word that stands near the mistake, and what is wrong. */
function fits(value, form, name, say) {
  if (typeof form === 'function') form = form(value);
  if (Array.isArray(form)) {
    if (!Array.isArray(value)) return say(name, `"${name}" has to be a list.`);
    return value.map(item => fits(item, form[0], name, say)).every(Boolean);
  }
  if (typeof form === 'string') {
    const kind = value === null ? 'null' : typeof value;
    return form === 'anything' || form.split(' or ').includes(kind) && value !== '' || say(name, `"${name}" has to be a ${form}.`);
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return say(name, `"${name}" needs ${Object.keys(form).join(', ')}.`);
  const missing = Object.keys(form).filter(key => !/[?*]$/.test(key) && !(key in value)).map(key => say(name, `"${name}" needs "${key}".`));
  return Object.entries(value).map(([key, item]) => {
    const inner = form[key] ?? form[`${key}?`] ?? form['*'];
    return inner ? fits(item, inner, key, say) : say(key, `Nobody knows "${key}" in "${name}".`);
  }).every(Boolean) && !missing.length;
}

/** The last part of a chapter's address: its file name without the number in front, or what the manifest says. */
const nameOf = ({file, as}) => as ?? path.posix.basename(file).replace(/^\d+-|\.md$/g, '');

/** The record of a copy: where it comes from, and whether it is a draft. Null without a copy. */
function readRecord(id) {
  const file = path.join(GUIDES, id, 'copy.json');
  if (!fs.existsSync(file)) return null;
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (error) { throw new Error(`${path.relative(SITE, file)} cannot be read: ${error.message}. Take it from the last commit: git checkout -- ${path.relative(SITE, file)}`); }
}

/** The website's list of robots, and the word with which their addresses begin. */
const readList = () => JSON.parse(fs.readFileSync(ELSEWHERE ? path.join(ELSEWHERE, 'robots.json') : path.join(SITE, 'src/data/robots.json'), 'utf8'));

/**
 * The guide of one robot. `open` gives access to a repository, or to its copy: commit, day, read(file), has(file), and
 * for a whole repository there(path), which knows its folders too.
 * `say(source, file, line, problem)` gets everything that is wrong. If nothing can be made of it, the answer is null.
 */
function assemble(robot, {address, robots}, open, say) {
  const root = `${address}/${robot.id}`, sources = {};
  let sound = true;

  /** A repository with its manifest. Every place in it is a file from its root. */
  const take = repository => {
    const source = sources[repository.split('/')[1]] = {repository, name: repository.split('/')[1], ...open(repository)};
    const text = source.has(MANIFEST) ? source.read(MANIFEST).toString().replace(/\r\n/g, '\n') : '';
    source.complain = (word, problem) => {
      const line = text.split('\n').findIndex(line => line.split(/(?:^|\s)# /)[0].includes(word)) + 1;
      say(source, MANIFEST, line || 1, problem);
      return sound = false;
    };
    try { source.manifest = yaml.load(text, {schema: yaml.CORE_SCHEMA, filename: MANIFEST}); } catch (error) {
      say(source, MANIFEST, (error.mark?.line ?? 0) + 1, `cannot be read: ${error.reason ?? error.message}.`);
      return null;
    }
    if (!text.trim()) return source.complain('', source.has(MANIFEST) ? 'is empty.' : 'is missing.') || null;
    if (source.manifest?.schema !== SCHEMA) return source.complain('schema', `This website knows only the schema ${SCHEMA}.`) || null;
    if (!fits(source.manifest, FORM, MANIFEST, source.complain)) return null;
    for (const file of source.manifest.license.downloads) exists(source, file);
    for (const {form, contribute} of source.there ? [source.manifest.help] : []) { // The copy has them as links only.
      exists(source, form);
      if (contribute) exists(source, contribute);
    }
    return source;
  };
  const exists = (source, place) => {
    const [file] = place.split('#');
    if (/^\/|\\|:|(^|\/)\.\.?(\/|$)/.test(file)) return source.complain(place, `${place} is no path from the root of the repository.`);
    return source.has(file) || source.complain(place, `${place} leads nowhere.`);
  };

  const own = take(robot.repository);
  if (!own) return null;
  const {manifest} = own;
  if (manifest.robot !== robot.id) own.complain('robot', `The website's list calls this robot ${robot.id}, not ${manifest.robot}.`);
  if (manifest.letters !== robot.letters) own.complain('letters', `The website's list has the letters ${robot.letters}, not ${manifest.letters}.`);

  const pages = [], blocks = {};
  const page = (source, file, kind, name, more) => {
    const taken = pages.find(other => other.name === name);
    if (kind !== name && (!NAME.test(name) || TAKEN.includes(name))) source.complain(file, `${name} can't be the address of a chapter. Give it another one with "as".`);
    if (taken) source.complain(file, `${file} and ${taken.file} have the same address: ${name}.`);
    const made = {kind, name, file, source, path: `${source.name}/${file}`, address: name === 'overview' ? root : `${root}/${name}`, ...more};
    if (exists(source, file)) pages.push(made);
    return made;
  };
  for (const kind of KINDS) page(own, manifest.pages[kind], kind, kind);
  page(own, manifest.license.page, 'license', 'license');
  for (const [name, words] of Object.entries(manifest.about ?? {})) {
    const known = [...KINDS, 'license', ...Object.values(manifest.blocks).flatMap(({chapters}) => chapters.filter(({file}) => file).map(nameOf))];
    if (!known.includes(name)) own.complain(`${name}:`, `"about" says something of ${name}, and there is no such page.`);
    if (words.length > DESCRIPTION) own.complain(`${name}:`, `"about" has ${words.length} characters for ${name}. Search engines show ${DESCRIPTION}.`);
  }

  let data = [];
  if (exists(own, manifest.stages.data)) {
    const wrong = problem => { say(own, manifest.stages.data, 1, problem); return sound = false; };
    try { data = JSON.parse(own.read(manifest.stages.data)); } catch (error) { wrong(`cannot be read: ${error.message}.`); }
    if (!fits(data, [STAGE], 'stage', (_, problem) => wrong(problem))) data = [];
  }
  exists(own, manifest.stages.table);
  const numbers = list => list.map(({number}) => number).join(', ');
  if (data.length && numbers(data) !== numbers(manifest.stages.path)) own.complain('path', `"path" has the stages ${numbers(manifest.stages.path)}, ${manifest.stages.data} has ${numbers(data)}.`);

  const stages = manifest.stages.path.map((step, i) => {
    const {number, block, from, begin, before, ready = false} = step, here = `number: ${number}`;
    for (const place of [begin, before]) {
      if (place && exists(own, place) && !KINDS.some(kind => manifest.pages[kind] === place.split('#')[0])) own.complain(place, `${place} has to be on one of the four pages.`);
    }
    if (!before && data[i]?.likely) own.complain(here, `Stage ${number} costs money. "before" has to say what must be true first.`);
    const {name, brings, state, likely, about, about_so_far} = data[i] ?? {};
    const stage = {number, name, brings, state, likely, about, about_so_far, ready, begin, before, block, chapters: []};
    if (!block) { if (from) own.complain(from, '"from" needs "block" beside it.'); return stage; }
    if (blocks[block]) { own.complain(here, `The block ${block} stands under two stages.`); return stage; }
    if (from && !robots.some(({repository}) => repository === from)) { own.complain(from, `${from} is not in the website's list of robots.`); return stage; }
    const source = from ? sources[from.split('/')[1]] ?? take(from) : own;
    if (!source) { sound = false; return stage; }
    if (!Object.hasOwn(source.manifest.blocks, block)) { own.complain(block, `${source.repository} has no block ${block}.`); return stage; }
    blocks[block] = stage.source = source;
    stage.again = source.manifest.blocks[block].again; // readWords() finds the words and the steps of these places.
    stage.chapters = source.manifest.blocks[block].chapters.map(({file, coming, name, as, ...entry}) => {
      if (coming) return {...entry, coming, title: name};
      const {list, workshop = [], safety_first} = entry;
      if ((list || workshop.length) && !ready) source.complain(file, `People order from ${file}, and stage ${number} is not ready.`);
      if ((list || workshop.length) && !safety_first) source.complain(file, `People order from ${file}. It needs "safety_first: true".`);
      if (list) exists(source, list);
      return page(source, file, list ? 'list' : 'chapter', nameOf({file, as}), {...entry, block, stage: number, ready});
    });
    return stage;
  });

  if (!sound) return null;

  // Where links lead: from every file that is a page somewhere on the website to its address there.
  const places = {}, coming = new Set();
  for (const source of Object.values(sources)) {
    const owner = source === own ? null : robots.find(({repository}) => repository === source.repository), home = `${address}/${(owner ?? robot).id}`;
    const names = source.manifest.license.downloads.filter(file => file.startsWith('LICENSES/')).map(file => path.posix.basename(file, '.txt'));
    Object.assign(source, {owner, home, license: names.join(' and ')});
    const put = (file, name) => { places[`${source.name}/${file}`] = {address: `${home}/${name}`, owner}; };
    put(source.manifest.license.page, 'license');
    for (const [block, {chapters}] of Object.entries(source.manifest.blocks)) for (const chapter of chapters) {
      if (chapter.coming) coming.add(`${source.name}/${chapter.coming}`);
      else if (owner || blocks[block]) put(chapter.file, nameOf(chapter));
    }
    // Whoever builds this robot reads its own safety page, whatever repository a chapter comes from.
    for (const kind of KINDS) places[`${source.name}/${source.manifest.pages[kind]}`] = {address: kind === 'overview' ? root : `${root}/${kind}`, kind};
  }
  for (const made of pages) {
    made.home = places[made.path].address; // the first address of a page that two robots share
    places[made.path] = {address: made.address, kind: places[made.path].kind};
  }
  return {...robot, builds: address, root, own, sources, pages, stages, places, coming};
}

module.exports = {DESCRIPTION, GUIDES, KINDS, MANIFEST, NAME, SITE, assemble, nameOf, readList, readRecord};
