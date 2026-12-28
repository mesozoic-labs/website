// Turns a page of a guide into a page of the website. It runs before Docusaurus's own changes.
//
// The copies are GitHub's Markdown, read as CommonMark and never as MDX, so nothing in them can run in a browser. What
// Docusaurus would show in another way than GitHub is translated here, and what cannot be translated is said with file
// and line. Then the page gets what the website adds. The components for it are in src/components/GuidePage.
const {posix} = require('node:path');
const {toString} = require('mdast-util-to-string');
const {SKIP, visit} = require('unist-util-visit');
const {readable, count} = require('./guide-files.cjs');
const {UNREADABLE, isPicture, isUnreadable, lookAt} = require('./guide-pictures.cjs');
const {about, bold, outline, section, words} = require('./guide-words.cjs');

/** GitHub's boxes and what the site calls them. "caution" would be yellow here, as "warning" is. */
const BOXES = {NOTE: 'note', TIP: 'tip', IMPORTANT: 'info', WARNING: 'warning', CAUTION: 'danger'};
/** What somebody writes in a quote who means a box. docs/check_site.py in the robot's repository finds the same. */
const ALMOST = /^\s*\[!?\s*(caution|warning|note|tip|important)\s*\]/i;
/** These a browser would show instead of loading them. */
const LOADED = /\.(csv|dxf|step|zip)$/i;

const text = value => ({type: 'text', value});
const part = (name, properties = {}, ...children) => ({type: 'guidePart', data: {hName: name, hProperties: properties}, children});
const paragraph = (...children) => ({type: 'paragraph', children});
const strong = value => ({type: 'strong', children: [text(value)]});
const link = (url, words, properties) => ({type: 'link', url, children: [text(words)], data: {hProperties: properties}});
const button = (url, words, more = '') => link(url, words, {className: `button button--primary ${more}`.trim(), ...LOADED.test(url) && {download: '', target: '_self'}});
const box = (kind, title, ...children) => ({type: 'containerDirective', name: kind, attributes: {title}, children});
/** What the website adds to the words of the source can be told from them: the tests count both. */
const added = (...children) => part('div', {dataAdded: ''}, ...children);

/** Where a link in a file of the source leads on the website. */
function follow(guide, source, file, url) {
  if (isUnreadable(url)) return {problem: `${url}: ${UNREADABLE}`};
  if (/^(https:|mailto:)/.test(url)) return {url};
  if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(url)) return {problem: `${url} leads to a place that a guide must not link to.`};
  const [, way, query, hash = ''] = url.match(/^([^?#]*)(\?[^#]*)?(#[^]*)?$/), name = decodeURIComponent(hash.slice(1));
  const goal = way ? posix.join(posix.dirname(file), decodeURIComponent(way)).replace(/\/$/, '') : file;
  if (/^\.\.(\/|$)/.test(goal)) return {problem: `${url} leads out of the repository.`};
  const place = `${source.name}/${goal}`, known = guide.places[place];
  if (guide.coming.has(place)) return {coming: place}; // A page that nobody has written yet: its words stay, the link goes.
  if (known && !query && !/^#L\d/.test(hash)) { // "?plain=1#L20" exists on GitHub only.
    const page = guide.pages.find(({address}) => address === known.address), there = !name || page?.headings.some(({slug}) => slug === name);
    if (page && !there && page.path === place) return {problem: `${url}: that page has no such heading.`};
    return known.owner ? {url: `${known.address}?from=${guide.id}${hash}`, owner: known.owner.name} : {url: known.address + (there ? hash : '')};
  }
  if (guide.files.has(place)) return {url: `pathname://${guide.root}/files/${place}`, properties: LOADED.test(place) ? {download: '', target: '_self'} : {}};
  if (source.there && !source.there(goal)) return {problem: `${url} leads nowhere.`, dead: true};
  // "blob" works for folders too, but only without a slash at the end, and not for the whole repository.
  return {url: new URL(`https://github.com/${source.repository}/${goal === '.' ? `tree/${source.commit}` : `blob/${source.commit}/${goal}`}${query ?? ''}${hash}`).href};
}

/** What GitHub shows, in the words of Docusaurus. */
function convert(guide, source, file, tree, stop, picture = () => {}) {
  const quoted = new Set(), told = new Set();
  visit(tree, (node, index, parent) => {
    switch (node.type) {
      case 'link': case 'definition': {
        if (node.type === 'link' && isPicture(source, file, node.url)) { // It opens on the page, and not on GitHub in a new tab.
          const {problem, place, bytes} = lookAt(source, file, node);
          if (problem) stop(node, problem); else picture(node, place, bytes);
          parent.children[index] = part('guide-open', {}, {type: 'image', url: node.url, alt: words(node)});
          return SKIP;
        }
        const {url, problem, dead, coming, owner, properties} = follow(guide, source, file, node.url);
        if (problem) { stop(node, problem, dead); return SKIP; }
        if (coming) { // The first time on a page it says why nothing is there.
          const before = parent.children.slice(0, index).map(words).join(''), isInside = before.lastIndexOf('(') > before.lastIndexOf(')');
          const more = node.children && !told.has(coming) ? [part('span', {dataAdded: ''}, text(isInside ? ', not written yet' : ' (not written yet)'))] : [];
          parent.children.splice(index, 1, ...(node.children ?? []), ...more);
          told.add(coming);
          return index;
        }
        node.url = url;
        if (owner && node.children) node.children.push(text(` (${owner})`));
        if (properties) node.data = {hProperties: properties};
        return;
      }
      case 'inlineCode':
        if (isTyped(node)) node.data = {hProperties: {className: 'guide-typed'}};
        return;
      case 'listItem':
        if (node.checked != null && node.children[0]?.type !== 'paragraph') stop(node, 'A box to tick needs words.');
        return;
      case 'image': case 'imageReference': {
        const {problem, place, bytes} = lookAt(source, file, {url: '/', ...node}); // A reference has no place beside it.
        if (problem) stop(node, problem); else picture(node, place, bytes);
        return;
      }
      case 'blockquote': {
        const isInside = quoted.has(node), [first] = node.children, [line] = first?.type === 'paragraph' ? first.children : [];
        visit(node, inner => { quoted.add(inner); });
        const [mark, kind] = line?.type === 'text' && !isInside ? line.value.match(/^\[!([A-Z]+)\][ \t]*(?:\n|$)/) ?? [] : [];
        if (!mark) return;
        if (!BOXES[kind]) { stop(node, `GitHub knows no box [!${kind}].`); return SKIP; }
        line.value = line.value.slice(mark.length);
        if (mark.endsWith('\n')) first.position.start.line++;
        Object.assign(node, box(BOXES[kind], kind[0] + kind.slice(1).toLowerCase(), ...node.children));
        return;
      }
      case 'paragraph': case 'heading': {
        const lines = node.children.map(child => child.type === 'break' ? '\n' : child.type === 'inlineCode' ? '`' : toString(child, {includeHtml: false})).join('').split('\n');
        const i = lines.findIndex(line => ALMOST.test(line) && (quoted.has(node) || /^\s*\[!/.test(line)));
        if (i >= 0) stop({position: {start: {line: node.position.start.line + i}}}, `"${lines[i].trim().slice(0, 40)}" looks like a box and becomes none, so nobody sees that it is a warning. A box is a quote that begins with "> [!CAUTION]", alone in its line.`);
        return;
      }
      // A column without a name: an empty heading would be read aloud as a heading without words.
      case 'table':
        for (const cell of node.children[0].children) if (!cell.children.length) cell.data = {hName: 'td'};
        return;
      // Comments vanish, a line break in a table stays. Everything else would be shown differently, or be code.
      case 'html':
        if (/^(<!--((?!-->)[^])*-->\s*)+$/.test(node.value)) { parent.children.splice(index, 1); return index; }
        if (!/^<br\s*\/?>$/i.test(node.value)) stop(node, `HTML is not allowed: ${node.value.split('\n')[0].slice(0, 60)}`);
    }
  });
}

/** Docusaurus gives ":word" and ":::" a meaning. On GitHub they are only text. */
function plain(tree, source, stop) {
  visit(tree, ['textDirective', 'leafDirective', 'containerDirective'], (node, index, parent) => {
    const words = source.slice(node.position.start.offset, node.position.end.offset);
    if (node.type === 'textDirective') parent.children[index] = text(words);
    else stop(node, `${words.split('\n')[0].slice(0, 40)} has a meaning on the website and none on GitHub.`);
    return SKIP;
  });
}

/** Is there something in this code that somebody types, like "--missing 2" or "setup-drive"? It must not break at a hyphen, unlike the ID of a part. */
function isTyped({type, value}) {
  const words = type === 'inlineCode' ? value.split(/\s+/).filter(word => word.includes('-')) : [];
  return words.some(word => /^(--?)?[a-z]+(-[a-z]+)*$/.test(word)) && words.every(({length}) => length < 18);
}

/** How many pixels a cell needs at least: its longest piece that cannot be broken, in the letters of a guide's tables. A link that leaves the website has an arrow. */
const widest = (node, letter) => node.value === undefined ? Math.max(0, ...(node.children ?? []).map(child => widest(child, node.type === 'strong' ? 7.8 : letter))) + (/^https:/.test(node.url) ? 16 : 0)
  : Math.max(...node.value.split(isTyped(node) ? /\s/ : /[\s-]/).map(piece => piece.length)) * (node.type === 'inlineCode' ? 8.2 : letter);
const PHONE = 358;

/** Tables that are too wide for a phone, and those with ticks, become one block for each row there, with the name of the column at each cell. */
function stack(tree, rows) {
  const tables = [], head = table => table.children[0].children.map(words).join('|'), hasTicks = table => rows.some(({node}) => table.children.includes(node));
  visit(tree, 'table', table => { tables.push(table); });
  const wide = tables.filter(table => table.children[0].children.reduce((sum, _, column) =>
    sum + 15.4 + Math.max(...table.children.map(({children}, row) => children[column] ? widest(children[column], row ? 7.4 : 7.8) : 0)), 0) > PHONE).map(head);
  for (const table of tables) if (hasTicks(table) || wide.includes(head(table))) {
    const names = table.children[0].children.map(words);
    table.data = {hProperties: {className: 'guide-stack', role: 'table'}};
    for (const [i, row] of table.children.entries()) {
      row.data = {hProperties: {role: 'row'}};
      for (const [column, cell] of row.children.entries()) {
        cell.data = {...cell.data, hProperties: {role: i ? 'cell' : 'columnheader', ...i && {dataLabel: names[column], ...!cell.children.length && {className: 'guide-empty'}}}};
        if (i) cell.children = [part('div', {}, ...cell.children)];
      }
    }
  }
}

/** Tables that say what is right get an empty column on paper, for what somebody reads on the meter. */
function room(tree) {
  visit(tree, 'table', table => {
    const at = table.children[0].children.findIndex(cell => words(cell) === 'Right') + 1;
    if (!at) return;
    table.align?.splice(at, 0, null);
    for (const [i, row] of table.children.entries()) row.children.splice(at, 0, {type: 'tableCell', data: {hProperties: {className: 'guide-paper', dataAdded: ''}}, children: i ? [] : [text('You read')]});
  });
}

/** The form for something wrong or unclear, with the place filled in, and what others have asked there. */
function ask({name, block, source: {repository, commit, manifest: {help}}}, step) {
  const place = [name, step?.label.replace(/^(Step|Part)/, word => word.toLowerCase())].filter(Boolean).join(', '), fill = encodeURIComponent;
  return `https://github.com/${repository}/issues/new?template=${fill(posix.basename(help.form))}&title=${fill(`${place}: `)}` +
    `&${help.where}=${fill([block, place].filter(Boolean).join(', '))}&${help.version}=${commit.slice(0, 7)}`;
}

/** The costs of the first stage that can be paid for today, and of all together. */
function costs({stages}) {
  const first = stages.find(({ready, likely}) => ready && likely), last = stages.at(-1);
  return [...first ? [{name: `Stage ${first.number}. ${first.name}`, ...first.about}] : [], {name: 'All stages together', ...last.about_so_far}];
}

/** The first screen of a robot, for somebody who will never build one: what it is, how far, what it costs, who may use it. */
function firstScreen(guide, page, tree) {
  const {holder, caption, what, status, may} = about(tree, () => {}), {children} = tree;
  for (const node of [holder, caption, what]) if (node) children.splice(children.indexOf(node), 1);
  const facts = {
    'How far it is': [paragraph(...structuredClone(status.children[0].children))],
    Safety: [part('p', {className: 'guide-warning'}, strong(guide.about.warning), text(' '), link(`${guide.root}/safety`, 'Read this before you buy anything'), text('.'))], // Nobody sees a price before it.
    'What it costs': [...costs(guide).map(({name, low, likely, high}) => part('p', {className: 'guide-cost'}, strong(likely), text(` ${name}, ${low}\u00a0to\u00a0${high}`))),
      part('p', {className: 'guide-small'}, text(`Estimates in US dollars, from the version of ${readable(page.source.day)}`))],
    'Who may use it': [structuredClone(may)],
  };
  return added(part('div', {className: 'guide-first'}, holder, ...caption ? [part('p', {className: 'guide-caption'}, ...caption.children[0].children)] : [], what,
    part('dl', {}, ...Object.entries(facts).map(([name, words]) => part('div', {}, part('dt', {}, text(name)), part('dd', {}, ...words))))));
}

/** What the website adds to a page, and what gives way to it. */
function complete(guide, page, tree, {headings, steps, boxes, rows}) {
  const {children} = tree, {source, kind, stage: number} = page, stage = guide.stages.find(stage => stage.number === number), top = [], end = [];
  const before = (node, ...nodes) => children.splice(node ? children.indexOf(node) : children.length, 0, ...nodes);
  const [title] = headings, second = headings.find(({depth}) => depth > 1)?.node, robot = kind === 'overview';
  title.node.data = {hName: 'guide-title'};

  for (const step of steps) {
    step.node.data = {hName: 'guide-heading', hProperties: {as: `h${step.depth}`, name: step.name}};
    children.splice(section(tree, step.node).end, 0, part('guide-step', {name: step.name, label: step.label, help: ask(page, step)}));
  }
  for (const {node, name} of boxes) {
    const [first] = node.children;
    first.children = [part('guide-tick', {name}, ...first.children)];
    node.checked = null;
    node.data = {hProperties: {className: 'task-list-item'}};
  }
  visit(tree, 'list', list => { if (list.children.some(({data}) => data?.hProperties?.className === 'task-list-item')) list.data = {hProperties: {className: 'contains-task-list'}}; });
  stack(tree, rows);
  room(tree);
  if (kind === 'list') visit(tree, 'table', (table, index, parent) => {
    if (!rows.some(({node}) => table.children.includes(node))) return;
    parent.children.splice(index + 1, 0, part('p', {className: 'guide-all', dataAdded: ''}, text('You have everything of this section.')));
  });
  for (const {node, name} of rows) node.children[0].children[0].children.unshift(part('guide-tick', {name, label: `Have it: ${name}`}), text(' '));

  // Notes below the title.
  for (const {title, address} of stops(guide, page)) {
    top.push(added(box('danger', 'Stop', paragraph(strong(title), text('. Do not switch it on again before you have done what the entry says. '), link(address, 'Read what has changed')))));
  }
  if (stage && !stage.ready) top.push(added(box('warning', 'Not ready yet', paragraph(text(`${stage.state[0].toUpperCase()}${stage.state.slice(1).replace(/\.$/, '')}. You can read this chapter, but order nothing from it.`)))));
  if (page.safety_first) {
    const red = {type: 'root', children: [structuredClone(guide.about.red)]};
    convert(guide, guide.own, guide.own.manifest.pages.overview, red, () => {});
    top.push(part('guide-red', {}, ...red.children));
  }
  top.push(part(robot ? 'guide-go' : 'guide-progress'));
  if (robot) top.push(firstScreen(guide, page, tree));
  before(children[children.indexOf(title.node) + 1], ...top);

  if (robot) {
    const [file, name] = guide.own.manifest.stages.table.split('#'), stages = headings.find(({slug}) => slug === name).node, {start, end} = section(tree, stages);
    const table = children.slice(start, end).find(({type}) => type === 'table');
    children.splice(start, children.indexOf(table) - start + 1, part('guide-ladder'));
    const begin = guide.stages.find(({ready, chapters}) => ready && !chapters.length)?.begin, {contribute} = guide.own.manifest.help;
    before(second, added(
      paragraph(...begin ? [button(begin.address, begin.words), text(' ')] : [], button(`${guide.places[`${source.name}/${file}`].address}#${name}`, 'The stages and what they cost', 'button--outline')),
      part('ul', {className: 'guide-others'}, ...[
        [text('For a museum, a university or a company: '), link('/collaborate', 'write to us')],
        [text('You know robots, electronics or machine learning? '), ...contribute ? [link(`https://github.com/${source.repository}/blob/${source.commit}/${contribute}`, 'This is where hands are missing'), text('. ')] : [],
          text('We also need help with '), link('https://github.com/mesozoic-labs/mesozoic-labs', 'the programs that teach our robots to walk')],
        ...guide.toy ? [[text('With children: '), link(`/play/${guide.toy}`, 'play with the simulated robot')]] : [],
      ].map(words => part('li', {}, ...words)))));
  }
  if (kind === 'list') before(second, part('guide-list'));
  // The website shows the credit line in one place only.
  if (kind !== 'license') for (const quote of children.filter(node => node.type === 'blockquote' && words(node).startsWith(source.manifest.license.credit))) {
    children.splice(children.indexOf(quote), 1, added(paragraph(link(`${source.home}/license`, 'The line to copy stands on the page "License and credit"'), text('.'))));
  }
  if (page.archives) {
    const [archive] = page.archives, place = children.find(node => bold(node) === 'Download:');
    children.splice(children.indexOf(place), 1, added(box('info', 'Workshop files',
      paragraph(...page.archives.flatMap(({address}, i) => [button(`pathname://${address}`, page.archives.length > 1 ? `Download ${posix.basename(page.workshop[i])}` : 'Download all workshop files'), text(' ')])),
      paragraph(text(`ZIP, ${(page.archives.reduce((sum, {size}) => sum + size, 0) / 1e6).toFixed(1)} MB, version of ${readable(source.day)}. ${archive.parts === 1 ? 'One part' : `${archive.parts} kinds of parts`}, ${archive.files} (${archive.kinds}), sorted by how the parts are made. `),
        {type: 'inlineCode', value: 'READ-ME-FIRST.txt'}, text(' says material, thickness and number of pieces of each part.')))));
  }
  if (kind === 'safety') {
    const list = children.findLast(({data}) => data?.hProperties?.className === 'contains-task-list');
    if (list) children.splice(children.indexOf(list) + 1, 0, part('p', {className: 'guide-forgets', dataAdded: ''}, text('These ticks are not kept. Go through the list again before every session.')));
    end.push(part('guide-read'));
  }
  if (kind === 'changes') {
    before(second, part('guide-news'), ...guide.stages.filter(({source}) => source?.owner).map(({number, source}) =>
      added(paragraph(link(`${source.home}/changes`, `What has changed in stage ${number}, which this robot shares with the ${source.owner.name}`)))));
    for (const {node, slug} of headings) if (node.depth === 2) children.splice(children.indexOf(node) + 1, 0, part('guide-new', {name: slug}));
  }
  if (['chapter', 'list', 'safety', 'stages'].includes(kind)) end.push(part('div', {className: 'guide-help', dataAdded: ''},
    paragraph(link(ask(page), 'Something wrong or unclear?'), text(' '), link(`https://github.com/${source.repository}/issues?q=${encodeURIComponent(`is:issue in:title "${page.name}"`)}`, 'What others asked here')),
    paragraph(text('For both you need a free account on GitHub.'))));
  children.push(...end);
}

/**
 * What says "Stop" on this page. It has to reach everybody whom it can hurt: it stands on every page of the blocks that
 * it names, whichever robot they are read under, and on the pages about each robot that has one of these blocks.
 */
function stops({sources, stages}, page) {
  const mine = page.kind === 'license' ? [] : page.block ? stages.filter(({block}) => block === page.block) : stages;
  return Object.values(sources).flatMap(source => source.changes.filter(({urgent, blocks}) => urgent === 'Stop' && mine.some(stage => stage.source === source && blocks.includes(stage.block)))
    .map(({title, slug}) => ({title, address: `${source.home}/changes#${slug}`})));
}

/** Does an entry of the changes concern this page? Without links to chapters it concerns all chapters of its blocks. */
function concerns(guide, page, {blocks, pages}) {
  if (!page.block) return pages.includes(page.path) || ['overview', 'changes'].includes(page.kind) && guide.stages.some(({block}) => blocks.includes(block));
  const chapters = Object.values(page.source.manifest.blocks).flatMap(({chapters}) => chapters.map(({file}) => `${page.source.name}/${file}`));
  return pages.some(page => chapters.includes(page)) ? pages.includes(page.path) : blocks.includes(page.block);
}

/** The remark plugin. `report` gets everything that cannot be translated: the page, its line, the problem. `bare` looks for that only, and gives each picture to `picture`. */
function translate({guide, report, bare, picture}) {
  return (tree, file) => {
    const page = guide.pages.find(({path}) => file.path.split(/[\\/]/).join('/').endsWith(`${guide.id}/${path}`));
    const stop = (node, problem, dead) => report(page.source, page.file, node.position?.start.line ?? 1, problem, dead);
    plain(tree, String(file.value), stop);
    const ticks = outline(tree, page.kind === 'list'); // Their names come from the words of the source.
    convert(guide, page.source, page.file, tree, stop, picture && ((node, place, bytes) => picture(page.source, page.file, node.position.start.line, place, bytes)));
    if (!bare) complete(guide, page, tree, ticks);
  };
}

const SIGNS = {'&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>', '&amp;': '&'};
/**
 * Runs after Docusaurus has given the pictures their files and sizes: they get the component that opens them large. Their
 * words have become HTML on the way, and would be read aloud with every "&#39;".
 */
const enlarge = () => tree => visit(tree, 'mdxJsxTextElement', (node, index, parent) => {
  if (node.name !== 'img') return;
  if (parent.data?.hName !== 'guide-open') node.name = 'guide-picture';
  for (const attribute of node.attributes) if (attribute.name === 'alt') attribute.value = attribute.value.replace(/&(quot|#39|lt|gt|amp);/g, sign => SIGNS[sign]);
});

module.exports = {concerns, costs, count, enlarge, follow, translate};
