// Takes the build guide of a robot from clones of its repositories into guides/.
//
//   node scripts/take-guide.mjs ROBOT --from REPOSITORY=FOLDER [--from ...] [--check] [--draft] [--back] [--news FILE]
//
// ROBOT is an id in src/data/robots.json, REPOSITORY the last part of a repository's name, like triceratops-robot.
// docs/site.yaml in that repository says what belongs to the guide. The copy keeps the folders and the bytes of the
// source, at the commit that is checked out. It is only taken from a commit on GitHub's main, and only if the website
// can show all of it: otherwise the program says what is wrong, with file and line, and changes nothing.
//
//   --check   compares the copy with its recorded commit and changes nothing
//   --draft   takes any commit, for a trial. The pages then say that they are a draft, and search engines stay away
//   --back    takes an older version than the one that lies there. A "Stop" for builders may vanish with it
//   --news    writes for the weekly job what is new, as the text of a pull request
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join, posix, relative, resolve, sep} from 'node:path';
import {parseArgs} from 'node:util';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import sharp from 'sharp';
import {unified} from 'unified';

const require = createRequire(import.meta.url);
const {redirects} = require('../plugins/build-guides.cjs');
const {count, readFiles, readable} = require('../plugins/guide-files.cjs');
const {GUIDES, MANIFEST, assemble, readList} = require('../plugins/guide-manifest.cjs');
const {translate} = require('../plugins/guide-translate.cjs');
const {URGENT, changes, outline, readWords} = require('../plugins/guide-words.cjs');

/** What a run that was stopped in the middle has left. Between the two moves at its end, the old folder is the only copy. */
function tidy() {
  for (const name of existsSync(GUIDES) ? readdirSync(GUIDES).filter(name => /\.(new|old)$/.test(name)) : []) {
    const place = join(GUIDES, name), copy = place.slice(0, -4);
    if (name.endsWith('.old') && !existsSync(copy)) renameSync(place, copy); else rmSync(place, {recursive: true, force: true});
  }
}

/** The files of a repository at one commit, and whether everybody can see this commit. */
function openRepository(repository, folder, recorded, draft, wrong) {
  const name = repository.split('/')[1], git = (...args) => execFileSync('git', ['-C', resolve(folder), ...args], {maxBuffer: 2 ** 30, stdio: 'pipe'});
  const say = (...args) => git(...args).toString().trim(), commit = recorded ?? say('rev-parse', 'HEAD');
  if (recorded) try { git('cat-file', '-e', `${recorded}^{tree}`); } catch { throw new Error(`${name}: ${folder} has no commit ${recorded.slice(0, 7)}, from which the copy comes. Run there: git fetch. If that does not help, take the copy again.`); }
  if (!draft) {
    if (!new RegExp(`github\\.com[:/]${repository}(\\.git)?/?$`).test(say('remote', 'get-url', 'origin'))) wrong(`${name}: ${folder} is no clone of github.com/${repository}.`);
    else if (say('rev-parse', '--is-shallow-repository') === 'true') wrong(`${name}: this clone has no history, so nobody can tell whether the commit is published. Run there: git fetch --unshallow`);
    else try { git('merge-base', '--is-ancestor', commit, 'origin/main'); } catch { wrong(`${name}: commit ${commit.slice(0, 7)} is not on GitHub's main. For a trial there is --draft.`); }
  }
  const files = new Map(), all = new Set(['.']);
  for (const [, mode, path] of git('ls-tree', '-r', '-z', commit).toString().matchAll(/(\d+) \w+ \w+\t([^\0]+)\0/g)) {
    if (mode.startsWith('100')) files.set(path, null); // No symbolic links, and nothing of other repositories.
    for (let place = path; place !== '.'; place = posix.dirname(place)) all.add(place);
  }
  /** Does this commit hold everything that the older one held? */
  const follows = older => { try { git('merge-base', '--is-ancestor', older, commit); return true; } catch { return false; } };
  return {commit, follows, day: say('log', '-1', '--format=%cs', commit), has: path => files.has(path), there: path => all.has(path),
    read: path => files.get(path) ?? files.set(path, git('cat-file', 'blob', `${commit}:${path}`)).get(path)};
}

/** Every file that the pages need, by its place in the copy. */
async function collect(guide, say) {
  const copy = new Map(), pictures = new Map(), text = unified().use(remarkParse).use(remarkGfm).use(remarkDirective);
  const bare = translate({guide, report: say, bare: true, picture: (source, file, line, place, bytes) => pictures.set(`${source.name}/${place}`, {source, file, line, place, bytes})});
  /** A file with words. Whoever saves it in an old way of writing letters gets U+FFFD for each one that is more than a plain letter. */
  const add = (source, file) => {
    if (!source.has(file) || copy.has(`${source.name}/${file}`)) return;
    const bytes = source.read(file);
    copy.set(`${source.name}/${file}`, bytes);
    bytes.toString().split('\n').forEach((line, i) => { if (line.includes('\ufffd')) say(source, file, i + 1, 'A letter is broken. This file has to be saved as UTF-8.'); });
  };
  for (const source of Object.values(guide.sources)) for (const file of [MANIFEST, source.manifest.pages.changes, ...source.manifest.license.downloads]) add(source, file);
  add(guide.own, guide.own.manifest.stages.data);
  for (const {source, file, path, list, workshop = []} of guide.pages) {
    for (const name of [file, list, ...workshop.map(folder => `${folder}/manifest.json`)]) if (name) add(source, name);
    const words = source.read(file).toString().replace(/\r\n/g, '\n');
    bare(text.parse(words), {path: `${guide.id}/${path}`, value: words}); // What the site cannot show would stop its build.
  }
  await Promise.all([...pictures].map(async ([name, {source, file, line, place, bytes}]) => {
    copy.set(name, bytes);
    try { await sharp(bytes, {failOn: 'error'}).stats(); } catch (error) { say(source, file, line, `${place} cannot be read: ${error.message.split('\n')[0]}.`); }
  }));
  for (const [name, bytes] of guide.files) if (name.includes('/')) copy.set(name, bytes); // The archives are made for each build.
  return copy;
}

/** Addresses of the last copy that lead nowhere now. They may stand on paper, so somebody has to say where they lead. */
function lost(guide, robot, list, before, old) {
  const last = before && assemble(robot, list, repository => {
    const name = repository.split('/')[1];
    return {...before.commits[name], has: file => Boolean(old(`${name}/${file}`)), read: file => old(`${name}/${file}`)};
  }, () => {});
  const there = new Set([...guide.pages.map(({address}) => address), ...redirects(list, [guide]).map(line => line.split(' ')[0])]);
  return (last?.pages ?? []).map(({address}) => address).filter(address => !there.has(address));
}
const LOST = 'These addresses lead nowhere any more, and they may stand on paper. "renamed" in docs/site.yaml can say what each page is called now:';

/**
 * The text of the pull request. `old` gives a file of the last copy, `older` names repositories of which this copy has an
 * older version, `nowhere` has the addresses that are gone.
 */
function news(guide, {before, old, older, nowhere, changed, added, gone}) {
  const sources = Object.values(guide.sources), known = source => {
    const text = old(`${source.name}/${source.manifest.pages.changes}`)?.toString().replace(/\r\n/g, '\n'), tree = text && unified().use(remarkParse).use(remarkGfm).parse(text);
    return tree ? changes(source, {tree, text, headings: outline(tree).headings}, () => {}).filter(({urgent}) => urgent) : [];
  };
  const lists = sources.map(source => ({now: source.changes.filter(({urgent}) => urgent), last: known(source)}));
  // An entry is new for a builder too when it has become more urgent.
  const entries = lists.flatMap(({now, last}) => now.map(entry => ({...entry, was: last.find(({slug}) => slug === entry.slug)?.urgent})))
    .filter(({urgent, was}) => !was || URGENT.indexOf(urgent) < URGENT.indexOf(was));
  const over = lists.flatMap(({now, last}) => last.filter(({slug, urgent}) => urgent === 'Stop' && !now.some(entry => entry.slug === slug && entry.urgent === 'Stop')));
  const pages = guide.pages.filter(({path}) => changed.includes(path)).map(({title}) => title);
  return [
    ...older.length ? [`This copy is OLDER than the one before: ${older.join(', ')}.`, ''] : [],
    ...entries.some(({urgent}) => urgent === 'Stop') ? ['This contains a "Stop" for builders. Please merge it today.', ''] : [],
    ...over.length ? ['These say "Stop" on the website now, and will not any more:', '', ...over.map(({title}) => `- ${title}`), ''] : [],
    ...nowhere.length ? [LOST, '', ...nowhere.map(address => `- ${address}`), ''] : [],
    ...entries.length ? ['New in "What has changed":', '', ...entries.map(({title, urgent, was}) => `- ${title} (${urgent}${was ? `, until now "${was}"` : ''})`)] : ['Nothing new for builders.'], '',
    ...pages.length ? [`Pages with other words: ${pages.join(', ')}  `] : [],
    `Files: ${changed.length} changed, ${added.length} new, ${gone.length} gone  `,
    ...sources.map(({name, repository, commit, day}) => {
      const last = before?.commits[name]?.commit;
      return `From ${repository} at ${commit.slice(0, 7)} (${readable(day)}).${last && last !== commit ? ` [Compare with the last copy](https://github.com/${repository}/compare/${last}...${commit}).` : ''}  `;
    }), '',
    'Press "Approve workflows to run" to start the checks. The preview shows the pages before anybody else sees them.', '',
  ].join('\n');
}

async function main() {
  const {values: {from, check, draft, back, news: words}, positionals: [id]} = parseArgs({allowPositionals: true, options: {
    from: {type: 'string', multiple: true, default: []}, check: {type: 'boolean', default: false}, draft: {type: 'boolean', default: false}, back: {type: 'boolean', default: false}, news: {type: 'string'}}});
  const list = readList(), robot = list.robots.find(robot => robot.id === id && robot.repository);
  if (!robot) throw new Error(`Usage: node scripts/take-guide.mjs ROBOT --from REPOSITORY=FOLDER [--check] [--draft] [--back] [--news FILE]\nROBOT is one of: ${list.robots.filter(({repository}) => repository).map(({id}) => id).join(', ')}`);
  if (!check) tidy();
  const root = join(GUIDES, id), record = join(root, 'copy.json'), before = existsSync(record) ? JSON.parse(readFileSync(record, 'utf8')) : null;
  if (check && !before) throw new Error(`There is no copy of ${id} to check.`);
  const folders = new Map(from.map(pair => pair.split('='))), problems = new Set(), warnings = new Set(), commits = {}, older = [];
  const say = ({name}, file, line, problem, dead) => { (dead && draft ? warnings : problems).add(`${name}, ${file}:${line}: ${problem}`); };

  const guide = assemble(robot, list, repository => {
    const name = repository.split('/')[1], folder = folders.get(name);
    if (!folder) throw new Error(`${id} needs ${repository}. Say where a clone of it is: --from ${name}=FOLDER`);
    const open = openRepository(repository, folder, check ? before.commits[name]?.commit : undefined, draft, problem => problems.add(problem));
    commits[name] = {repository, commit: open.commit, day: open.day};
    // A copy never goes back in time by mistake. The commit of a draft may be on no branch any more, so only its day counts.
    const last = !check && before?.commits[name];
    if (last && (before.draft ? open.day < last.day : !open.follows(last.commit))) {
      older.push(name);
      if (!back) problems.add(`${name}: the copy comes from commit ${last.commit.slice(0, 7)} (${readable(last.day)}), and ${open.commit.slice(0, 7)} (${readable(open.day)}) does not contain it. Run there: git pull. Whoever wants the older version adds --back.`);
    }
    return open;
  }, say);
  if (guide) Object.assign(guide, {draft});
  const copy = guide ? await collect(readFiles(readWords(guide, say), say), say) : new Map();
  for (const warning of warnings) console.warn(`Left as it is in a draft: ${warning}`);
  if (problems.size) throw new Error(`${id}: ${count(problems.size, 'problem')}, nothing has been copied.\n  ${[...problems].join('\n  ')}`);

  const old = path => existsSync(join(root, path)) ? readFileSync(join(root, path)) : null;
  const here = existsSync(root) ? readdirSync(root, {recursive: true, withFileTypes: true}).filter(file => file.isFile()).map(file => relative(root, join(file.parentPath, file.name)).split(sep).join('/')) : [];
  const gone = here.filter(path => path !== 'copy.json' && !copy.has(path)), added = [...copy.keys()].filter(path => !old(path));
  const changed = [...copy.keys()].filter(path => old(path) && !old(path).equals(copy.get(path))), differs = [...changed, ...added, ...gone];
  if (check) {
    if (differs.length) throw new Error(`These files of ${id} differ from their source:\n  ${differs.join('\n  ')}`);
    if (JSON.stringify(before.commits) !== JSON.stringify(commits)) throw new Error(`copy.json of ${id} does not say where the copy comes from. It has to say:\n${JSON.stringify(commits, null, 2)}`);
    if (before.draft) throw new Error(`The copy of ${id} matches its source, but it is a draft. Take it again without --draft before it is published.`);
    return console.log(`${id}: ${count(copy.size, 'file')} match their source.`);
  }
  if (!differs.length && before && Boolean(before.draft) === draft) return console.log(`${id}: nothing has changed.`);
  const nowhere = lost(guide, robot, list, before, old);
  if (words) writeFileSync(words, news(guide, {before, old, older, nowhere, changed, added, gone}));

  // The new copy is written beside the old one, and they change places at the end: a run that stops in the middle leaves the old one.
  const fresh = `${root}.new`, last = `${root}.old`;
  for (const [path, bytes] of [...copy, ['copy.json', JSON.stringify({...draft && {draft}, commits}, null, 2) + '\n']]) {
    mkdirSync(dirname(join(fresh, path)), {recursive: true});
    writeFileSync(join(fresh, path), bytes);
  }
  if (before) renameSync(root, last);
  renameSync(fresh, root);
  rmSync(last, {recursive: true, force: true});
  const size = [...copy.values()].reduce((sum, {length}) => sum + length, 0);
  console.log(`${id}: ${count(copy.size, 'file')}, ${(size / 1e6).toFixed(1)} MB. Changed: ${changed.length}, new: ${added.length}, gone: ${gone.length}.`);
  if (nowhere.length) console.warn([LOST, ...nowhere].join('\n  '));
}

try { await main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
