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
const {DESCRIPTION, NAME, nameOf} = require('./guide-manifest.cjs');

/** "Step 5. Spacers", "Step 16a. The adapter", "A1. Look at it", "Part A. Try it": what a reader can tick. "Later: Part B. The leg" too. */
const STEP = /^(?:Later:\s+)?(Step \d+[a-z]?|[A-Z]\d+|Part (?:[A-Z]|\d+))[.:]\s+(.+)$/;
/** What somebody writes who means a step. */
const ALMOST_STEP = /^(?:Later:\s*)?(?:step|part) (?:\d|[a-z]\b(?! ))/i;
/** With this heading a chapter ends. */
const CHECK = 'check-before-you-go-on';
/** How urgent a change is for somebody who has already ordered or built. */
const URGENT = ['Stop', 'Before you go on', 'If you like'];

const words = node => toString(node, {includeHtml: true}).replace(/<br\s*\/?>|<!--.*?-->/gis, ' ').replace(/\s+/g, ' ').trim();
const slug = text => createSlugger().slug(text);
const capital = text => text.replace(/^./, first => first.toUpperCase());
/** The bold words with which a paragraph begins. */
const bold = node => node?.type === 'paragraph' && node.children[0]?.type === 'strong' ? words(node.children[0]) : '';
const after = (node, sign) => words(node).slice(sign.length).trim();
/** The first sentence, as a search engine shows it: without the numbers of our decisions, and cut between two words if it is long. */
function short(text) {
  const all = text.replace(/\s*\(D\d+(?:, D\d+)*\)/g, ''), sentence = capital(all.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? all);
  return sentence.length > DESCRIPTION ? sentence.slice(0, DESCRIPTION - 1).replace(/[\s,;:]+\S*$/, '…') : sentence;
}

/** Where the text below a heading begins and ends among the children of the page. */
function section({children}, heading) {
  const start = children.indexOf(heading) + 1, length = children.slice(start).findIndex(node => node.type === 'heading' && node.depth <= heading.depth);
  return {start, end: length < 0 ? children.length : start + length};
}

/**
 * The headings of a page with their addresses, and everything that a reader can tick. Every tick has a name that stays
 * when the text changes: a step its words without the number, a row of an order list its first ID, and a line with a
 * box its heading and eight digits made of its words.
 *
 * `later`: a heading that begins with "Later:", and everything below it, is for another day.
 */
function outline(tree, isList = false) {
  const slugs = createSlugger(), headings = [], boxes = [], rows = [];
  let since = 0; // The depth of the heading that began with "Later:".
  visit(tree, node => {
    if (node.type === 'heading') {
      const text = words(node), [, label, name] = text.match(STEP) ?? [];
      if (node.depth <= since) since = 0;
      if (/^Later:\s/.test(text)) since ||= node.depth;
      headings.push({node, text, slug: slugs.slug(text), depth: node.depth, label, name: name && slug(name), later: since > 0});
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
  const check = boxes.filter(({heading}) => heading?.slug === CHECK), today = steps.filter(({later}) => !later);
  const later = [...new Set([...steps.filter(({later}) => later).map(({name}) => name), ...boxes.filter(({heading}) => heading?.later).map(({name}) => name.split(':')[0])])];
  return {headings, steps, today, later, boxes, rows, needs: (check.length ? check : today).map(({name}) => name)}; // Then a chapter is done.
}

/** The facts about the robot in its overview, as parts of this tree. */
function about({children}, wrong) {
  const find = sign => children.find(node => bold(node).startsWith(sign)) ?? void wrong(`The website needs a paragraph that begins with "**${sign}".`);
  const second = children.findIndex(({type, depth}) => type === 'heading' && depth > 1), red = children.filter(node => node.type === 'blockquote' && words(node).startsWith('[!CAUTION]'));
  const holder = children.slice(0, second < 0 ? undefined : second).find(({type, children}) => type === 'paragraph' && children.some(({type}) => type === 'image'));
  if (red.length !== 1) wrong('The website needs one red box, [!CAUTION], that says who should not do this.', red[1]);
  if (!holder) wrong('The website needs a picture of the robot before the first section.');
  // Words in italics right below the picture say what is true in it. They stay with it.
  const next = children[children.indexOf(holder) + 1], caption = holder && next?.type === 'paragraph' && next.children.length === 1 && next.children[0].type === 'emphasis' ? next : undefined;
  return {holder, caption, picture: holder?.children.find(({type}) => type === 'image'), what: find('What it is going to be:'), status: find('Status, '), may: find('You may '), red: red[0]};
}

/** The entries of a page of changes, the newest first. The last one is the day on which the list began. */
function changes(source, {tree, headings, text}, wrong) {
  const entries = headings.filter(({depth}) => depth === 2), used = [];
  if (!entries.length) wrong('A page of changes needs the day on which it began.');
  const found = entries.map(({node, text, slug}, i) => {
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
    used.push(lines['Urgent?']?.position.start.line);
    return {slug, title: text, urgent, blocks, pages};
  });
  // An entry that counts for nothing could hide a "Stop". Only the comment above the list may hold one, as an example.
  const above = tree.children.slice(0, tree.children.indexOf(entries[0]?.node)).find(({type}) => type === 'html')?.position;
  const lost = text.split('\n').flatMap((words, i) => /^\s*([-*+]\s+[*_]*|[*_]+)urgent\b/i.test(words) && !used.includes(i + 1) ? {words, line: i + 1} : []);
  const example = lost.filter(({line}) => above && line >= above.start.line && line <= above.end.line);
  for (const start of lost) if (example.length !== 1 || start !== example[0] || /\bstop\b/i.test(start.words)) {
    wrong('This line belongs to no entry, so nobody would be told. An entry begins with "## 14 Mar 2027: ", outside of a comment, and has one such line.', {position: {start}});
  }
  return found;
}

/** Reads all pages of a guide and gives each of them, each stage and the robot what the website says about them. */
function readWords(guide, say) {
  const read = (source, file, isList) => {
    const text = source.read(file).toString().replace(/\r\n/g, '\n'), tree = unified().use(remarkParse).use(remarkGfm).parse(text);
    return {tree, text, ...outline(tree, isList), wrong: (problem, node) => say(source, file, node?.position.start.line ?? 1, problem)};
  };
  const heading = (source, place) => {
    const [file, name] = place.split('#'), page = guide.pages.find(page => page.source === source && page.file === file);
    const found = name ? page?.headings.find(({slug}) => slug === name) : page?.headings[0];
    return found ? {address: page.address + (name ? '#' + name : ''), words: found.text} : void source.complain(place, `${place}: no such heading.`);
  };

  /** What a further motor goes through once more, as places that a reader ticks. */
  const again = ({block, source, again: {what, begin, chapters}}) => {
    const find = place => { const [file, name] = place.split('#'); return {name, page: guide.pages.find(page => page.source === source && page.file === file && page.block === block)}; };
    for (const place of [begin, ...chapters]) if (!find(place).page) source.complain(place, `${place} is in no chapter of ${block}.`);
    if (!chapters.length) source.complain('again', '"again" needs one chapter or more.');
    const start = heading(source, begin);
    return {what, begin: start && {...start, words: `${find(begin).page?.title}, "${start.words}"`}, places: chapters.map(place => {
      const {name, page} = find(place), step = page?.steps.find(({slug}) => slug === name);
      if (page && name && !step) source.complain(place, `${place} has no box to tick. "again" needs a step that is not for later, or a chapter without #.`);
      return {chapter: page?.name, step: step?.name, address: page?.address + (name ? `#${name}` : ''), words: page?.title + (step ? `, ${step.label.replace(/^(Step|Part)/, word => word.toLowerCase())}` : '')};
    })};
  };

  for (const page of guide.pages) {
    const {tree, headings, today, later, needs, rows, wrong} = read(page.source, page.file, page.kind === 'list'), paragraphs = tree.children.filter(({type}) => type === 'paragraph');
    const end = 'What you will have at the end:', goal = paragraphs.find(node => bold(node).startsWith(end));
    if (headings[0]?.depth !== 1) wrong('A page needs a title at the top, with one #.');
    Object.assign(page, {headings, needs, title: headings[0]?.text ?? page.file, rows: rows.map(({name}) => name),
      steps: today.map(({name, label, slug}) => ({name, label, slug})), later,
      description: page.source.manifest.about?.[page.name] ?? short(goal ? after(goal, end) : words(paragraphs.find(node => words(node) && !node.children.every(({type}) => type === 'image')) ?? []))});
    for (const {node, text, label} of headings) if (!label && ALMOST_STEP.test(text)) wrong(`"${text}" gets no box to tick. A step begins like "Step 5. Spacers" or "Part A. Try it".`, node);
    for (const {node, name} of rows) if (!name) wrong('This row has no ID in its second cell. The website keeps the tick of a row under its ID.', node);
    if (page.workshop && !paragraphs.some(node => bold(node) === 'Download:')) wrong('The website puts the workshop files in the place of a paragraph that begins with "**Download:**".');
    if (page.kind !== 'overview') continue;

    const {picture, caption, what, status, may, red} = about(tree, wrong), sentence = what && after(what, 'What it is going to be:');
    if (sentence && !page.source.manifest.about?.overview) page.description = short(sentence);
    guide.about = {picture: picture && posix.join(posix.dirname(page.file), decodeURIComponent(picture.url)), alt: picture?.alt, caption: caption && words(caption),
      what: sentence && capital(sentence.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? sentence), status: status && bold(status),
      warning: red && words(red.children.flatMap(({children = []}) => children).find(({type}) => type === 'strong') ?? red).replace('[!CAUTION]', '').trim(), red, may};
    const place = headings.find(({slug}) => slug === guide.own.manifest.stages.table.split('#')[1]), {start, end: stop} = place ? section(tree, place.node) : {};
    const table = place && tree.children.slice(start, stop).find(({type}) => type === 'table');
    if (!table) guide.own.complain('table', `${guide.own.manifest.stages.table} has no table for the stages.`);
    // The ladder stands in the place of this table and takes the state of a stage from the data. Its links stand only here.
    for (const stage of guide.stages) visit({type: 'root', children: table?.children.find(row => words(row).startsWith(`${stage.number}. `))?.children.slice(1) ?? []}, 'link', link => {
      if (stage.state?.includes(words(link))) (stage.links ??= []).push({words: words(link), url: link.url, file: page.file});
      else wrong(`The website shows the state of stage ${stage.number} from ${guide.own.manifest.stages.data}. "${words(link)}" is not in it, so this link would be lost.`, link);
    });
  }

  for (const stage of guide.stages) {
    const {manifest} = guide.own;
    if (stage.again) stage.again = again(stage);
    if (stage.before) stage.before = heading(guide.own, stage.before);
    if (stage.begin) stage.begin = heading(guide.own, stage.begin);
    else if (stage.chapters.every(({coming}) => coming)) stage.begin = heading(guide.own, `${manifest.pages.stages}#${slug(`${stage.number}. ${stage.name}`)}`);
  }
  for (const source of Object.values(guide.sources)) {
    const page = read(source, source.manifest.pages.changes);
    source.changes = changes(source, page, page.wrong);
    // Names that have changed take the ticks of a reader along, and for a chapter its address too.
    const chapters = Object.values(source.manifest.blocks).flatMap(({chapters}) => chapters.filter(({file}) => file).map(nameOf));
    for (const [old, now] of Object.entries(source.manifest.renamed ?? {})) {
      const [chapter, step] = (now ?? '').split('#'), page = guide.pages.find(page => page.source === source && page.name === chapter);
      const there = page ? [...page.steps.map(({name}) => name), ...page.later, ...page.headings.map(({slug}) => slug), ...page.rows] : [step];
      if (!NAME.test(old.split('#')[0]) || /\s/.test(old)) source.complain(old, `"${old}" is no old name of a chapter, or of a step like "chapter#step".`);
      if (chapters.includes(old)) source.complain(`${old}: ${now}`, `${old} is a chapter. Its address cannot lead to another one.`);
      if (now && (!chapters.includes(chapter) || old.includes('#') !== now.includes('#') || step && !there.includes(step))) source.complain(`${old}: ${now}`, `${now} is no ${old.includes('#') ? 'step' : 'chapter'}.`);
    }
  }
  return guide;
}

module.exports = {CHECK, URGENT, about, after, bold, capital, changes, outline, readWords, section, slug, words};
