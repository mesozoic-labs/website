// The ticks of a reader: where they go on, and what happens to their ticks when a new version of a guide comes.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as rules from '../src/components/GuidePage/ticks.ts';
import {load} from './load-typescript.mjs';

const {CHECK, URGENT, beginAgain, change, chaptersOf, goOn, isDone, isOneDone, openStep, parse, readable, stopsOf, unread} = rules;
const tick = (day = '2027-01-09') => ({day, commit: 'a5ff651'}), done = name => `${name}#${CHECK}`;
/** Ticks in the order in which they were made, each with its day. */
const block = (ticks, more) => ({v: 1, first: tick(), seen: {}, ticks: Object.fromEntries(ticks.map(name => [].concat(name)).map(([name, day]) => [name, tick(day)])), ...more});
const chapter = (name, steps, more) => ({name, title: name, address: `/${name}`, steps: steps.map(name => ({name, label: name, slug: name})), ...more});

const rig = {number: 1, ready: true, block: 'rig', chapters: [
  chapter('decide', [], {check: true}), chapter('list', [], {rows: ['A', 'B']}), chapter('build', ['plate', 'coil', 'motor'], {check: true}), {title: 'Not written yet'}, chapter('test', ['on', 'off'])]};
const leg = {number: 2, ready: true, block: 'leg', chapters: [chapter('box', ['lid'], {check: true})]};
const later = {number: 3, ready: false, block: 'later', chapters: [chapter('walk', ['one'])]};
const nothing = {number: 0, ready: true, chapters: []};

/** Where a reader goes on, in words: chapter, chapter/step, or chapter/check. "turn" stands in front when a further motor can begin, and "begin" when one has begun. */
function place(blocks, stages = [nothing, rig, leg, later]) {
  const way = goOn(stages, blocks);
  if (!way) return null;
  const {turn, next} = way;
  return [turn && 'turn', next?.begin && 'begin', next ? [next.chapter.name, next.step?.name ?? (next.check && 'check')].filter(Boolean).join('/') : 'done'].filter(Boolean).join(', ');
}

test('a reader goes on after the last tick', () => {
  const at = (...ticks) => place({rig: block(ticks)});
  assert.equal(place({}), null);
  assert.equal(at('build#plate'), 'build/coil');
  assert.equal(at('build#coil'), 'build/motor', 'After the last tick, even if an earlier step is open');
  assert.equal(at('build#motor', 'build#plate'), 'build/coil');
  assert.equal(at('build#plate', 'build#coil:12345678'), 'build/coil', 'A line inside a step leaves the step open');
  assert.equal(at('build#motor'), 'build/check');
  assert.equal(at(`${done('build')}:12345678`), 'build/check', 'Somebody who is in the check stays there');
  assert.equal(at('build#motor', done('build')), 'test');
  assert.equal(at(done('build'), done('test')), 'decide', 'A chapter that was skipped comes back at the end');
  assert.equal(at('test#off'), 'test/on', 'Without boxes in its check a chapter is done when all steps are');
  // What lies on the table says nothing about where somebody works.
  assert.equal(at('list#A'), 'list');
  assert.equal(at('build#plate', 'list#A'), 'build/coil');
  assert.equal(at('build#tools:12345678'), 'build/plate', 'A line that belongs to no step, or a step that is gone, leads to the first open step');
});

test('with several stages the newest day counts, and at the end everything is done', () => {
  const rigDone = [done('decide'), done('build'), done('test')];
  assert.equal(place({rig: block(rigDone)}), 'box');
  assert.equal(place({rig: block([...rigDone, ['list#A', '2027-03-01']]), leg: block(['box#lid'])}), 'box', 'The rig has the newest day, and nothing in it is open');
  assert.equal(place({rig: block([['build#plate', '2027-03-01']]), leg: block(['box#lid'])}), 'build/coil');
  assert.equal(place({rig: block(['build#plate']), leg: block(['box#lid'])}), 'box/check', 'On the same day the later stage counts');
  assert.equal(place({rig: block(rigDone), leg: block([done('box')])}), 'done');
  assert.equal(place({later: block(['walk#one'])}), null, 'Nobody is sent into a stage that is not ready');
  assert.deepEqual([chaptersOf(rig, block(rigDone)).all, chaptersOf(rig, block(rigDone)).done], [4, 3]);
});

test('a further motor goes through its places once more, and nobody is told before that everything is done', () => {
  const again = {what: 'motor', begin: {address: '/build#later', words: 'another motor'}, places: [{chapter: 'build', step: 'motor'}, {chapter: 'test'}]};
  const stages = [nothing, {...rig, again}, leg], at = (rig, more) => place({rig, ...more}, stages), tickOn = (block, ...names) => ({...block, ticks: {...block.ticks, ...Object.fromEntries(names.map(name => [name, tick('2027-02-02')]))}});
  const one = block([done('decide'), 'list#A', 'build#plate', 'build#coil', 'build#motor', `${done('build')}:1`, done('build'), 'test#on', 'test#off', `${done('test')}:2`, done('test')]);
  assert.equal(at(one), 'turn, box', 'The next stage comes after the last motor');
  assert.equal(at(one, {leg: block([done('box')], {first: tick('2027-01-01')})}), 'done', 'Somebody who works on a later stage is not asked again');
  assert.equal(place({rig: one}, [nothing, {...rig, again}]), 'turn, done');
  assert.equal(at(block([done('decide'), done('build'), 'test#on'])), 'test/off');
  assert.ok(isOneDone(again, block([done('build'), done('test')])), 'Whoever has ticked the check but not the step has done both');
  assert.ok(!isOneDone(again, block(['build#motor', done('test')])), 'The check of the first chapter is open');

  let two = beginAgain(one, again, tick('2027-02-01'));
  assert.deepEqual(Object.keys(one.ticks).filter(name => !(name in two.ticks)), ['build#motor', 'test#on', 'test#off', `${done('test')}:2`, done('test')], 'Exactly the ticks of these places go');
  assert.equal(at(two), 'begin, build/motor');
  assert.equal(at(two, {leg: block([['box#lid', '2027-01-20']])}), 'begin, build/motor', 'The day on which the motor began counts like a tick');
  assert.deepEqual([isDone('build', two, ['motor']), isDone('build', two), chaptersOf(stages[1], two).done], [false, true, 1]);
  assert.equal(at(tickOn(two, 'build#plate')), 'begin, build/motor', 'Other ticks do not count for this motor');
  assert.equal(at(tickOn(two, 'test#on')), 'test/off', 'After the last tick, as always');
  assert.equal(at(tickOn(two, 'test#on', 'test#off', done('test'))), 'build/motor', 'What was left out comes back before anything else');
  two = tickOn(two, 'build#motor');
  assert.deepEqual([isDone('build', two, ['motor']), at(two)], [true, 'test']);
  two = tickOn(two, 'test#on', 'test#off', done('test'));
  assert.equal(at(two), 'turn, box');
  assert.equal(Object.keys(beginAgain(two, again, tick()).ticks).length, 6, 'And so does a third one');
  assert.deepEqual(parse(JSON.stringify(two)), two, 'The browser remembers that a further motor has begun');
  assert.ok(!('again' in parse(JSON.stringify(one))));
});

test('what stands in a chapter for another day changes nothing about the way through it', () => {
  const chapters = [chapter('decide', []), {...chapter('build', ['plate', 'coil']), later: ['adapter', 'later-after-the-tests']}, chapter('test', ['on'])], stages = [{...rig, chapters}], at = ticks => place({rig: block(ticks)}, stages);
  assert.equal(at(['build#adapter']), 'build', 'Nothing of today is ticked yet');
  assert.equal(at(['build#plate', 'build#adapter']), 'build/coil');
  assert.equal(at(['build#plate', 'build#coil', 'build#later-after-the-tests:1']), 'build/check');
  assert.equal(at(['build#plate', done('build'), 'test#on', 'build#adapter']), 'test/check', 'Whoever comes back for a step of another day has not left the place where they work');
});

test('whoever begins to tick in the middle can tick the rest at once', () => {
  const {openBefore, named} = rules, steps = ['Step 1', 'Step 2', 'Step 05', 'A1', 'A2', 'A3', 'Part B'].map(label => ({name: label, label, slug: label})), build = {title: '', name: 'build', steps};
  const open = (...names) => named(openBefore(build, block(names.map(name => `build#${name}`)).ticks, names.at(-1)));
  assert.deepEqual(openBefore(build, block(['build#Step 1', 'build#Step 2']).ticks, 'Step 2'), []);
  assert.deepEqual(openBefore(build, block(['build#Step 2', 'build#Step 05']).ticks, 'Step 2').map(({name}) => name), ['Step 1'], 'The line stays where it is when the next step is ticked');
  assert.deepEqual(openBefore(build, block(['build#Step 1']).ticks, 'Step 05'), [], 'Only below a step that is ticked');
  assert.deepEqual(openBefore(build, block(['build#Step 1', `${done('build')}:1`]).ticks, 'Step 1'), []);
  assert.equal(open('Step 2'), 'Step 1 is');
  assert.equal(open('Step 05'), 'Steps 1 and 2 are');
  assert.equal(open('A1'), 'Steps 1 to 05 are');
  assert.equal(open('Step 2', 'A1'), 'Step 05 is', 'Step 1 stands below step 2');
  assert.equal(open('Step 05', 'Part B'), 'A1 to A3 are');
  assert.equal(open('Step 2', 'Part B'), '4 steps before this one are');
});

test('a chapter is done when the lines of its check are ticked', () => {
  const needs = [`${done('build')}:1`, `${done('build')}:2`], more = {now: tick('2027-02-02'), entries: [{slug: 'c', urgent: 'Stop'}, {slug: 'a'}], done: done('build'), needs};
  let kept = change(null, 'build#plate', true, more);
  assert.deepEqual([kept.first.day, kept.seen], ['2027-02-02', {c: 'Stop', a: ''}], 'The first tick keeps its day and the changes until then');
  kept = change(kept, needs[0], true, more);
  assert.ok(!(done('build') in kept.ticks));
  kept = change(kept, needs[1], true, more);
  assert.ok(done('build') in kept.ticks);
  kept = change(kept, 'build#plate', false, more);
  assert.ok(done('build') in kept.ticks, 'Another box does not open the chapter again');
  kept = change(kept, needs[0], false, more);
  assert.ok(!(done('build') in kept.ticks));
  // A new version has another line. The chapter stays done, and the line is empty.
  const old = block([needs[0], done('build')]), other = {...more, needs: [`${done('build')}:3`]};
  assert.ok(done('build') in change(old, 'build#coil', true, other).ticks);
  // The last tick stands last, also when it was there before.
  assert.equal(Object.keys(change(block(['build#plate', 'build#coil']), 'build#plate', true, more).ticks).at(-1), 'build#plate');
});

test('a new version of a guide meets old ticks', () => {
  const kept = JSON.stringify(block(['build#plate', 'build#coil:12345678', 'build#gone', 'old#step', done('old'), 'dropped#step']));
  const {ticks} = parse(kept, {'build#plate': 'build#face-plate', 'build#coil': 'build#wire', 'build#gone': null, old: 'new', dropped: null});
  assert.deepEqual(Object.keys(ticks), ['build#face-plate', 'build#wire:12345678', 'new#step', done('new')]);
  // A new step in a chapter that was done: the chapter stays done.
  assert.equal(openStep(chapter('build', ['plate', 'new']), parse(kept).ticks, 'build#plate').name, 'new');
});

test('changes are new until a reader has seen them, and again when they become more urgent', () => {
  const entry = (slug, urgent, here = true) => ({slug, title: slug, urgent, here}), entries = [entry('d', 'If you like'), entry('c', 'Stop', false), entry('b', 'Before you go on'), entry('a')];
  const news = (seen, ticks = ['build#plate']) => unread(block(ticks, {seen}), entries).map(({slug}) => slug);
  assert.deepEqual(news({d: 'If you like', b: 'Before you go on'}), []);
  assert.deepEqual(news({b: 'Before you go on'}), ['d'], 'Only what concerns this page');
  assert.deepEqual(news({}), ['d', 'b'], 'All but the day on which the list began');
  assert.deepEqual(news({d: 'If you like', b: 'If you like'}), ['b'], 'It has become more urgent');
  assert.deepEqual(news({d: 'Stop', b: 'Stop'}), [], 'It has become less urgent');
  assert.deepEqual(news({}, []), [], 'Without a tick nothing is new');
  assert.deepEqual(unread(null, entries), []);
  assert.deepEqual(stopsOf({entries}), []);
  assert.deepEqual(stopsOf({entries: [entry('e', 'Stop'), ...entries]}).map(({slug}) => slug), ['e'], 'Nobody can take away a "Stop" by saying that they have seen it');
});

test('broken content counts as nothing', () => {
  for (const text of [null, '', 'x', '{}', '[]', 'null', '{"v":1}', '{"v":1,"first":{"day":"2027-01-09"},"ticks":{"a#b":1}}', '{"v":2,"first":{"day":"2027-01-09"},"ticks":{}}']) assert.equal(parse(text), null, text);
  assert.equal(readable('2027-01-09'), '9 Jan 2027');
});

/** store.ts as in a browser, with this storage. The hooks give what they would give now. */
function open(localStorage) {
  const context = vm.createContext({localStorage, addEventListener() {}, removeEventListener() {}, Date});
  const react = {createContext: () => null, useContext: () => null, useMemo: make => make(), useSyncExternalStore: (_, now) => now()};
  return load('components/GuidePage/store.ts', {react, './ticks': rules}, context);
}

test('ticks are kept in the browser, and hold on the page where it keeps nothing', () => {
  const kept = new Map(), storage = {getItem: key => kept.get(key) ?? null, setItem: (key, text) => { kept.set(key, text); }, removeItem: key => { kept.delete(key); }};
  const set = (store, name) => store.update('rig', {}, block => change(block, name, true, {now: tick(), entries: []})), names = store => Object.keys(store.useBlocks({rig: {}}).rig?.ticks ?? {});
  const one = open(storage), two = open(storage);
  set(one, 'build#plate');
  set(two, 'build#coil');
  assert.deepEqual(names(one), ['build#plate', 'build#coil'], 'A second tab adds its tick and drops none');
  assert.equal(one.useTrouble('rig'), null);

  // A later version of the site may keep more. This one shows nothing and leaves it alone.
  const newer = '{"v":2,"more":true}';
  kept.set('mesozoic_build:rig', newer);
  set(one, 'build#motor');
  assert.deepEqual([kept.get('mesozoic_build:rig'), names(one), one.useTrouble('rig'), one.useTrouble('leg')], [newer, [], 'newer', null], 'And it says so');
  kept.set('mesozoic_build:rig', 'broken');
  set(one, 'build#motor');
  assert.deepEqual(names(two), ['build#motor']);

  const no = () => { throw new Error('storage is off'); };
  for (const [off, before] of [[{getItem: no, setItem: no, removeItem: no}, 'loose'], [{getItem: () => null, setItem: no, removeItem() {}}, null]]) {
    const store = open(off);
    assert.equal(store.useTrouble('rig'), before, 'Where nothing can be read, everybody is told before the first tick');
    set(store, 'build#plate');
    set(store, 'build#coil');
    assert.deepEqual([names(store), store.useTrouble('rig')], [['build#plate', 'build#coil'], 'loose']);
    store.update('rig', {}, () => null);
    assert.deepEqual([names(store), store.useTrouble('rig')], [[], before]);
  }
});

test('the browser and the plugin use the same words', () => {
  const words = createRequire(import.meta.url)('../plugins/guide-words.cjs');
  assert.deepEqual([CHECK, URGENT], [words.CHECK, words.URGENT]);
});
