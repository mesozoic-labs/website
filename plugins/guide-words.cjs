// Finds in the words of a guide what the website shows in other places too: titles, steps, the facts about the robot
// and the entries of its changes. None of it is typed on the website. Whatever is missing is said with file and line.
const {createHash} = require('node:crypto');
const {posix} = require('node:path');
const {createSlugger} = require('@docusaurus/utils');
const {toString} = require('mdast-util-to-string');
const {unified} = require('unified');
const {visit} = require('unist-util-visit');
const remarkGfm = require('remark-gfm').default;
const remarkParse = require('remark-parse').default;

/** "Step 5. Spacers", "Step 16a. The adapter", "A1. Look at it", "Part A. Try it": what a reader can tick. */
const STEP = /^(Step \d+[a-z]?|[A-Z]\d+|Part (?:[A-Z]|\d+))[.:]\s+(.+)$/;
/** With this heading a chapter ends. */
const CHECK = 'check-before-you-go-on';
/** How urgent a change is for somebody who has already ordered or built. */
const URGENT = ['Stop', 'Before you go on', 'If you like'];

const words = node => toString(node, {includeHtml: false}).replace(/\s+/g, ' ').trim();
const slug = text => createSlugger().slug(text);
const capital = text => text.replace(/^./, first => first.toUpperCase());
/** The bold words with which a paragraph begins. */
const bold = node => node?.type === 'paragraph' && node.children[0]?.type === 'strong' ? words(node.children[0]) : '';
const after = (node, sign) => words(node).slice(sign.length).trim();

/** Where the text below a heading begins and ends among the children of the page. */
function section({children}, heading) {
  const start = children.indexOf(heading) + 1, length = children.slice(start).findIndex(node => node.type === 'heading' && node.depth <= heading.depth);
  return {start, end: length < 0 ? children.length : start + length};
}

/**
 * The headings of a page with their addresses, and everything that a reader can tick. Every tick has a name that stays
 * when the text changes: a step its words without the number, a row of an order list its first ID, and a line with a
 * box its heading and eight digits made of its words.
 */
function outline(tree, isList = false) {
  const slugs = createSlugger(), headings = [], boxes = [], rows = [];
  visit(tree, node => {
    if (node.type === 'heading') {
      const text = words(node), [, label, name] = text.match(STEP) ?? [];
      headings.push({node, text, slug: slugs.slug(text), depth: node.depth, label, name: name && slug(name)});
    } else if (node.type === 'listItem' && node.checked != null) boxes.push({node, heading: headings.at(-1)});
    else if (isList && node.type === 'table' && words(node.children[0].children[0]) === 'Order') {
      for (const row of node.children.slice(1)) rows.push({node: row, name: row.children[1]?.children.find(({type}) => type === 'inlineCode')?.value});
    }
  });
  const steps = headings.filter(({label, depth}, i) => {
    const rest = headings.slice(i + 1), length = rest.findIndex(other => other.depth <= depth);
    return label && !rest.slice(0, length < 0 ? undefined : length).some(inner => inner.label); // Its parts are the steps.
  });
  for (const box of boxes) { // A tick without a heading of its own would move whenever the text around it does.
    const digits = createHash('sha256').update(words(box.node.children[0] ?? box.node).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')).digest('hex').slice(0, 8);
    box.name = `${steps.includes(box.heading) ? box.heading.name : box.heading?.slug}:${digits}`;
  }
  const check = boxes.filter(({heading}) => heading?.slug === CHECK);
  return {headings, steps, boxes, rows, needs: (check.length ? check : steps).map(({name}) => name)}; // Then a chapter is done.
}

/** The facts about the robot in its overview, as parts of this tree. */
function about({children}, wrong) {
  const find = sign => children.find(node => bold(node).startsWith(sign)) ?? void wrong(`The website needs a paragraph that begins with "**${sign}".`);
  const second = children.findIndex(({type, depth}) => type === 'heading' && depth > 1), red = children.filter(node => node.type === 'blockquote' && words(node).startsWith('[!CAUTION]'));
  const holder = children.slice(0, second < 0 ? undefined : second).find(({type, children}) => type === 'paragraph' && children.some(({type}) => type === 'image'));
  if (red.length !== 1) wrong('The website needs one red box, [!CAUTION], that says who should not do this.', red[1]);
  if (!holder) wrong('The website needs a picture of the robot before the first section.');
  return {holder, picture: holder?.children.find(({type}) => type === 'image'), what: find('What it is going to be:'), status: find('Status, '), may: find('You may '), red: red[0]};
}

/** The entries of a page of changes, the newest first. The last one is the day on which the list began. */
function changes(source, {tree, headings}, wrong) {
  const entries = headings.filter(({depth}) => depth === 2);
  if (!entries.length) wrong('A page of changes needs the day on which it began.');
  return entries.map(({node, text, slug}, i) => {
    if (!/^\d{1,2} [A-Z][a-z]{2} \d{4}: ./.test(text)) wrong('An entry begins with its day, like "14 Mar 2027: the face plate has two more holes".', node);
    if (i === entries.length - 1) return {slug, title: text, blocks: [], pages: []};
    const {start, end} = section(tree, node), lines = {}, blocks = [], pages = [];
    visit({type: 'root', children: tree.children.slice(start, end)}, 'paragraph', line => { lines[bold(line)] ??= line; });
    if (lines['Concerns:']) visit(lines['Concerns:'], ({type, value, url}) => {
      if (type === 'inlineCode' && Object.hasOwn(source.manifest.blocks, value)) blocks.push(value);
      if (type === 'link' && !/^[a-z]+:/i.test(url)) pages.push(`${source.name}/${posix.join(posix.dirname(source.manifest.pages.changes), decodeURIComponent(url.replace(/[?#].*$/, '')))}`);
    });
    const urgent = lines['Urgent?'] && URGENT.find(word => after(lines['Urgent?'], 'Urgent?').startsWith(word));
    if (!blocks.length) wrong(`This entry needs a line "**Concerns:**" with one of the blocks ${Object.keys(source.manifest.blocks).join(', ')}.`, node);
    if (!urgent) wrong(`This entry needs a line "**Urgent?**" with ${URGENT.join(', ')}.`, node);
    return {slug, title: text, urgent, blocks, pages};
  });
}

/** Reads all pages of a guide and gives each of them, each stage and the robot what the website says about them. */
function readWords(guide, say) {
  const read = (source, file, isList) => {
    const tree = unified().use(remarkParse).use(remarkGfm).parse(source.read(file).toString().replace(/\r\n/g, '\n'));
    return {tree, ...outline(tree, isList), wrong: (problem, node) => say(source, file, node?.position.start.line ?? 1, problem)};
  };
  const heading = (source, place) => {
    const [file, name] = place.split('#'), page = guide.pages.find(page => page.source === source && page.file === file);
    const found = name ? page?.headings.find(({slug}) => slug === name) : page?.headings[0];
    return found ? {address: page.address + (name ? '#' + name : ''), words: found.text} : void source.complain(place, `${place}: no such heading.`);
  };

  for (const page of guide.pages) {
    const {tree, headings, steps, needs, rows, wrong} = read(page.source, page.file, page.kind === 'list'), paragraphs = tree.children.filter(({type}) => type === 'paragraph');
    const end = 'What you will have at the end:', goal = paragraphs.find(node => bold(node).startsWith(end));
    if (headings[0]?.depth !== 1) wrong('A page needs a title at the top, with one #.');
    Object.assign(page, {headings, needs, title: headings[0]?.text ?? page.file, rows: rows.map(({name}) => name),
      steps: steps.map(({name, label, slug}) => ({name, label, slug})),
      description: capital(goal ? after(goal, end) : words(paragraphs.find(node => words(node) && !node.children.every(({type}) => type === 'image')) ?? []))});
    for (const {node, name} of rows) if (!name) wrong('This row has no ID in its second cell. The website keeps the tick of a row under its ID.', node);
    if (page.workshop && !paragraphs.some(node => bold(node) === 'Download:')) wrong('The website puts the workshop files in the place of a paragraph that begins with "**Download:**".');
    if (page.kind !== 'overview') continue;

    const {picture, what, status, may, red} = about(tree, wrong), sentence = what && after(what, 'What it is going to be:');
    if (sentence) page.description = capital(sentence);
    guide.about = {picture: picture && posix.join(posix.dirname(page.file), decodeURIComponent(picture.url)), alt: picture?.alt,
      what: sentence && capital(sentence.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? sentence), status: status && bold(status),
      warning: red && words(red.children.flatMap(({children = []}) => children).find(({type}) => type === 'strong') ?? red).replace('[!CAUTION]', '').trim(), red, may};
    const table = headings.find(({slug}) => slug === guide.own.manifest.stages.table.split('#')[1]), {start, end: stop} = table ? section(tree, table.node) : {};
    if (!table || !tree.children.slice(start, stop).some(({type}) => type === 'table')) guide.own.complain('table', `${guide.own.manifest.stages.table} has no table for the stages.`);
  }

  for (const stage of guide.stages) {
    const {manifest} = guide.own;
    if (stage.before) stage.before = heading(guide.own, stage.before);
    if (stage.begin) stage.begin = heading(guide.own, stage.begin);
    else if (stage.chapters.every(({coming}) => coming)) stage.begin = heading(guide.own, `${manifest.pages.stages}#${slug(`${stage.number}. ${stage.name}`)}`);
  }
  for (const source of Object.values(guide.sources)) {
    const page = read(source, source.manifest.pages.changes);
    source.changes = changes(source, page, page.wrong);
  }
  return guide;
}

module.exports = {CHECK, about, after, bold, capital, outline, readWords, section, slug, words};
