// How the pages of a guide come about: from the words of a robot's repository to what the website shows.
import {after, test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import React, {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import * as jsx from 'react/jsx-runtime';
import remarkDirective from 'remark-directive';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import {unified} from 'unified';
import * as rules from '../src/components/GuidePage/ticks.ts';
import {load} from './load-typescript.mjs';
import {git, makeClones, take} from './make-guides.mjs';

const folder = process.env.GUIDES_FROM = mkdtempSync(join(tmpdir(), 'pages-'));
after(() => rmSync(folder, {recursive: true, force: true}));
makeClones(folder);
for (const id of ['test-trike', 'test-rex', 'test-head']) assert.equal(take(folder, id).code, 0);

const plugins = createRequire(new URL('../plugins/x.cjs', import.meta.url));
const {apart, factsOf, menu, readGuide, redirects} = plugins('./build-guides.cjs'), {readList} = plugins('./guide-manifest.cjs');
const {enlarge, translate} = plugins('./guide-translate.cjs'), {outline} = plugins('./guide-words.cjs'), list = readList();
const [trike, rex, head] = list.robots.filter(({repository}) => repository).map(robot => readGuide(robot, list));
const commit = git(join(folder, 'repos/test-trike'), 'rev-parse', 'HEAD'), GITHUB = `https://github.com/mesozoic-labs/test-trike/blob/${commit}`;

const TAGS = {paragraph: 'p', strong: 'b', list: 'ul', listItem: 'li', link: 'a', table: 'table', tableRow: 'tr', tableCell: 'td', image: 'img', inlineCode: 'code'};
/** The tree of a page as short HTML. */
function html({type, value, depth, name, url, attributes, data, children = []}) {
  if (type === 'text') return value;
  if (type === 'root') return children.map(html).join('\n');
  const tag = data?.hName ?? (depth ? `h${depth}` : name ?? TAGS[type] ?? type), {className, ...more} = {...url && {url}, ...attributes, ...data?.hProperties};
  return `<${[tag, ...Object.entries({...className && {className}, ...more}).map(([key, value]) => value === '' ? key : `${key}="${value}"`)].join(' ')}>${value ?? children.map(html).join('')}</${tag}>`;
}
/** A page of a guide on the website. */
function show(guide, name) {
  const page = guide.pages.find(page => page.name === name), text = page.source.read(page.file).toString();
  const report = (source, file, line, problem) => assert.fail(`${file}:${line}: ${problem}`), read = unified().use(remarkParse).use(remarkGfm).use(remarkDirective);
  const tree = read.parse(text);
  translate({guide, report})(tree, {path: join(guide.folder, page.path), value: text});
  return html(tree);
}
/** Every piece has to stand in the text, one after the other. */
function inOrder(text, ...pieces) {
  let place = 0;
  for (const piece of pieces) {
    const at = text.indexOf(piece, place);
    assert.ok(at >= 0, `${piece}\nhas to stand ${place ? 'behind the piece before it ' : ''}in\n${text}`);
    place = at + piece.length;
  }
}

test('what a reader can tick gets a name from its words', () => {
  const names = text => outline(unified().use(remarkParse).use(remarkGfm).parse(text)).steps.map(({label, name, slug}) => [label, name, slug]);
  // docs/check_site.py in the robot's repository has the same three.
  assert.deepEqual(names("## Step 05. The coil's line\n## F3. The test of the day\n## Part D: See the leg move"), [
    ['Step 05', 'the-coils-line', 'step-05-the-coils-line'], ['F3', 'the-test-of-the-day', 'f3-the-test-of-the-day'], ['Part D', 'see-the-leg-move', 'part-d-see-the-leg-move']]);
  assert.deepEqual(names('## Part A. Try it\n### A1. On\n### A2. Off\n## Part B. Look\n## 5.1. Not a step\n## Step one'), [['A1', 'on', 'a1-on'], ['A2', 'off', 'a2-off'], ['Part B', 'look', 'part-b-look']]);
  const tick = words => outline(unified().use(remarkParse).use(remarkGfm).parse(`## Check before you go on\n\n- [ ] ${words}`)).needs[0];
  assert.match(tick('The light is **off**'), /^check-before-you-go-on:[0-9a-f]{8}$/);
  assert.equal(tick('The light is **off**'), tick('The light is off.'), 'Signs and bold letters do not count');
  assert.notEqual(tick('The light is off'), tick('The light is on'));
});

test('what stands below "Later:" is for another day', () => {
  const read = text => { const {steps, today, later, needs} = outline(unified().use(remarkParse).use(remarkGfm).parse(text)); return [steps.map(({label}) => label), today.map(({label}) => label), later, needs.map(need => need.split(':')[0])]; };
  assert.deepEqual(read('## A1. On\n## Later: the leg\n### A2. Off\n- [ ] Off\n#### Why\n- [ ] Read\n### A3. Again\n## A4. Out'), [['A1', 'A2', 'A3', 'A4'], ['A1', 'A4'], ['off', 'again', 'why'], ['on', 'out']], 'Everything below it, up to the next heading that is as large');
  assert.deepEqual(read('## Part A. Try it\n## Check before you go on\n- [ ] Ready\n## Later: Part B. ROS 2\n- [ ] It runs'), [['Part A', 'Part B'], ['Part A'], ['ros-2'], ['check-before-you-go-on']]);
  assert.deepEqual(outline(unified().use(remarkParse).parse('## Later: Part B. ROS 2')).steps.map(({name, slug}) => [name, slug]), [['ros-2', 'later-part-b-ros-2']], 'A step keeps its ticks when it moves there');
  const facts = factsOf(trike, trike.pages.find(({name}) => name === 'build-the-rig'));
  assert.deepEqual([facts.steps.map(({label}) => label), facts.later, factsOf(trike, trike.pages[0]).stages[1].chapters.at(-1).later], [['Step 1', 'Step 05', 'A1', 'A2'], ['the-adapter'], ['the-adapter']]);
});

test('links lead to the website where it has the page, and else to GitHub at the same commit', () => {
  const page = show(trike, 'decide'), order = show(trike, 'order');
  inOrder(page, '<a url="/workshop/test-trike/safety">Safety</a>', '<a url="/workshop/test-trike/rig-parts#motors">the order list</a>', ' and what comes later<span dataAdded> (not written yet)</span>. It begins in chapter 10.');
  inOrder(show(trike, 'wire-the-leg'), 'The bolts come later (chapter 10<span dataAdded>, not written yet</span>).');
  inOrder(order, '<a url="pathname:///workshop/test-trike/files/test-trike/machine/rig/TK-R-101_plate.pdf">the drawing</a>',
    '<a url="pathname:///workshop/test-trike/files/test-trike/machine/rig/TK-R-101_plate.dxf" download target="_self">for the laser</a>', `<a url="${GITHUB}/machine/rig">machine/rig</a>`);
  const strange = show(rex, 'two-legs'), own = `https://github.com/mesozoic-labs/test-rex/blob/${rex.own.commit}`;
  inOrder(strange, `<a url="${own}/docs/guide/images">folder</a>`, `<a url="${own}/SAFETY.md?plain=1#L3">line</a>`, '<guide-open><img url="images/clear.svg"></img></guide-open>',
    `<a url="https://github.com/mesozoic-labs/test-rex/tree/${rex.own.commit}">everything</a>`, ', walk<span dataAdded> (not written yet)</span></td>');
});

test('GitHub\'s Markdown looks on the website as it does there', () => {
  const page = show(rex, 'two-legs');
  assert.ok(!page.includes('made by a program'), 'Comments vanish');
  inOrder(page, '<guide-title>10. Größe', '<warning title="Warning"><p>More than 3 N·m', '<danger title="Caution"><p><b>The motor breaks fingers.</b>',
    '<blockquote><p>A usual quote stays a quote. [!NOTE] in the middle is only text.', '{like these} and a < b stay as they are. So does K1:A1, 12:30, U2:OUT and see:this. Type <code className="guide-typed">setup-drive</code> for the <code>RMD-X4</code>.',
    '<ul className="contains-task-list"><li className="task-list-item"><p><guide-tick name="python--m-bench-find---port-port:', ':wrench: H₂O');
});

test('a picture opens on the page, with its own words, also from a link', () => {
  const picture = (alt, up) => ({type: 'guidePart', data: {hName: up}, children: [{type: 'mdxJsxTextElement', name: 'img', attributes: [{name: 'alt', value: alt}, {name: 'width', value: '40'}], children: []}]});
  // Docusaurus writes the words of a picture as HTML.
  const [step, link] = [picture('The motor&#39;s plug &amp; &lt;lead&gt;, &quot;off&quot;. &amp;#39;', 'p'), picture('48 V', 'guide-open')];
  enlarge()({type: 'root', children: [step, link]});
  assert.deepEqual([step, link].map(({children: [{name, attributes}]}) => [name, ...attributes.map(({value}) => value)]), [['guide-picture', 'The motor\'s plug & <lead>, "off". &#39;', '40'], ['img', '48 V', '40']]);
});

test('paper has room for what somebody measures', () => {
  const page = show(trike, 'build-the-rig');
  inOrder(page, '<tr><td>Measure</td><td>Right</td><td className="guide-paper" dataAdded>You read</td><td>If not</td></tr>', '<td>0 V</td><td className="guide-paper" dataAdded></td><td>off, and ask</td>');
  assert.ok(!show(trike, 'rig-parts').includes('guide-paper'), 'Only where the source says what is right');
});

test('steps, boxes and rows can be ticked', () => {
  const page = show(trike, 'build-the-rig');
  inOrder(page, '<guide-heading as="h2" name="plate">Step 1. Plate</guide-heading>', '<guide-tick name="plate:', '>The plate is flat</guide-tick>', 'Words inside step 1.',
    '<guide-step name="plate" label="Step 1" help="https://github.com/mesozoic-labs/test-trike/issues/new?template=help.yml&title=build-the-rig%2C%20step%201%3A%20&where=motor-rig%2C%20build-the-rig%2C%20step%201&version=',
    '<guide-heading as="h2" name="the-coils-line">Step 05. The coil', '<h2>Part A. Try it</h2>', '<guide-heading as="h3" name="the-test-of-the-day">A1. The test of the day', 'name="the-test-of-the-day" label="A1"', '>A2: Turn it off', '<h2>Check before you go on</h2>');
  inOrder(page, '<h2>Later: another motor</h2>', '<guide-heading as="h3" name="the-adapter">Step 6. The adapter', 'name="the-adapter" label="Step 6"');
  assert.equal(page.match(/<guide-step /g).length, 5);
  inOrder(page, '<div className="guide-help" dataAdded><p><a url="https://github.com/mesozoic-labs/test-trike/issues/new?', '>Something wrong or unclear?</a>', '>What others asked here</a>');

  const rows = show(trike, 'rig-parts');
  inOrder(rows, '<guide-list></guide-list>\n<h2>What it costs</h2>\n<table><tr><td>Kind</td>', '<h2>Motors</h2>\n<table className="guide-stack" role="table">', '<td role="cell" dataLabel="Order"><div><guide-tick name="RMD-X4" label="Have it: RMD-X4"></guide-tick> <b>1</b></div>',
    '<p className="guide-all" dataAdded>You have everything of this section.</p>', '<h2>Screws</h2>', 'name="M3x12" label="Have it: M3x12"', '<td role="cell" dataLabel="Price for all"><div>$5</div>', '<td className="guide-empty" role="cell" dataLabel="Price for all"><div></div>', '>You have everything of this section.');
  const safety = show(trike, 'safety');
  inOrder(safety, 'Nobody touches the motor', '<p className="guide-forgets" dataAdded>These ticks are not kept.', '<guide-read></guide-read>');
});

test('a chapter begins with what a reader has to know before anything else', () => {
  const page = show(trike, 'build-the-rig');
  inOrder(page, '</guide-title>', '<danger title="Stop"><p><b>14 Mar 2027: the clamp needs another resistor</b>. Do not switch it on again before you have done what the entry says. <a url="/workshop/test-trike/changes#14-mar-2027-the-clamp-needs-another-resistor">',
    '<guide-red><danger title="Caution"><p><b>Not a toy.</b> Read <a url="/workshop/test-trike/safety#fingers">Safety</a> and <a url="/workshop/test-trike#the-stages">the stages</a>', '<guide-progress></guide-progress>', 'December 2026: written.');
  assert.ok(!show(trike, 'decide').includes('guide-red'), 'Nothing can hurt anybody here');
  inOrder(show(trike, 'wire-the-leg'), '<warning title="Not ready yet"><p>In design: it is made lighter. You can read this chapter, but order nothing from it.');
  inOrder(show(trike, 'order'), '<info title="Workshop files"><p><a className="button button--primary" url="pathname:///workshop/test-trike/files/test-trike-motor-rig-2027-03-14-', ' download target="_self">Download all workshop files</a>', 'version of 14 Mar 2027. 2 kinds of parts, 3 files (DXF, PDF), sorted by how the parts are made.');
  assert.ok(!show(trike, 'order').includes('click the arrow'));
});

test('a "Stop" stands wherever somebody can be whom it concerns', () => {
  const shows = guide => guide.pages.filter(({name}) => /<danger title="Stop">/.test(show(guide, name))).map(({name}) => name);
  assert.deepEqual(shows(trike), ['overview', 'safety', 'stages', 'changes', 'decide', 'rig-parts', 'order', 'build-the-rig'], 'Every page of the block, not only the chapter to which the entry links. The license and the leg have nothing to do with it');
  assert.deepEqual(shows(rex), ['overview', 'safety', 'stages', 'changes', 'decide', 'rig-parts', 'order', 'build-the-rig'], 'And every page of each other robot that uses the block');
  assert.deepEqual(shows(head), []);
  for (const guide of [trike, rex]) inOrder(show(guide, 'overview'), '<danger title="Stop">', '<a url="/workshop/test-trike/changes#14-mar-2027-the-clamp-needs-another-resistor">Read what has changed</a>', '<guide-go></guide-go>');
});

test('the lists of changes say whose they are', () => {
  const lists = (guide, name) => Object.entries(factsOf(guide, guide.pages.find(page => page.name === name)).blocks).filter(([, {entries}]) => entries).map(([block, {address, owner}]) => [block, address, owner]);
  assert.deepEqual(lists(trike, 'overview'), [['motor-rig', '/workshop/test-trike/changes', undefined], ['first-leg', '/workshop/test-trike/changes', undefined], ['robot/test-trike', '/workshop/test-trike/changes', undefined]]);
  assert.deepEqual(lists(rex, 'overview'), [['motor-rig', '/workshop/test-trike/changes', 'Test trike'], ['two-legs', '/workshop/test-rex/changes', undefined], ['robot/test-rex', '/workshop/test-rex/changes', undefined]]);
  assert.deepEqual(lists(rex, 'decide'), [['motor-rig', '/workshop/test-trike/changes', 'Test trike'], ['robot/test-rex', '/workshop/test-rex/changes', undefined]]);
});

test('a page knows what a further motor goes through once more', () => {
  const again = {what: 'motor', begin: {address: '/workshop/test-trike/build-the-rig#later-another-motor', words: '3. Build the rig, "Later: another motor"'}, places: [
    {chapter: 'build-the-rig', step: 'the-test-of-the-day', address: '/workshop/test-trike/build-the-rig#a1-the-test-of-the-day', words: '3. Build the rig, A1'},
    {chapter: 'order', step: undefined, address: '/workshop/test-trike/order', words: '2. Order the made parts'}]};
  const facts = name => factsOf(trike, trike.pages.find(page => page.name === name));
  assert.deepEqual([facts('order').again, facts('build-the-rig').again, facts('overview').stages[1].again], [again, again, again]);
  assert.ok(!('again' in facts('decide')) && !('again' in facts('wire-the-leg')));
  assert.equal(factsOf(rex, rex.pages.find(({name}) => name === 'order')).again.begin.address, '/workshop/test-rex/build-the-rig#later-another-motor', 'Everybody stays with their own robot');
});

test('the page of a robot answers first what everybody asks', () => {
  const page = show(trike, 'overview');
  inOrder(page, '<guide-go></guide-go>', '<div className="guide-first"><p><img url="../images/robot.png">', '<p className="guide-caption">The flower is real,', '<p><b>What it is going to be:</b> a robot of 1.2 m, that walks.', '<dt>How far it is</dt><dd><p>Status, December 2026: drawn. Nobody has built it.</p></dd>',
    '<dt>Safety</dt><dd><p className="guide-warning"><b>Not a toy.</b> <a url="/workshop/test-trike/safety">Read this before you buy anything</a>.</p></dd>',
    '<dt>What it costs</dt><dd><p className="guide-cost"><b>$2,800</b> Stage 1. Motor rig, $2,300\u00a0to\u00a0$4,800</p><p className="guide-cost"><b>$15,800</b> All stages together, $12,300\u00a0to\u00a0$25,800</p>', '<dt>Who may use it</dt><dd><p><b>You may build it and sell it,</b>',
    'These pages lead you', '<a className="button button--primary" url="/workshop/test-trike#play-first">Play first</a>', '<a className="button button--primary button--outline" url="/workshop/test-trike#the-stages">',
    '<li>For a museum, a university or a company: <a url="/collaborate">write to us</a></li>', `<a url="${GITHUB}/CONTRIBUTING.md">This is where hands are missing</a>. We also need help with <a url="https://github.com/mesozoic-labs/mesozoic-labs">`,
    '<li>With children: <a url="/play/triceratops_robot">play with the simulated robot</a></li>', '<h2>What is true today</h2>', '<h2>The stages</h2>\n<guide-ladder></guide-ladder>\n<p>The words below the table stay.</p>');
  assert.equal(page.match(/What it is going to be:/g).length, 1, 'These words have moved up');
  assert.equal(page.match(/the robot is drawn/g).length, 1, 'So has the caption');
  assert.equal(trike.about.caption, 'The flower is real, the robot is drawn.');
  const small = show(head, 'overview');
  inOrder(small, '<dt>What it costs</dt><dd><p className="guide-cost"><b>$300</b> All stages together', '<p><a className="button button--primary button--outline" url="/workshop/test-head#stages">', 'machine learning? We also need help with <a url="https://github.com/mesozoic-labs/mesozoic-labs">');
  assert.ok(!small.includes('With children'), 'It has no toy');
});

test('the line of credit to copy stands on one page only', () => {
  inOrder(show(rex, 'two-legs'), 'put this line there too:', '<div dataAdded><p><a url="/workshop/test-rex/license">The line to copy stands on the page "License and credit"</a>.</p></div>', '<h2>Twice</h2>');
  assert.deepEqual(rex.pages.filter(({source}) => source === rex.own).filter(({name}) => show(rex, name).includes('Test rex by Mesozoic Labs')).map(({name}) => name), ['license']);
});

test('a block that two robots share belongs to the robot that somebody builds', () => {
  const page = show(rex, 'build-the-rig');
  inOrder(page, 'title="Stop"', '<a url="/workshop/test-trike/changes#14-mar-2027', '<guide-red><danger title="Caution"><p><b>It falls.</b> Read <a url="/workshop/test-rex/safety">', '<a url="/workshop/test-trike/wire-the-leg?from=test-rex">11. Wire the leg (Test trike)</a>');
  inOrder(show(rex, 'decide'), '<a url="/workshop/test-rex/safety">Safety</a>', '<a url="/workshop/test-rex/rig-parts#motors">');
  const {home, address, block, blocks, license, source} = factsOf(rex, rex.pages.find(({name}) => name === 'build-the-rig'));
  assert.deepEqual([home, address, block], ['/workshop/test-trike/build-the-rig', undefined, 'motor-rig'], 'Search engines find the page of its owner, and the ticks are the same');
  assert.deepEqual(blocks['motor-rig'].entries.map(({here}) => here), [true, true, false]);
  assert.equal(license.address, '/workshop/test-trike/license');
  assert.equal(source, `${GITHUB}/docs/guide/03-build-the-rig.md`);
  inOrder(show(rex, 'changes'), '<a url="/workshop/test-trike/changes">What has changed in stage 1, which this robot shares with the Test trike</a>');
});

test('two robots share a block or give it two names', () => {
  assert.equal(apart([trike, rex, head]).length, 3);
  assert.throws(() => apart([trike, {stages: [{block: 'first-leg', source: rex.own}]}]), /^Error: mesozoic-labs\/test-trike and mesozoic-labs\/test-rex both have a block first-leg\. Give one of them another name/, 'Or the ticks of one leg would count for the other');
});

test('other names of a robot, and of a chapter, lead to its page', () => {
  const robots = [{id: 'test-trike', also: ['trike_horridus'], repository: 'x/test-trike'}, {id: 'test-egg', also: ['egg']}];
  const renamed = {'old-rig': 'build-the-rig', 'old-order': null, 'build-the-rig#a': 'build-the-rig#b', 'old-leg': 'wire-the-leg'};
  const of = guide => ({...guide, sources: Object.fromEntries(Object.entries(guide.sources).map(([name, source]) => [name, {...source, manifest: {...source.manifest, renamed: name === 'test-trike' ? renamed : {}}}]))});
  const [own, shared] = [trike, rex].map(of);
  own.own = own.sources['test-trike'];
  for (const guide of [own, shared]) guide.pages = guide.pages.map(page => ({...page, source: guide.sources[page.source.name]}));
  assert.deepEqual(redirects({address: '/workshop', robots}, [own, shared]), [
    '/build /workshop 301', '/build/ /workshop 301',
    '/workshop/trike_horridus /workshop/test-trike 301', '/workshop/trike_horridus/ /workshop/test-trike 301',
    // A robot without a guide gets one some day. A browser must not keep the way to its place on the page of all robots.
    '/workshop/test-egg /workshop#test-egg 302', '/workshop/test-egg/ /workshop#test-egg 302', '/workshop/egg /workshop#test-egg 302', '/workshop/egg/ /workshop#test-egg 302',
    '/workshop/test-trike/old-rig /workshop/test-trike/build-the-rig 301', '/workshop/test-trike/old-rig/ /workshop/test-trike/build-the-rig 301',
    '/workshop/test-trike/old-order /workshop/test-trike 302', '/workshop/test-trike/old-order/ /workshop/test-trike 302',
    '/workshop/test-trike/old-leg /workshop/test-trike/wire-the-leg 301', '/workshop/test-trike/old-leg/ /workshop/test-trike/wire-the-leg 301',
    '/workshop/test-rex/old-rig /workshop/test-rex/build-the-rig 301', '/workshop/test-rex/old-rig/ /workshop/test-rex/build-the-rig 301',
    '/build/* /workshop/:splat 301',
  ]);
});

test('the menu shows the stages, and what nobody has written yet', () => {
  const items = menu(trike), names = items => items.map(({label, value, items}) => items ? [label, names(items)] : label ?? value);
  assert.deepEqual(names(items), ['Overview', 'Safety', 'Stages and costs', 'Stage 0. Look at it',
    ['Stage 1. Motor rig', ['Decide and order', '1. Decide', 'Everything to order', '2. Order the made parts', 'When everything is there', '3. Build the rig']],
    ['Stage 2. First leg (not ready yet)', ['10. Order the leg (not written yet)', '11. Wire the leg']], 'Stage 3. The other legs (not ready yet)', 'What has changed', 'License and credit']);
  assert.deepEqual([items[3].href, items[4].collapsed, items[5].collapsed, items[6].href], ['/workshop/test-trike#play-first', false, true, '/workshop/test-trike/stages#3-the-other-legs']);
  assert.deepEqual([1, 5].map(i => items[4].items[i].customProps), [{block: 'motor-rig', chapter: 'decide'}, {block: 'motor-rig', chapter: 'build-the-rig', again: ['the-test-of-the-day']}]);
  const renamed = {plan: 'decide'}, source = {...trike.own, manifest: {...trike.own.manifest, renamed}};
  assert.deepEqual(menu({...trike, stages: trike.stages.map(stage => ({...stage, chapters: stage.chapters.map(chapter => ({...chapter, source}))}))})[4].items[1].customProps, {block: 'motor-rig', chapter: 'decide', renamed}, 'The mark at a chapter that is done stays when it gets another name');
});

test('the ladder says of each stage what it brings, what it costs and where it begins', () => {
  const Link = ({to, children}) => createElement('a', {href: to}, children), anchors = [], modules = {react: React, 'react/jsx-runtime': jsx, './ticks': rules};
  const store = load('components/GuidePage/store.ts', modules);
  const {Ladder} = load('components/GuidePage/Ladder.tsx', {...modules, './store': store, './To': {}, './styles.module.css': {default: {}},
    '@docusaurus/Link': {default: Link}, '@docusaurus/useBrokenLinks': {default: () => ({collectAnchor: anchor => anchors.push(anchor)})}});
  const ladder = guide => {
    const facts = factsOf(guide, guide.pages[0]);
    facts.stages.at(-1).name = 'The <b>last</b> one';
    return renderToStaticMarkup(createElement(store.Guide.Provider, {value: facts}, createElement(Ladder)));
  };
  inOrder(ladder(trike), 'Estimates from the version of 14 Mar 2027.', '<h3>You can do these today</h3><ol><li id="stage-0">', '<h4>Stage 0. Look at it</h4><p>A robot on your screen</p>', '<strong>Costs nothing</strong>', '<p>Works today</p><p><a href="/workshop/test-trike#play-first">Play first</a></p>',
    '<li id="stage-1">', '<strong>$2,800</strong> <span>$2,300 to $4,800</span>', `<p><a href="${GITHUB}/machine/rig">Designed</a> and checked</p>`, 'What has to be true first: <a href="/workshop/test-trike/stages#before-stage-1">Before stage 1</a>', '<a href="/workshop/test-trike/decide">Begin with 1. Decide</a>. 3 chapters',
    '</ol><h3>Not ready yet: order nothing for these</h3><ol><li id="stage-2"', '<p>In design: it is <a href="/workshop/test-trike/wire-the-leg">made lighter</a></p>', '<a href="/workshop/test-trike/wire-the-leg">Read what is there: 11. Wire the leg</a>. 1 of 2 chapters are written',
    'Stage 3. The &lt;b&gt;last&lt;/b&gt; one', '<a href="/workshop/test-trike/stages#3-the-other-legs">What it consists of<span class="sr-only">: stage 3</span></a>');
  assert.deepEqual(anchors, ['stage-0', 'stage-1', 'stage-2', 'stage-3']);
  const small = ladder(head);
  assert.ok(!small.includes('You can do these today'));
  assert.equal(small.match(/<li /g).length, 3);
});
