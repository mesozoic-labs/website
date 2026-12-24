// Makes a page under /play for every folder in static/exhibits. README.md says how to add one.
const fs = require('node:fs');
const path = require('node:path');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** A robot's designs, the newest first. Each is named after its month, or after its day if that month has several. */
function readDesigns(folder) {
  const files = fs.existsSync(path.join(folder, 'designs')) ? fs.readdirSync(path.join(folder, 'designs')) : [];
  const parts = files.filter(file => !file.startsWith('.')).sort().reverse().map(file => {
    const [, year, month, day] = file.match(/^(\d{4})-(\d\d)-(0[1-9]|[12]\d|3[01])\.xml$/) ?? [];
    if (!MONTHS[month - 1]) throw new Error(`${path.join(folder, 'designs', file)} needs a date as its name, like 2026-12-11.xml.`);
    return {file: 'designs/' + file, date: file.slice(0, 10), names: [MONTHS[month - 1], `${MONTHS[month - 1]} ${year}`, `${Number(day)} ${MONTHS[month - 1]} ${year}`]};
  });
  const short = [0, 1, 2].find(length => new Set(parts.map(({names}) => names[length])).size === parts.length);
  return parts.map(({file, date, names}) => ({file, date, name: names[short] + ' design'}));
}

const PICTURES = ['poster.webp', 'poster-dark.webp', 'share.jpg'];

/** Reads one exhibit and says plainly what is missing. While you write a new one, its pictures may still be missing. */
function readExhibit(root, id, draft) {
  const folder = path.join(root, id), here = path.relative(process.cwd(), folder), texts = path.join(folder, 'exhibit.json');
  const stop = (problem, help = '') => { throw new Error(`${here}: ${problem} README.md says what an exhibit needs.${help}`); };
  if (!fs.existsSync(texts)) stop('exhibit.json is missing.');
  let exhibit;
  try { exhibit = JSON.parse(fs.readFileSync(texts, 'utf8')); } catch (error) { stop(`exhibit.json has a typing mistake: ${error.message}.`); }
  const designs = readDesigns(folder);
  for (const text of ['toy', 'name', 'question', 'summary', 'picture']) if (typeof exhibit[text] !== 'string') stop(`exhibit.json needs "${text}".`);
  for (const list of ['sure', 'credits']) if (!Array.isArray(exhibit[list])) stop(`exhibit.json needs the list "${list}".`);
  const needed = {balance: ['model.glb', 'body.json'], push: []}[exhibit.toy];
  if (!needed) stop('"toy" in exhibit.json must be "balance" or "push".');
  if (exhibit.toy === 'push' && !designs.length) stop('a robot needs at least one design, like designs/2026-12-11.xml.');
  for (const file of needed) if (!fs.existsSync(path.join(folder, file))) stop(`${file} is missing.`);
  if (!draft && PICTURES.some(file => !fs.existsSync(path.join(folder, file)))) stop('its pictures are missing.', ` This takes them: node scripts/exhibit-pictures.mjs ${id}`);
  // The browser gets packed files and cannot tell how much of them has arrived. The page can, with their true sizes.
  const sizes = {engine: fs.statSync(require.resolve('@mujoco/mujoco/mujoco.wasm')).size};
  for (const file of ['model.glb', 'skin.glb']) if (fs.existsSync(path.join(folder, file))) sizes[file] = fs.statSync(path.join(folder, file)).size;
  return {...exhibit, id, sizes, designs};
}

function readExhibits(root, draft = false) {
  const ids = fs.readdirSync(root, {withFileTypes: true}).filter(entry => entry.isDirectory()).map(entry => entry.name);
  return ids.map(id => readExhibit(root, id, draft)).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || (a.id < b.id ? -1 : 1));
}

module.exports = function playPages({siteDir}) {
  const root = path.join(siteDir, 'static/exhibits');
  return {
    name: 'play-pages',
    getPathsToWatch: () => [path.join(root, '**/*')],
    async loadContent() {
      await new Promise(done => setTimeout(done, 100)); // While the site runs, an editor may still be writing the file.
      return readExhibits(root, process.env.NODE_ENV !== 'production');
    },
    async contentLoaded({content, actions}) {
      // Other pages link to the questions, so they get the names. The rest loads only with its page.
      actions.setGlobalData(content.map(({id, name, question, page}) => ({id, name, question, page})));
      for (const [i, exhibit] of content.entries()) {
        const data = await actions.createData(exhibit.id + '.json', JSON.stringify(exhibit));
        const route = {component: '@site/src/components/PlayPage', exact: true, modules: {exhibit: data}};
        actions.addRoute({...route, path: '/play/' + exhibit.id});
        if (i === 0) actions.addRoute({...route, path: '/play'});
      }
    },
    // MuJoCo's program asks for this part of Node, but only when it runs in Node.
    configureWebpack: () => ({resolve: {fallback: {module: false}}}),
  };
};
module.exports.readExhibits = readExhibits;
