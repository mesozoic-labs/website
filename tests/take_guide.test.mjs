// Runs scripts/take-guide.mjs with the invented robots of tests/fixtures/guides, and with one mistake of each kind.
import {after, test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {commit, git, makeClones, take} from './make-guides.mjs';

const folder = mkdtempSync(join(tmpdir(), 'guides-')), copy = (...path) => join(folder, ...path), clone = (...path) => join(folder, 'repos', ...path);
makeClones(folder);
after(() => rmSync(folder, {recursive: true, force: true}));

const read = path => readFileSync(path, 'utf8'), json = path => JSON.parse(read(path));
/** Puts other words into a file of a clone. */
function change(name, file, before, words) {
  const old = read(clone(name, file));
  assert.ok(old.includes(before), `${file} has no ${before}`);
  writeFileSync(clone(name, file), old.replace(before, () => words));
}
/** Commits the changes in the clones for one run of the program, and then brings the old state back. */
function trial(id, args = [], publish = true) {
  const clones = ['test-trike', 'test-rex', 'test-head'], last = clones.map(name => git(clone(name), 'rev-parse', 'HEAD'));
  for (const name of clones) commit(clone(name), publish);
  const result = take(folder, id, ...args);
  clones.forEach((name, i) => { git(clone(name), 'reset', '--quiet', '--hard', last[i]); git(clone(name), 'update-ref', 'refs/remotes/origin/main', last[i]); });
  return result;
}

/** Makes many mistakes at once: file, words, wrong words, and what the program has to say about their line or about another one. */
function refuses(name, mistakes) {
  for (const [file, before, words] of mistakes) change(name, file, before, words);
  const expected = mistakes.flatMap(([file, , words, ...problems]) => {
    const text = read(clone(name, file)), line = text.slice(0, text.indexOf(words)).split('\n').length;
    return problems.map(problem => typeof problem === 'string' ? `${name}, ${file}:${line}: ${problem}` : `${name}, ${problem[0]}: ${problem[1]}`);
  });
  const {code, output} = trial(name);
  assert.equal(code, 1);
  assert.match(output, new RegExp(`^${name}: ${expected.length} problems?, nothing has been copied\\.`));
  assert.deepEqual(output.trim().split('\n').slice(1).map(line => line.trim()).toSorted(), expected.toSorted());
  assert.ok(!existsSync(copy(name)));
}

test('a manifest in another form is refused', () => {
  refuses('test-trike', [['docs/site.yaml', 'mesozoic.guide/v1', 'mesozoic.guide/v2', 'This website knows only the schema mesozoic.guide/v1.']]);
  refuses('test-trike', [['docs/site.yaml', 'letters: TK', 'letters: TK\nletters: TX', ['docs/site.yaml:5', 'cannot be read: duplicated mapping key.']]]);
  refuses('test-trike', [
    ['docs/site.yaml', 'letters: TK', 'letters: 12', '"letters" has to be a string.'],
    ['docs/site.yaml', 'ready: true, begin', 'ready: yes, begin', '"ready" has to be a boolean.'],
    ['docs/site.yaml', 'workshop: [machine/rig]', 'workshop: machine/rig', '"workshop" has to be a list.'],
    ['docs/site.yaml', ', version: version', '', ['docs/site.yaml:26', '"help" needs "version".']],
    ['docs/site.yaml', 'renamed: {}', 'renamed: {}\ncolor: red', ['docs/site.yaml:30', 'Nobody knows "color" in "docs/site.yaml".']],
  ]);
});

test('an empty manifest is another mistake than none', () => {
  refuses('test-head', [['docs/site.yaml', read(clone('test-head/docs/site.yaml')), '\n', ['docs/site.yaml:1', 'is empty.']]]);
  rmSync(clone('test-head/docs/site.yaml'));
  refuses('test-head', [['LICENSE.md', '', '', ['docs/site.yaml:1', 'is missing.']]]);
});

test('a manifest that names something wrong is refused', () => {
  rmSync(clone('test-trike/LICENSE.md'));
  symlinkSync('NOTICE', clone('test-trike/LICENSE.md'));
  refuses('test-trike', [
    ['docs/site.yaml', 'robot: test-trike', 'robot: test-bird', "The website's list calls this robot test-trike, not test-bird."],
    ['docs/site.yaml', 'letters: TK', 'letters: TQ', "The website's list has the letters TK, not TQ."],
    ['docs/site.yaml', 'safety: SAFETY.md', 'safety: Safety.md', 'Safety.md leads nowhere.'],
    ['docs/site.yaml', 'begin: docs/guide/README.md#play-first', 'begin: docs/guide/01-decide.md', 'docs/guide/01-decide.md has to be on one of the four pages.'],
    ['docs/site.yaml', 'block: first-leg, before: docs/stages.md#before-stage-2', 'block: first-leg', 'Stage 2 costs money. "before" has to say what must be true first.'],
    ['docs/site.yaml', '{number: 3,', '{number: 4, block: motor-rig,', 'The block motor-rig stands under two stages.',
      ['docs/site.yaml:9', '"path" has the stages 0, 1, 2, 4, docs/stages.json has 0, 1, 2, 3.']],
    ['docs/site.yaml', 'as: rig-parts, list: parts/rig.csv, safety_first: true', 'as: parts, list: parts/gone.csv', 'parts/gone.csv leads nowhere.',
      'parts can\'t be the address of a chapter. Give it another one with "as".', 'People order from parts/rig.md. It needs "safety_first: true".'],
    ['docs/site.yaml', '{file: docs/guide/02-order.md, workshop: [machine/rig], safety_first: true}', '{file: ../02-order.md}', '../02-order.md is no path from the root of the repository.'],
    ['docs/site.yaml', '{file: docs/guide/11-wire-the-leg.md,', '{file: docs/guide/11-wire-the-leg.md, as: decide, workshop: [machine/rig],', 'People order from docs/guide/11-wire-the-leg.md, and stage 2 is not ready.',
      'docs/guide/11-wire-the-leg.md and docs/guide/01-decide.md have the same address: decide.'],
    ['docs/site.yaml', 'ISSUE_TEMPLATE/help.yml', 'ISSUE_TEMPLATE/gone.yml', '.github/ISSUE_TEMPLATE/gone.yml leads nowhere.'],
    ['docs/site.yaml', 'about: {safety: How', 'about: {sadness: How', '"about" says something of sadness, and there is no such page.'],
    ['docs/site.yaml', 'decide: One evening with a pencil.', `decide: ${'x'.repeat(156)}`, '"about" has 156 characters for decide. Search engines show 155.'],
    ['docs/site.yaml', '[NOTICE,', '[NOTES,', 'NOTES leads nowhere.', 'LICENSE.md leads nowhere.'],
  ]);
  const old = (words, problem) => ['docs/site.yaml', words, words, problem];
  change('test-trike', 'docs/site.yaml', 'renamed: {}', ['renamed:', '  decide: rig-parts', '  choose: decided', '  pick: decide#look', '  decide#look: decide#a-look', '  decide#look-again: decide',
    '  rig-parts#M4: rig-parts#M4x10', '  wire-it: wire-the-leg', '  build-it: null', '  build-the-rig#later-another-motor: null', '  "* https://example.com 302 #": null', '  "a#b c": null'].join('\n'));
  refuses('test-trike', [
    old('  decide: rig-parts', 'decide is a chapter. Its address cannot lead to another one.'),
    old('  choose: decided', 'decided is no chapter.'),
    old('  pick: decide#look', 'decide#look is no chapter.'),
    old('  decide#look: decide#a-look', 'decide#a-look is no step.'),
    old('  decide#look-again: decide', 'decide is no step.'),
    old('  "* https://example.com 302 #": null', '"* https://example.com 302 #" is no old name of a chapter, or of a step like "chapter#step".'), // It would send all visitors away.
    old('  "a#b c": null', '"a#b c" is no old name of a chapter, or of a step like "chapter#step".'),
  ]);
  refuses('test-rex', [['docs/site.yaml', 'mesozoic-labs/test-trike', 'somebody/else', 'somebody/else is not in the website\'s list of robots.']]);
  refuses('test-rex', [['docs/site.yaml', 'block: motor-rig', 'block: other-rig', 'mesozoic-labs/test-trike has no block other-rig.']]);
});

test('what a builder does once more has to be something to tick', () => {
  const rig = 'docs/guide/03-build-the-rig.md';
  refuses('test-trike', [
    ['docs/site.yaml', `begin: ${rig}#later-another-motor`, `begin: ${rig}#later`, `${rig}#later: no such heading.`],
    ['docs/site.yaml', `chapters: [${rig}#a1-the-test-of-the-day`, `chapters: [${rig}#later-another-motor`, `${rig}#later-another-motor has no box to tick. "again" needs a step that is not for later, or a chapter without #.`],
    ['docs/site.yaml', 'docs/guide/02-order.md]}', 'docs/guide/11-wire-the-leg.md]}', ['docs/site.yaml:21', 'docs/guide/11-wire-the-leg.md is in no chapter of motor-rig.']],
  ]);
  refuses('test-trike', [['docs/site.yaml', `chapters: [${rig}#a1-the-test-of-the-day, docs/guide/02-order.md]`, 'chapters: []', '"again" needs one chapter or more.']]);
});

test('an entry that counts for nothing is refused, because it could hide a "Stop"', () => {
  const lost = 'This line belongs to no entry, so nobody would be told. An entry begins with "## 14 Mar 2027: ", outside of a comment, and has one such line.', page = 'docs/CHANGES.md';
  refuses('test-trike', [[page, '## 2 Feb 2027', '### 2 Feb 2027', [`${page}:15`, lost]]]);
  refuses('test-trike', [[page, '- **Why:** Somebody asked', '```text\n- **Urgent?** If you like\n```', [`${page}:18`, lost]]]);
  refuses('test-trike', [[page, 'Nobody has ordered anything before this day.', '* **Urgent?** Stop', lost]]);
  refuses('test-trike', [[page, 'For everybody who has', '  - Urgent? stop\n\nFor everybody who has', [`${page}:3`, lost]]]);
  refuses('test-trike', [[page, '- **Why:** The old one gets hot', '<!--\n- **Urgent?** Stop\n-->', [`${page}:11`, lost]]]);
  // The comment above the list shows one entry as an example. If it is filled in there, nobody sees it.
  refuses('test-trike', [[page, 'For everybody who has', '<!--\n## 1 Jan 2028: an example\n- **Urgent?** Stop\n-->\n\nFor everybody who has', [`${page}:5`, lost]]]);
  refuses('test-trike', [[page, 'For everybody who has', '<!--\n- **Urgent?** If you like\n- **Urgent?** Before you go on\n-->\n\nFor everybody who has', [`${page}:4`, lost], [`${page}:5`, lost]]]);
});

test('words, links and pictures that the website cannot show are refused', () => {
  const page = 'docs/guide/11-wire-the-leg.md', images = 'test-trike/docs/images/';
  writeFileSync(clone(images + 'big.png'), Buffer.concat([readFileSync(clone(images + 'robot.png')), Buffer.alloc(500_000)]));
  writeFileSync(clone(images + 'robot.jpg'), readFileSync(clone(images + 'robot.png')));
  writeFileSync(clone(images + 'runs.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const robot = readFileSync(clone(images + 'robot.png')), end = robot.subarray(-12);
  writeFileSync(clone(images + 'cut.png'), robot.subarray(0, -12));
  writeFileSync(clone(images + 'hole.png'), Buffer.concat([robot.subarray(0, -40), end])); // Its end is there, and the row before it is not.
  refuses('test-trike', [
    [page, 'Open it. [Safety](../../SAFETY.md#fingers) counts here too.', '<script>alert(1)</script>\n\n<!-- a --><script>alert(2)</script><!-- b -->', 'HTML is not allowed: <script>alert(1)</script>'],
    [page, '<!-- a -->', '<!-- a -->', 'HTML is not allowed: <!-- a --><script>alert(2)</script><!-- b -->'],
    [page, 'Nothing smells.', 'Nothing <b>smells.', 'HTML is not allowed: <b>'],
    [page, '**Status, December 2026: written.**', '> [!DANGER]\n> No such box', 'GitHub knows no box [!DANGER].'],
    [page, '**What you will have at the end:** a box.', ':::note\nwords\n:::', ':::note has a meaning on the website and none on GitHub.'],
    ['docs/stages.md', 'You are ready.', '[run](javascript:alert(1))', 'javascript:alert(1) leads to a place that a guide must not link to.'],
    ['docs/stages.md', 'The motor has answered.', '[site](/play)', '/play leads to a place that a guide must not link to.'],
    ['docs/stages.md', 'A motor.', '[out](../../passwd)', '../../passwd leads out of the repository.'],
    ['docs/stages.md', 'A leg.', '[gone](nowhere.md)', 'nowhere.md leads nowhere.'],
    ['docs/stages.md', 'Three legs.', '[gone](../SAFETY.md#toes)', '../SAFETY.md#toes: that page has no such heading.'],
    ['SAFETY.md', 'This robot works with 48 V.', '![A picture without end](docs/images/big.png)', 'docs/images/big.png is too large: 500 kB, and 500 are allowed.'],
    ['SAFETY.md', 'Keep them away from the motor.', '![This is no JPG](docs/images/robot.jpg)', 'docs/images/robot.jpg is no picture that a browser shows: SVG, PNG, JPG or WebP, with the ending that fits.'],
    ['SAFETY.md', '- [ ] Nobody touches the motor', '![This drawing can run](docs/images/runs.svg)', 'docs/images/runs.svg holds <script>. Only shapes and words belong in a drawing. plugins/guide-pictures.cjs lists them.'],
    ['docs/guide/01-decide.md', 'a clear yes or no.', '![A picture from elsewhere](https://example.com/a.png)', 'A picture has to lie in the repository, and its place has to stand beside it.'],
    ['docs/guide/03-build-the-rig.md', '../images/robot.png', '../images/gone.png', '../images/gone.png leads nowhere.'],
    ['docs/guide/03-build-the-rig.md', 'Turn it on.', '[Turn](../images/runs.svg) it on.', '../images/runs.svg holds <script>. Only shapes and words belong in a drawing. plugins/guide-pictures.cjs lists them.'],
    ['docs/guide/03-build-the-rig.md', '### Not a step', '### step 2 Not a step', '"step 2 Not a step" gets no box to tick. A step begins like "Step 5. Spacers" or "Part A. Try it".'],
  ]);
  writeFileSync(clone(images + 'cut.png'), robot.subarray(0, -12));
  writeFileSync(clone(images + 'hole.png'), Buffer.concat([robot.subarray(0, -40), end]));
  writeFileSync(clone('test-trike/NOTICE'), Buffer.from('Test trike\n\u00a9 2027\n', 'latin1'));
  const letter = 'A letter is broken. This file has to be saved as UTF-8.', address = 'a browser cannot read this address. A percent sign is %25 there.';
  refuses('test-trike', [
    ['docs/stages.md', 'You are ready.', '[half](SAFETY%.md)', `SAFETY%.md: ${address}`],
    ['docs/stages.md', 'The motor has answered.', '[all](https://example.com/100%)', `https://example.com/100%: ${address}`],
    ['docs/stages.md', 'A motor.', '[a part](../SAFETY.md#%)', `../SAFETY.md#%: ${address}`],
    ['docs/stages.md', 'A leg.', '![A picture of everything](100%.png)', `100%.png: ${address}`],
    ['docs/stages.md', 'Three legs.', 'Three legs, 2 \ufffd each.', letter],
    ['SAFETY.md', 'This robot works with 48 V.', '![](docs/images/robot.png)', 'docs/images/robot.png needs words that say what it shows, for everybody who cannot see it.'],
    ['SAFETY.md', 'Keep them away from the motor.', '![This picture has no end](docs/images/cut.png)', 'docs/images/cut.png is cut off: its end is missing.'],
    ['SAFETY.md', '- [ ] Nobody touches the motor', '![This picture has a hole](docs/images/hole.png)', 'docs/images/hole.png cannot be read: vipspng: libpng read error.'],
    ['NOTICE', '\ufffd 2027', '\ufffd 2027', letter],
  ]);
});

test('a warning that would not become a box is refused', () => {
  const page = 'docs/guide/11-wire-the-leg.md', other = 'docs/guide/01-decide.md', table = 'docs/stages.md';
  const lost = line => `"${line}" looks like a box and becomes none, so nobody sees that it is a warning. A box is a quote that begins with "> [!CAUTION]", alone in its line.`;
  change('test-trike', other, 'Read [Safety]', '> [!NOTE]\n> A box with\\\n> **[!warning]** in it.\n>\n> And one more:\n> [Tip] in it.\n\nRead [Safety]');
  refuses('test-trike', [
    [page, '**Status, December 2026: written.**', '> [CAUTION]\n> It is hot.', lost('[CAUTION]')],
    [page, 'Open it.', '> [!WARNING] It is hot.\n\nOpen it.', lost('[!WARNING] It is hot.')],
    [page, 'Nothing smells.', '> > [!TIP]\n> > Smell at it.', lost('[!TIP]')],
    [other, '> **[!warning]** in it.', '> **[!warning]** in it.', lost('[!warning] in it.')],
    [other, '> [Tip] in it.', '> [Tip] in it.', lost('[Tip] in it.')],
    [table, 'You are ready.', '[!CAUTION]\nYou are not ready.', lost('[!CAUTION]')],
  ]);
  // These only speak of a box, or of a note.
  change('test-trike', table, 'You are ready.', '> `[!CAUTION]` begins a box, and a [note] none.\n\n[Note] this.\n\n```text\n> [CAUTION]\n```');
  assert.equal(trial('test-trike', ['--draft']).code, 0);
  rmSync(copy('test-trike'), {recursive: true});
});

test('a workshop gets only files that cannot run', () => {
  const list = 'machine/rig/manifest.json', opens = 'a workshop opens dxf, pdf, step, stp, stl, 3mf, with plain letters in the name.';
  for (const file of ['evil.html', 'evil.svg', 'more.zip']) writeFileSync(clone('test-trike/machine/rig', file), '<script>alert(1)</script>');
  refuses('test-trike', [
    [list, '"TK-R-101_plate.pdf"', '"evil.html"', [`${list}:1`, `evil.html of TK-R-101: ${opens}`]],
    [list, '"TK-R-101_plate.dxf"', '"evil.svg", "more.zip", "../rig/TK-R-101_plate.dxf"', [`${list}:1`, `evil.svg of TK-R-101: ${opens}`], [`${list}:1`, `more.zip of TK-R-101: ${opens}`], [`${list}:1`, `../rig/TK-R-101_plate.dxf of TK-R-101: ${opens}`]],
    [list, '"process": "hand"', '"process": "../hand"', [`${list}:1`, 'The process of TK-R-102 may have small letters, digits and "-". The download has a folder for each.']],
    ['docs/site.yaml', 'list: parts/rig.csv', 'list: NOTICE', 'NOTICE: an order list is a table with the ending .csv, and has plain letters in its name.'],
  ]);
  refuses('test-trike', [['docs/site.yaml', 'workshop: [machine/rig]', 'workshop: ["machine/my rig"]', 'machine/my rig: the name of a folder for a workshop has only letters, digits, "-" and "_".']]);
});

test('pages without the words that the website repeats are refused', () => {
  const page = 'docs/guide/README.md', needs = sign => [page + ':1', `The website needs a paragraph that begins with "**${sign}".`];
  refuses('test-trike', [
    [page, '![The robot stands on four legs and looks at a flower](../images/robot.png)', 'No picture.', [page + ':1', 'The website needs a picture of the robot before the first section.']],
    [page, '**What it is going to be:**', 'It is', needs('What it is going to be:')],
    [page, '**Status, December 2026: drawn.', '**December 2026: drawn.', needs('Status, ')],
    [page, '**You may build it and sell it,**', 'Do what you like,', needs('You may ')],
    [page, '[!CAUTION]', '[!WARNING]', [page + ':1', 'The website needs one red box, [!CAUTION], that says who should not do this.']],
    [page, '| Stage | What you have at the end | How far it is |\n| --- | --- | --- |', 'No table', ['docs/site.yaml:8', 'docs/guide/README.md#the-stages has no table for the stages.']],
    ['docs/stages.md', '## Before stage 1', '## Before', ['docs/site.yaml:11', 'docs/stages.md#before-stage-1: no such heading.']],
    ['docs/stages.md', '### 3. The other legs', '### 3. Legs', ['docs/site.yaml:1', 'docs/stages.md#3-the-other-legs: no such heading.']],
    ['docs/CHANGES.md', '## 14 Mar 2027: the clamp', '## The clamp', 'An entry begins with its day, like "14 Mar 2027: the face plate has two more holes".'],
    ['docs/CHANGES.md', '- **Urgent?** Stop', '- **Urgent?** Perhaps', ['docs/CHANGES.md:5', 'This entry needs a line "**Urgent?**" with Stop, Before you go on, If you like.']],
    ['docs/CHANGES.md', '- **Concerns:** `motor-rig`, [Safety]', '- **Concerns:** [Safety]', ['docs/CHANGES.md:12', 'This entry needs a line "**Concerns:**" with one of the blocks motor-rig, first-leg.']],
    ['docs/guide/02-order.md', '**Download:** open', 'Open', ['docs/guide/02-order.md:1', 'The website puts the workshop files in the place of a paragraph that begins with "**Download:**".']],
    ['parts/rig.md', '`M4x10` Screw', 'Some screw', 'This row has no ID in its second cell. The website keeps the tick of a row under its ID.'],
    ['parts/rig.csv', 'id,what,date', 'id,what,day', 'An order list needs the columns "id" and "date".'],
    ['machine/rig/manifest.json', '"TK-R-102"', '"TX-R-102"', ['machine/rig/manifest.json:1', 'TX-R-102 does not begin with TK.']],
    ['machine/rig/manifest.json', '"TK-R-101_plate.pdf"', '"TK-R-101.pdf"', ['machine/rig/manifest.json:1', 'TK-R-101.pdf of TK-R-101 is missing.']],
    ['machine/rig/manifest.json', '"process": "hand"', '"by": "hand"', ['machine/rig/manifest.json:1', 'TX-R-102 needs "process" and "files".']],
  ]);
  refuses('test-trike', [[page, '[made lighter]', '[much lighter]', 'The website shows the state of stage 2 from docs/stages.json. "much lighter" is not in it, so this link would be lost.']]);
  change('test-trike', 'docs/stages.json', '"brings": "A leg", ', '');
  assert.match(trial('test-trike').output, /docs\/stages\.json:1: "stage" needs "brings"\./);
});

test('only a commit that everybody can see is taken', () => {
  change('test-trike', 'NOTICE', 'Test trike', 'A better trike');
  assert.match(trial('test-trike', [], false).output, /test-trike: commit [0-9a-f]{7} is not on GitHub's main\. For a trial there is --draft\./);
  git(clone('test-trike'), 'remote', 'set-url', 'origin', 'https://github.com/somebody/test-trike.git');
  assert.match(take(folder, 'test-trike').output, /is no clone of github\.com\/mesozoic-labs\/test-trike\./);
  git(clone('test-trike'), 'remote', 'set-url', 'origin', 'git@github.com:mesozoic-labs/test-trike');
  writeFileSync(clone('test-trike/.git/shallow'), git(clone('test-trike'), 'rev-parse', 'HEAD') + '\n');
  assert.match(take(folder, 'test-trike').output, /git fetch --unshallow/);
  rmSync(clone('test-trike/.git/shallow'));
  assert.ok(!existsSync(copy('test-trike')));
  assert.match(take(folder, 'test-egg').output, /ROBOT is one of: test-trike, test-rex, test-head/);
});

test('the copy has the bytes of the source, and only what the pages need', () => {
  assert.deepEqual(take(folder, 'test-trike'), {code: 0, output: 'test-trike: 22 files, 0.0 MB. Changed: 0, new: 22, gone: 0.\n'});
  const {draft, commits} = json(copy('test-trike/copy.json'));
  assert.equal(draft, undefined);
  assert.deepEqual(commits, {'test-trike': {repository: 'mesozoic-labs/test-trike', commit: git(clone('test-trike'), 'rev-parse', 'HEAD'), day: '2027-03-14'}});
  assert.deepEqual(readFileSync(copy('test-trike/test-trike/docs/images/robot.png')), readFileSync(clone('test-trike/docs/images/robot.png')));
  assert.ok(existsSync(copy('test-trike/test-trike/docs/images/circuit.svg')), 'A picture behind a link opens on the website too');
  for (const file of ['CONTRIBUTING.md', '.github/ISSUE_TEMPLATE/help.yml']) assert.ok(!existsSync(copy('test-trike/test-trike', file)), 'Links do not need a copy');

  // The second robot takes one block of the first: its chapters, but not its overview.
  assert.equal(take(folder, 'test-rex').code, 0);
  assert.deepEqual(Object.keys(json(copy('test-rex/copy.json')).commits), ['test-rex', 'test-trike']);
  assert.ok(existsSync(copy('test-rex/test-trike/docs/guide/03-build-the-rig.md')) && existsSync(copy('test-rex/test-trike/docs/CHANGES.md')));
  assert.ok(!existsSync(copy('test-rex/test-trike/docs/guide/README.md')) && !existsSync(copy('test-rex/test-trike/docs/guide/11-wire-the-leg.md')));

  assert.equal(take(folder, 'test-trike').output, 'test-trike: nothing has changed.\n');
  const broken = copy('test-rex/copy.json');
  writeFileSync(broken, read(broken).slice(0, -20));
  assert.match(take(folder, 'test-rex').output, /test-rex\/copy\.json cannot be read: .+\. Take it from the last commit: git checkout -- /);
  assert.deepEqual(take(folder, 'test-trike', '--check'), {code: 0, output: 'test-trike: 22 files match their source.\n'});
  const file = copy('test-trike/test-trike/SAFETY.md'), words = read(file);
  writeFileSync(file, words.replace('48 V', '49 V'));
  assert.deepEqual(take(folder, 'test-trike', '--check'), {code: 1, output: 'These files of test-trike differ from their source:\n  test-trike/SAFETY.md\n'});
  writeFileSync(file, words);
  // A copy says exactly where it comes from. The pages link to that commit, and builders write that day into their reports.
  const record = copy('test-trike/copy.json'), said = read(record);
  for (const wrong of [said.replace('"day": "2027-03-14"', '"day": "2027-03-15"'), said.replace('mesozoic-labs/test-trike', 'somebody/test-trike')]) {
    assert.notEqual(wrong, said);
    writeFileSync(record, wrong);
    assert.match(take(folder, 'test-trike', '--check').output, /^copy\.json of test-trike does not say where the copy comes from\. It has to say:\n/);
  }
  writeFileSync(record, said);
});

test('a new version replaces the old copy, and says what is new', () => {
  const page = 'docs/guide/02-order.md', news = copy('news.txt'), first = git(clone('test-trike'), 'rev-parse', 'HEAD');
  writeFileSync(clone('test-trike', page), read(clone('test-trike', page)).replaceAll('\n', '\r\n').replace('two plates', 'three plates'));
  change('test-trike', 'docs/guide/01-decide.md', 'You have a table', 'You have two tables');
  change('test-trike', 'docs/CHANGES.md', '## 14 Mar 2027', '## 15 Mar 2027: a third plate\n\n- **Concerns:** `motor-rig`\n- **Urgent?** Stop\n\n## 14 Mar 2027');
  // One run that somebody stopped in the middle has left a folder beside the copy, and one stopped between the moves at its end.
  mkdirSync(copy('test-head.new/test-head'), {recursive: true});
  mkdirSync(copy('test-trike.new/test-trike'), {recursive: true});
  writeFileSync(copy('test-trike.new/test-trike/half.md'), 'half');
  renameSync(copy('test-trike'), copy('test-trike.old'));
  const {code, output} = trial('test-trike', ['--news', news]);
  assert.deepEqual({code, output}, {code: 0, output: 'test-trike: 22 files, 0.0 MB. Changed: 3, new: 0, gone: 0.\n'});
  for (const left of ['test-trike.new', 'test-trike.old', 'test-head.new', 'test-trike/test-trike/half.md']) assert.ok(!existsSync(copy(left)), left);
  assert.match(read(copy('test-trike/test-trike', page)), /three plates\.\r\n/, 'The copy has the bytes of the source');
  assert.equal(read(news).replace(/\b[0-9a-f]{40}\b/g, 'COMMIT').replace(/\b[0-9a-f]{7}\b/g, 'NEW'), `This contains a "Stop" for builders. Please merge it today.

New in "What has changed":

- 15 Mar 2027: a third plate (Stop)

Pages with other words: What has changed, 1. Decide, 2. Order the made parts${'  '}
Files: 3 changed, 0 new, 0 gone${'  '}
From mesozoic-labs/test-trike at NEW (14 Mar 2027). [Compare with the last copy](https://github.com/mesozoic-labs/test-trike/compare/COMMIT...COMMIT).${'  '}

Press "Approve workflows to run" to start the checks. The preview shows the pages before anybody else sees them.
`);
  assert.ok(read(news).includes(`compare/${first}...`));
});

test('a copy goes back in time only when somebody means it', () => {
  // The clone lies behind the copy now, like a clone in which nobody has pulled for a week.
  const news = copy('news.txt'), before = read(copy('test-trike/copy.json')), old = git(clone('test-trike'), 'rev-parse', '--short=7', 'HEAD');
  rmSync(news);
  assert.deepEqual(take(folder, 'test-trike', '--news', news), {code: 1, output: 'test-trike: 1 problem, nothing has been copied.\n' +
    `  test-trike: the copy comes from commit ${JSON.parse(before).commits['test-trike'].commit.slice(0, 7)} (14 Mar 2027), and ${old} (14 Mar 2027) does not contain it. Run there: git pull. Whoever wants the older version adds --back.\n`});
  assert.ok(read(copy('test-trike/copy.json')) === before && !existsSync(news));
  assert.equal(take(folder, 'test-trike', '--back', '--news', news).code, 0);
  assert.match(read(news), /^This copy is OLDER than the one before: test-trike\.\n\nThese say "Stop" on the website now, and will not any more:\n\n- 15 Mar 2027: a third plate\n\nNothing new for builders\.\n/);
  assert.equal(json(copy('test-trike/copy.json')).commits['test-trike'].commit.slice(0, 7), old);
});

test('somebody is told of each address that leads nowhere any more', () => {
  const news = copy('news.txt'), site = 'docs/site.yaml', told = `These addresses lead nowhere any more, and they may stand on paper. "renamed" in docs/site.yaml can say what each page is called now:`;
  const rename = renamed => {
    change('test-trike', site, '{file: docs/guide/01-decide.md,', '{file: docs/guide/01-decide.md, as: choose,');
    change('test-trike', site, 'decide: One evening', 'choose: One evening');
    change('test-trike', site, 'renamed: {}', `renamed: {${renamed}}`);
    return trial('test-trike', ['--news', news]);
  };
  const {code, output} = rename('');
  assert.equal(code, 0);
  assert.ok(output.endsWith(`\n${told}\n  /workshop/test-trike/decide\n`), output);
  assert.ok(read(news).startsWith(`${told}\n\n- /workshop/test-trike/decide\n\nNothing new for builders.\n`), read(news));
  assert.equal(take(folder, 'test-trike', '--back').code, 0);
  for (const renamed of ['decide: choose', 'decide: null']) {
    assert.doesNotMatch(rename(renamed).output, /nowhere/);
    assert.ok(read(news).startsWith('Nothing new for builders.\n'));
    assert.equal(take(folder, 'test-trike', '--back', '--news', news).code, 0);
    assert.match(read(news), /\n- \/workshop\/test-trike\/choose\n/, 'The older version does not know the new address');
  }
});

test('an entry that becomes more urgent is new once more', () => {
  const news = copy('news.txt'), page = 'docs/CHANGES.md';
  change('test-trike', page, '- **Urgent?** Before you go on', '- **Urgent?** Stop');
  assert.equal(trial('test-trike', ['--news', news]).code, 0);
  assert.match(read(news), /^This contains a "Stop" for builders\. Please merge it today\.\n\nNew in "What has changed":\n\n- 2 Feb 2027: better words about fingers \(Stop, until now "Before you go on"\)\n\nPages/);
  assert.equal(take(folder, 'test-trike', '--back').code, 0);
  change('test-trike', page, '- **Urgent?** Stop', '- **Urgent?** If you like');
  assert.equal(trial('test-trike', ['--news', news]).code, 0);
  assert.match(read(news), /^These say "Stop" on the website now, and will not any more:\n\n- 14 Mar 2027: the clamp needs another resistor\n\nNothing new for builders\.\n/);
  assert.equal(take(folder, 'test-trike', '--back').code, 0);
});

test('a draft may have a dead link and a commit that nobody else has', () => {
  change('test-head', 'docs/safety.md', 'It bites.', 'It bites. [How](teeth.md) and [why](javascript:alert(1)).');
  assert.match(trial('test-head', ['--draft'], false).output, /1 problem, nothing has been copied\.\n {2}test-head, docs\/safety\.md:3: javascript:/);
  change('test-head', 'docs/safety.md', 'It bites.', 'It bites. [How](teeth.md).');
  const {code, output} = trial('test-head', ['--draft'], false);
  assert.deepEqual({code, output}, {code: 0, output: 'test-head: 9 files, 0.0 MB. Changed: 0, new: 9, gone: 0.\nLeft as it is in a draft: test-head, docs/safety.md:3: teeth.md leads nowhere.\n'});
  assert.equal(json(copy('test-head/copy.json')).draft, true);
  assert.equal(take(folder, 'test-head').code, 0);
  assert.equal(json(copy('test-head/copy.json')).draft, undefined);
  assert.equal(take(folder, 'test-head', '--draft').output, 'test-head: 9 files, 0.0 MB. Changed: 0, new: 0, gone: 0.\n');
  assert.match(take(folder, 'test-head', '--check').output, /matches its source, but it is a draft/);
  // Our branch may arrive as one commit, and then nobody has the commit of the draft. Only an older day is refused.
  const record = copy('test-head/copy.json'), draft = read(record).replace(/[0-9a-f]{40}/, '2'.repeat(40));
  writeFileSync(record, draft.replace('2027-03-14', '2027-03-15'));
  assert.match(take(folder, 'test-head').output, /the copy comes from commit 2222222 \(15 Mar 2027\), and [0-9a-f]{7} \(14 Mar 2027\) does not contain it\./);
  writeFileSync(record, draft);
  assert.equal(take(folder, 'test-head', '--draft').code, 0);
  // A branch that is gone from GitHub takes its commits along.
  writeFileSync(copy('test-head/copy.json'), read(copy('test-head/copy.json')).replace(/[0-9a-f]{40}/, '1'.repeat(40)));
  assert.match(take(folder, 'test-head', '--check').output, /^test-head: .+ has no commit 1111111, from which the copy comes\./);
});
