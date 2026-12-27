// The ticks of a reader, as rules without a browser. store.ts keeps them.
//
// The browser has one entry for each block of chapters, so that the motor rig ticked under one robot is ticked under
// the next one. A tick is called CHAPTER#STEP, and #check-before-you-go-on says that the chapter is done. Names come
// from the words of the guide, never from numbers, so a tick stays when a new version puts another step in between.

export interface Tick { day: string; commit: string }
/** `seen`: the changes that the reader knows, and how urgent each was then. `again`: when they began with a further motor. */
export interface Block { v: 1; first: Tick; seen: Record<string, string>; again?: Tick; ticks: Record<string, Tick> }
/** An entry of "What has changed". `here`: it concerns the page or the block that asks. */
export interface Entry { slug: string; title: string; urgent?: string; here: boolean }
/** `owner`: the robot to whom this list belongs, if it is another one. */
export interface Changes { address: string; owner?: string; renamed: Record<string, string | null>; entries: Entry[] }

export interface Step { name: string; label: string; slug: string }
/** A chapter that nobody has written yet has only a title. */
export interface Chapter { title: string; name?: string; address?: string; steps?: Step[]; check?: boolean; rows?: string[] }
/** What each further motor of a stage goes through once more, in this order, and where it begins. */
export interface Again { what: string; begin: {address: string; words: string}; places: {chapter: string; step?: string; address: string; words: string}[] }
export interface Stage { number: number; name: string; ready: boolean; block?: string; chapters: Chapter[]; again?: Again }
/** `begin`: a further motor begins there, before it comes to this place. */
export interface Place { stage: Stage; chapter: Chapter; step?: Step; check?: boolean; begin?: Again['begin'] }

export const CHECK = 'check-before-you-go-on';
/** How urgent a change is, as in plugins/guide-words.cjs. */
export const URGENT = ['Stop', 'Before you go on', 'If you like'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-12-24" as people read it: 24 Dec 2026. */
export function readable(day: string): string {
  const [year, month, date] = day.split('-').map(Number);
  return `${date} ${MONTHS[month - 1]} ${year}`;
}

/** The name that a tick has in this version. Null if what it stood for is gone. */
function nameNow(name: string, renamed: Changes['renamed']): string | null {
  const [place, line] = name.split(':'), [chapter, step] = place.split('#');
  const now = place in renamed ? renamed[place] : chapter in renamed ? renamed[chapter] && `${renamed[chapter]}#${step}` : place;
  return now && (line ? `${now}:${line}` : now);
}

/** Written by a later version of this website, which must find it as it was. */
export const isNewer = (text: string | null) => { try { return JSON.parse(text!).v > 1; } catch { return false; } };

/** What the browser has kept. Anything broken counts as nothing, and the next tick writes it anew. */
export function parse(text: string | null, renamed: Changes['renamed'] = {}): Block | null {
  const isTick = (tick: unknown) => typeof (tick as Tick | null)?.day === 'string';
  try {
    const {v, first, seen, again, ticks} = JSON.parse(text!) as Block;
    if (v !== 1 || !isTick(first) || !Object.values(ticks).every(isTick)) return null;
    const now = Object.entries(ticks).map(([name, tick]) => [nameNow(name, renamed), tick] as const).filter(([name]) => name);
    return {v, first, seen: seen && typeof seen === 'object' ? seen : {}, ...isTick(again) && {again}, ticks: Object.fromEntries(now)};
  } catch { return null; }
}

/** Has somebody begun with this block? Whoever goes on with a further motor may have no tick for a moment. */
export const hasBegun = (block?: Block | null): block is Block => Boolean(block && (block.again || Object.keys(block.ticks).length));

/** What a reader has seen who looks at the changes now. */
export const seenOf = (entries: Entry[]): Block['seen'] => Object.fromEntries(entries.map(({slug, urgent = ''}) => [slug, urgent]));

/** The block after a click. `needs` are the ticks that make a chapter done, and `done` is the name for that. */
export function change(block: Block | null, name: string, on: boolean, {now, entries, done, needs = []}: {now: Tick; entries: Entry[]; done?: string; needs?: string[]}): Block {
  const next: Block = block ? {...block, ticks: {...block.ticks}} : {v: 1, first: now, seen: seenOf(entries), ticks: {}};
  const put = (name: string, on: boolean) => { delete next.ticks[name]; if (on) next.ticks[name] = now; }; // The last one stands last.
  put(name, on);
  if (done && needs.includes(name) && (!on || needs.every(name => name in next.ticks))) put(done, on);
  return next;
}

/** The entries that a reader has not seen, and those that are more urgent now than they were then. */
export function unread(block: Block | null, entries: Entry[]): Entry[] {
  if (!hasBegun(block)) return [];
  const weight = (urgent?: string) => URGENT.includes(urgent!) ? URGENT.length - URGENT.indexOf(urgent!) : 0; // Nothing for the day on which the list began.
  return entries.filter(({slug, urgent, here}) => here && weight(urgent) > weight(block.seen[slug]));
}

/** What says "Stop" to everybody who works on this block. It stands there until the entry says something else. */
export const stopsOf = ({entries}: Changes) => entries.filter(({urgent, here}) => here && urgent === 'Stop');

/** The step to go on with in a chapter: the first open one after `last`. Without boxes in its check, any open one is left to do. */
export function openStep({name, steps = [], check}: Chapter, ticks: Block['ticks'], last: string): Step | undefined {
  const open = (step: Step) => !(`${name}#${step.name}` in ticks), place = last.split('#')[1].split(':')[0], from = steps.findIndex(({name}) => name === place);
  return (place === CHECK ? undefined : steps.slice(Math.max(from, 0)).find(open)) ?? (check ? undefined : steps.find(open));
}

/** The steps of a chapter that a further motor goes through once more, if it does not go through the whole chapter. */
export const stepsAgain = (again: Again | undefined, name?: string) => again?.places.flatMap(({chapter, step}) => chapter === name && step ? [step] : []) ?? [];
/** Is a chapter done? When a further motor has begun, the steps that it goes through once more need a new tick. */
export const isDone = (name: string | undefined, block: Block | null | undefined, again: string[] = []) =>
  Boolean(block && `${name}#${CHECK}` in block.ticks && (!block.again || again.every(step => `${name}#${step}` in block.ticks)));
/** Has one motor been through all of it? Then the next one can begin. */
export const isOneDone = (again: Again | undefined, block: Block | null | undefined) =>
  Boolean(again?.places.every(({chapter}) => isDone(chapter, block, stepsAgain(again, chapter))));

const isIn = ({places}: Again, tick: string) => places.some(({chapter, step}) => step ? tick.split(':')[0] === `${chapter}#${step}` : tick.split('#')[0] === chapter);
/** The block when a further motor begins: without the ticks of the places that it goes through once more, and with all others. */
export const beginAgain = (block: Block, again: Again, now: Tick): Block =>
  ({...block, again: now, ticks: Object.fromEntries(Object.entries(block.ticks).filter(([name]) => !isIn(again, name)))});

/** How many chapters of a stage there are, and how many of them are done. An order list is none. */
export function chaptersOf({chapters, again}: Stage, block?: Block | null) {
  const written = chapters.filter(({name, rows}) => name && !rows);
  return {written, all: chapters.filter(({rows}) => !rows).length, done: written.filter(({name}) => isDone(name, block, stepsAgain(again, name))).length};
}

/**
 * Where a reader goes on: after the last tick. Null without any tick, and no `next` when everything that is ready is
 * done. `turn` is a stage in which one motor has been through everything, so that a further one can begin.
 */
export function goOn(stages: Stage[], blocks: Record<string, Block | null>): {next?: Place; turn?: Stage & {again: Again}} | null {
  const ready = stages.filter(({ready, block, chapters}) => ready && block && chapters.some(({name}) => name));
  const begun = ready.map(stage => ({stage, ticks: Object.entries(blocks[stage.block!]?.ticks ?? {}).filter(([name]) => stage.chapters.some(chapter => chapter.name === name.split('#')[0]))}))
    .map(({stage, ticks}) => ({stage, ticks, day: [ticks.at(-1)?.[1].day, blocks[stage.block!]?.again?.day].filter(Boolean).sort().at(-1)!})).filter(({day}) => day);
  if (!begun.length) return null;
  const {stage, ticks} = begun.reduce((a, b) => b.day >= a.day ? b : a), {again} = stage, block = blocks[stage.block!]!;
  const chapterOf = (tick: string) => stage.chapters.find(({name}) => name === tick.split('#')[0])!, isOpen = ({stage, chapter: {name}}: Place) => !isDone(name, blocks[stage.block!], stepsAgain(stage.again, name));
  /** The check of this chapter is done, but not a step that a further motor goes through once more. */
  const openAgain = ({stage, chapter: {name, steps}}: Place) => {
    const {ticks} = blocks[stage.block!] ?? {ticks: {}};
    return `${name}#${CHECK}` in ticks ? steps?.find(step => stepsAgain(stage.again, name).includes(step.name) && !(`${name}#${step.name}` in ticks)) : undefined;
  };
  if (again && block.again && !ticks.some(([name]) => isIn(again, name))) { // A further motor has begun, and nothing of it is ticked yet.
    const place = {stage, chapter: chapterOf(again.places[0].chapter)};
    return {next: {...place, step: openAgain(place), begin: again.begin}};
  }
  const last = ticks.map(([name]) => name).filter(name => !chapterOf(name).rows).at(-1); // What lies on the table says nothing about where somebody works.
  if (!last) return {next: {stage, chapter: chapterOf(ticks[0][0])}};
  const place = {stage, chapter: chapterOf(last)};
  if (isOpen(place)) {
    const step = openAgain(place) ?? openStep(place.chapter, block.ticks, last);
    return {next: {...place, ...step ? {step} : {check: true}}};
  }
  const {written} = chaptersOf(stage), here = written.indexOf(place.chapter), at = ready.indexOf(stage);
  const rest = [...written.slice(here + 1), ...written.slice(0, here)].map(chapter => ({chapter, stage}));
  const later = [...ready.slice(at + 1), ...ready.slice(0, at)].flatMap(stage => chaptersOf(stage).written.map(chapter => ({chapter, stage})));
  const next = [...rest, ...later].find(isOpen);
  return {...next && {next: {...next, step: openAgain(next)}}, ...again && isOneDone(again, block) && {turn: {...stage, again}}};
}
