// The ticks of a reader: where they go on, and what happens to their ticks when a new version of a guide comes.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import * as rules from '../src/components/GuidePage/ticks.ts';
import {load} from './load-typescript.mjs';

const {CHECK, change, chaptersOf, goOn, openStep, parse, readable, unread} = rules;
const tick = (day = '2027-01-09') => ({day, commit: 'a5ff651'}), done = name => `${name}#${CHECK}`;
/** Ticks in the order in which they were made, each with its day. */
const block = (ticks, more) => ({v: 1, first: tick(), seen: 'b', ticks: Object.fromEntries(ticks.map(name => [].concat(name)).map(([name, day]) => [name, tick(day)])), ...more});
const chapter = (name, steps, more) => ({name, title: name, address: `/${name}`, steps: steps.map(name => ({name, label: name, slug: name})), ...more});

const rig = {number: 1, ready: true, block: 'rig', chapters: [
  chapter('decide', [], {check: true}), chapter('list', [], {rows: ['A', 'B']}), chapter('build', ['plate', 'coil', 'motor'], {check: true}), {title: 'Not written yet'}, chapter('test', ['on', 'off'])]};
const leg = {number: 2, ready: true, block: 'leg', chapters: [chapter('box', ['lid'], {check: true})]};
const later = {number: 3, ready: false, block: 'later', chapters: [chapter('walk', ['one'])]};
const nothing = {number: 0, ready: true, chapters: []};

/** Where a reader goes on, in words: chapter, chapter/step, or chapter/check. */
function place(blocks) {
  const next = goOn([nothing, rig, leg, later], blocks);
  return typeof next === 'string' || !next ? next : [next.chapter.name, next.step?.name ?? (next.check && 'check')].filter(Boolean).join('/');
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

test('a chapter is done when the lines of its check are ticked', () => {
  const needs = [`${done('build')}:1`, `${done('build')}:2`], more = {now: tick('2027-02-02'), newest: 'c', done: done('build'), needs};
  let kept = change(null, 'build#plate', true, more);
  assert.deepEqual([kept.first.day, kept.seen], ['2027-02-02', 'c'], 'The first tick keeps its day and the newest change');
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

test('changes are new until a reader has seen them', () => {
  const entry = (slug, here = true) => ({slug, title: slug, here}), entries = [entry('d'), entry('c', false), entry('b'), entry('a')];
  const news = (seen, ticks = ['build#plate']) => unread(block(ticks, {seen}), entries).map(({slug}) => slug);
  assert.deepEqual(news('d'), []);
  assert.deepEqual(news('b'), ['d'], 'Only what concerns this page');
  assert.deepEqual(news('gone'), ['d', 'b'], 'All but the day on which the list began');
  assert.deepEqual(news('a', []), [], 'Without a tick nothing is new');
  assert.deepEqual(unread(null, entries), []);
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
  const set = (store, name) => store.update('rig', {}, block => change(block, name, true, {now: tick(), newest: 'a'})), names = store => Object.keys(store.useBlocks({rig: {}}).rig?.ticks ?? {});
  const one = open(storage), two = open(storage);
  set(one, 'build#plate');
  set(two, 'build#coil');
  assert.deepEqual(names(one), ['build#plate', 'build#coil'], 'A second tab adds its tick and drops none');
  assert.equal(one.useLoose(), false);

  // A later version of the site may keep more. This one shows nothing and leaves it alone.
  const newer = '{"v":2,"more":true}';
  kept.set('mesozoic_build:rig', newer);
  set(one, 'build#motor');
  assert.deepEqual([kept.get('mesozoic_build:rig'), names(one)], [newer, []]);
  kept.set('mesozoic_build:rig', 'broken');
  set(one, 'build#motor');
  assert.deepEqual(names(two), ['build#motor']);

  const no = () => { throw new Error('storage is off'); };
  for (const off of [{getItem: no, setItem: no, removeItem: no}, {getItem: () => null, setItem: no, removeItem() {}}]) {
    const store = open(off);
    assert.equal(store.useLoose(), false, 'Nobody is told before the first tick');
    set(store, 'build#plate');
    set(store, 'build#coil');
    assert.deepEqual([names(store), store.useLoose()], [['build#plate', 'build#coil'], true]);
    store.update('rig', {}, () => null);
    assert.deepEqual([names(store), store.useLoose()], [[], false]);
  }
});

test('the browser and the plugin use the same name for a chapter that is done', () => {
  assert.equal(CHECK, createRequire(import.meta.url)('../plugins/guide-words.cjs').CHECK);
});
