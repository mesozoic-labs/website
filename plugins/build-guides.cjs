// Makes the pages under /builds. src/data/robots.json lists the robots and has the first word of these addresses. Of a
// robot with a guide, guides/ holds a copy of the files that its repository names in docs/site.yaml, taken by
// scripts/take-guide.mjs. It becomes one more instance of the docs plugin. README.md says how to add a robot.
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const {getFileLoaderUtils} = require('@docusaurus/utils');
const sharp = require('sharp');
const {readFiles} = require('./guide-files.cjs');
const {GUIDES, SITE, assemble, readList, readRecord} = require('./guide-manifest.cjs');
const {concerns, costs, enlarge, follow, translate} = require('./guide-translate.cjs');
const {CHECK, readWords} = require('./guide-words.cjs');

const posix = file => file.split(path.sep).join('/');
const stop = (source, file, line, problem) => { throw new Error(`${source.repository}, ${file}:${line}: ${problem}`); };

/** One guide, read from its copy. */
function readGuide(robot, list) {
  const folder = path.join(GUIDES, robot.id), record = readRecord(robot.id), name = robot.repository.split('/')[1];
  if (!record) throw new Error(`There is no copy of the guide of the ${robot.name}. This takes one: node scripts/take-guide.mjs ${robot.id} --from ${name}=FOLDER`);
  const {draft = false, commits} = record;
  const guide = assemble(robot, list, repository => {
    const name = repository.split('/')[1], place = file => path.join(folder, name, file);
    return {...commits[name], read: file => fs.readFileSync(place(file)), has: file => fs.existsSync(place(file))};
  }, stop);
  return readFiles(readWords({...guide, folder, draft}, stop), stop);
}

/** The ticks of a reader hang on the name of a block. What is done under one name must not count for another robot. */
function apart(guides) {
  const owners = {};
  for (const {source, block} of guides.flatMap(({stages}) => stages)) if (source && (owners[block] ??= source.repository) !== source.repository) {
    throw new Error(`${owners[block]} and ${source.repository} both have a block ${block}. Give one of them another name in docs/site.yaml.`);
  }
  return guides;
}

// Read once, and only when the site is built.
let known;
const guides = () => {
  if (!known) { const list = readList(); known = apart(list.robots.filter(({repository}) => repository).map(robot => readGuide(robot, list))); }
  return known;
};

/** The stages as the ladder shows them, with the steps by which a browser finds the place where a reader stopped. */
const ladder = guide => guide.stages.map(({number, name, brings, state, links, likely, about, ready, begin, before, block, again, chapters}) => ({
  number, name, brings, state, ready, links: links?.map(({words, url, file}) => ({words, address: follow(guide, guide.own, file, url).url})).filter(({address}) => address), block, begin, before, again, costs: likely ? about : null,
  chapters: chapters.map(({coming, name, title, address, kind, steps, later, needs, rows}) => coming ? {title} : {name, title, address, steps, ...later.length && {later}, check: needs[0]?.startsWith(CHECK), ...kind === 'list' && {rows}}),
}));

/** What the components need to know about a page. The rest of the site does not load it. */
function factsOf(guide, page) {
  const {id, name, root, builds, draft, stages, own} = guide, {source, kind, steps, later, needs, rows, csv} = page, robot = `robot/${id}`;
  const list = (source, here) => ({address: `${source.home}/changes`, owner: source.owner?.name, renamed: source.manifest.renamed ?? {},
    entries: source.changes.map(entry => ({slug: entry.slug, title: entry.title, urgent: entry.urgent, here: here(entry)}))});
  const all = ['overview', 'changes'].includes(kind) ? stages.filter(({source}) => source) : [];
  const safety = guide.pages.find(({kind}) => kind === 'safety'), stage = page.block && stages.find(({number}) => number === page.stage);
  return {
    robot: {id, name, address: root}, builds, kind, name: page.name, block: page.block ?? robot, steps, ...later.length && {later}, needs, rows, csv,
    stage: stage && {number: stage.number, name: stage.name}, ...stage?.again?.places.some(({chapter}) => chapter === page.name) && {again: stage.again},
    draft, day: source.day, commit: source.commit.slice(0, 7), home: page.home,
    source: `https://github.com/${source.repository}/blob/${source.commit}/${page.file}`, license: {name: source.license, address: `${source.home}/license`},
    blocks: {
      ...Object.fromEntries(all.map(({block, source}) => [block, list(source, ({blocks}) => blocks.includes(block))])),
      ...page.block && {[page.block]: list(source, entry => concerns(guide, page, entry))},
      [robot]: list(own, entry => concerns(guide, safety, entry)),
    },
    ...kind === 'overview' && {stages: ladder(guide)},
  };
}

/** The menu of a robot: its own pages, and its stages with their chapters. */
function menu({pages, stages}) {
  const safe = text => text.replace(/[&<>"]/g, sign => `&#${sign.charCodeAt()};`);
  const doc = ({path, block, source, name, title}, label = title) => {
    const {renamed = {}} = source.manifest, again = stages.find(stage => block && stage.block === block)?.again?.places.flatMap(({chapter, step}) => chapter === name && step ? step : []) ?? [];
    return {type: 'doc', id: path.replace(/\.md$/, ''), label, ...block && {customProps: {block, chapter: name, ...again.length && {again}, ...Object.keys(renamed).length && {renamed}}}};
  };
  const own = (kind, label) => doc(pages.find(page => page.kind === kind), label);
  return [
    own('overview', 'Overview'), own('safety', 'Safety'), own('stages', 'Stages and costs'),
    ...stages.map(({number, name, ready, begin, chapters}) => {
      const label = `Stage ${number}. ${name}${ready ? '' : ' (not ready yet)'}`;
      return !chapters.length ? {type: 'link', href: begin.address, label} : {type: 'category', label, collapsed: !ready, items: chapters.flatMap(chapter => [
        ...chapter.group ? [{type: 'html', value: safe(chapter.group), className: 'guide-group'}] : [],
        chapter.coming ? {type: 'html', value: `${safe(chapter.title)} (not written yet)`, className: 'guide-coming'} : doc(chapter),
      ])};
    }),
    own('changes', 'What has changed'), own('license', 'License and credit'),
  ];
}

/**
 * Other addresses of the pages under Build, as lines for Cloudflare: the short one, other names of a robot, and chapters
 * that have another name now. An address that stands on paper still leads somewhere. Cloudflare goes by these lines
 * before it looks for a page, and takes the first one that fits, so the one with the star comes last.
 */
function redirects({address, robots}, guides) {
  const lines = [['/build', address, 301]];
  for (const {id, also, repository} of robots) for (const name of repository ? also : [id, ...also]) {
    // A robot without a guide has only its place on the page of all robots. That changes one day, so browsers must not keep it.
    lines.push([`${address}/${name}`, repository ? `${address}/${id}` : `${address}#${id}`, repository ? 301 : 302]);
  }
  for (const {root, own, sources, pages} of guides) for (const source of Object.values(sources)) for (const [old, name] of Object.entries(source.manifest.renamed ?? {})) {
    const page = pages.find(page => page.source === source && page.name === name);
    if (!old.includes('#') && (page || source === own)) lines.push([`${root}/${old}`, page?.address ?? root, page ? 301 : 302]); // One that is gone leads to the robot.
  }
  return [...lines.flatMap(([from, ...to]) => [[from, ...to], [`${from}/`, ...to]]), ['/build/*', `${address}/:splat`, 301]].map(line => line.join(' '));
}

/** The picture of an animal, for a robot of which there is nothing to see yet. */
async function stillOf(animal) {
  const src = `/img/animals/${animal}-anatomical.webp`, file = path.join(SITE, 'static', src);
  if (!fs.existsSync(file)) return undefined;
  const {width, height} = await sharp(file).metadata();
  return {src, width, height};
}

/** /builds, the files that the guides offer, and what other pages need to link to a robot. */
function buildPages() {
  const {address, robots} = readList();
  return {
    name: 'build-guides',
    async loadContent() {
      return Promise.all(robots.map(async ({id, name, animal, toy, focus, plan, repository}) => {
        if (!repository) return {id, name, animal, toy, plan, still: await stillOf(animal)};
        const guide = guides().find(guide => guide.id === id), {picture, alt, caption, what, status, warning} = guide.about, file = path.join(guide.folder, guide.own.name, picture);
        const {width, height} = await sharp(file).metadata();
        return {id, name, animal, toy, focus, file, guide: {address: guide.root, draft: guide.draft, day: guide.own.day, alt, caption, width, height, what, status, warning, costs: costs(guide), stages: ladder(guide),
          blocks: factsOf(guide, guide.pages[0]).blocks, shared: guide.stages.filter(({source}) => source?.owner).map(({block}) => block)}};
      }));
    },
    async contentLoaded({content, actions}) {
      actions.setGlobalData({address, robots: content.map(({id, name, animal, toy, guide}) => ({id, name, animal, toy, guide: Boolean(guide)}))});
      const data = await actions.createData('robots.json', JSON.stringify(content.map(({file, ...robot}) => robot)));
      // As a file with an address: a small picture would become a part of the page, and an SVG a component.
      const pictures = content.filter(({file}) => file).map(({file}) => ({picture: getFileLoaderUtils(false).loaders.inlineMarkdownAssetImageFileLoader + file}));
      actions.addRoute({path: address, component: '@site/src/components/BuildsPage', exact: true, modules: {robots: data, pictures}});
    },
    // Webpack keeps finished pages between builds and looks only at their files. They also depend on the commit and on this code.
    configureWebpack(config) {
      const stamp = createHash('sha256').update(JSON.stringify(guides().map(({id, draft, sources}) => [id, draft, Object.values(sources).map(({commit}) => commit)])));
      for (const file of fs.readdirSync(__dirname).filter(file => file.includes('guide')).sort()) stamp.update(fs.readFileSync(path.join(__dirname, file)));
      return config.cache ? {cache: {...config.cache, version: `${config.cache.version}-${stamp.digest('hex')}`}} : {};
    },
    async postBuild({outDir}) {
      for (const {root, files} of guides()) for (const [name, bytes] of files) {
        const file = path.join(outDir, root, 'files', name);
        fs.mkdirSync(path.dirname(file), {recursive: true});
        fs.writeFileSync(file, bytes);
      }
      const file = path.join(outDir, '_redirects'), others = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trimEnd().split('\n') : [];
      fs.writeFileSync(file, [...others, ...redirects(readList(), guides()), ''].join('\n'));
    },
  };
}

module.exports = {
  readGuide,
  apart,
  factsOf,
  menu,
  redirects,
  /** The word before every robot, for docusaurus.config.ts. */
  address: readList().address,
  /** For "plugins" in docusaurus.config.ts. Every page of the website loads these options, so the guide itself stays out of them. */
  guidePlugins: () => [buildPages, ...guides().map(guide => ['@docusaurus/plugin-content-docs', {
    id: guide.id,
    path: posix(path.relative(SITE, guide.folder)),
    routeBasePath: guide.root.slice(1),
    include: guide.pages.map(({path}) => path),
    numberPrefixParser: false,
    breadcrumbs: false,
    versions: {current: {noIndex: guide.draft}},
    sidebarItemsGenerator: () => menu(guide),
    docItemComponent: '@site/src/components/GuidePage',
    beforeDefaultRemarkPlugins: [() => translate({guide, report: stop})],
    remarkPlugins: [enlarge],
  }])],
  /** For the sitemap in docusaurus.config.ts: the pages that a robot takes from another one stand there once. */
  borrowedPages: () => guides().flatMap(({pages}) => pages.filter(({address, home}) => address !== home).map(({address}) => address)),
  /** For "markdown" in docusaurus.config.ts. The copies have no front matter, so that they stay equal to their source. */
  async parseFrontMatter(params) {
    const result = await params.defaultParseFrontMatter(params);
    for (const guide of guides()) {
      const page = guide.pages.find(({path: file}) => file === posix(path.relative(guide.folder, params.filePath))), {picture} = guide.about;
      if (page) result.frontMatter = {
        mdx: {format: 'md'},
        slug: page.kind === 'overview' ? '/' : `/${page.name}`,
        description: page.description,
        ...page.kind === 'overview' && {hide_table_of_contents: true}, // so that the picture has the whole width
        ...!picture.endsWith('.svg') && {image: `./${path.posix.relative(path.posix.dirname(page.path), `${guide.own.name}/${picture}`)}`},
        guide: factsOf(guide, page),
      };
    }
    return result;
  },
};
