// The ticks of a reader, as rules without a browser. store.ts keeps them.
//
// The browser has one entry for each block of chapters, so that the motor rig ticked under one robot is ticked under
// the next one. A tick is called CHAPTER#STEP, and #check-before-you-go-on says that the chapter is done. Names come
// from the words of the guide, never from numbers, so a tick stays when a new version puts another step in between.

export interface Tick { day: string; commit: string }
export interface Block { v: 1; first: Tick; seen?: string; ticks: Record<string, Tick> }
/** An entry of "What has changed". `here`: it concerns the page or the block that asks. */
export interface Entry { slug: string; title: string; urgent?: string; here: boolean }
export interface Changes { address: string; renamed: Record<string, string | null>; entries: Entry[] }

export interface Step { name: string; label: string; slug: string }
/** A chapter that nobody has written yet has only a title. */
export interface Chapter { title: string; name?: string; address?: string; steps?: Step[]; check?: boolean; rows?: string[] }
export interface Stage { number: number; name: string; ready: boolean; block?: string; chapters: Chapter[] }
export interface Place { chapter: Chapter; step?: Step; check?: boolean }

export const CHECK = 'check-before-you-go-on';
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
    const {v, first, seen, ticks} = JSON.parse(text!) as Block;
    if (v !== 1 || !isTick(first) || !Object.values(ticks).every(isTick)) return null;
    const now = Object.entries(ticks).map(([name, tick]) => [nameNow(name, renamed), tick] as const).filter(([name]) => name);
    return {v, first, seen, ticks: Object.fromEntries(now)};
  } catch { return null; }
}

/** The block after a click. `needs` are the ticks that make a chapter done, and `done` is the name for that. */
export function change(block: Block | null, name: string, on: boolean, {now, newest, done, needs = []}: {now: Tick; newest: string; done?: string; needs?: string[]}): Block {
  const next: Block = block ? {...block, ticks: {...block.ticks}} : {v: 1, first: now, seen: newest, ticks: {}};
  const put = (name: string, on: boolean) => { delete next.ticks[name]; if (on) next.ticks[name] = now; }; // The last one stands last.
  put(name, on);
  if (done && needs.includes(name) && (!on || needs.every(name => name in next.ticks))) put(done, on);
  return next;
}

/** The entries that a reader has not seen: those above the one that was the newest when they began or last looked. */
export function unread(block: Block | null, entries: Entry[]): Entry[] {
  if (!block || !Object.keys(block.ticks).length) return [];
  const seen = entries.findIndex(({slug}) => slug === block.seen);
  return entries.slice(0, seen).filter(({here}) => here); // Without that entry: all but the last one, the day on which the list began.
}

/** The step to go on with in a chapter: the first open one after `last`. Without boxes in its check, any open one is left to do. */
export function openStep({name, steps = [], check}: Chapter, ticks: Block['ticks'], last: string): Step | undefined {
  const open = (step: Step) => !(`${name}#${step.name}` in ticks), place = last.split('#')[1].split(':')[0], from = steps.findIndex(({name}) => name === place);
  return (place === CHECK ? undefined : steps.slice(Math.max(from, 0)).find(open)) ?? (check ? undefined : steps.find(open));
}

/** How many chapters of a stage there are, and how many of them are done. An order list is none. */
export function chaptersOf({chapters}: Stage, block?: Block | null) {
  const written = chapters.filter(({name, rows}) => name && !rows);
  return {written, all: chapters.filter(({rows}) => !rows).length, done: written.filter(({name}) => block && `${name}#${CHECK}` in block.ticks).length};
}

/** Where a reader goes on: after the last tick. "done" when everything that is ready is done, null without any tick. */
export function goOn(stages: Stage[], blocks: Record<string, Block | null>): Place | 'done' | null {
  const ready = stages.filter(({ready, block, chapters}) => ready && block && chapters.some(({name}) => name));
  const begun = ready.map(stage => ({stage, ticks: Object.entries(blocks[stage.block!]?.ticks ?? {}).filter(([name]) => stage.chapters.some(chapter => chapter.name === name.split('#')[0]))}))
    .filter(({ticks}) => ticks.length);
  if (!begun.length) return null;
  const {stage, ticks} = begun.reduce((a, b) => b.ticks.at(-1)![1].day >= a.ticks.at(-1)![1].day ? b : a);
  const chapterOf = (tick: string) => stage.chapters.find(({name}) => name === tick.split('#')[0])!;
  const last = ticks.map(([name]) => name).filter(name => !chapterOf(name).rows).at(-1); // What lies on the table says nothing about where somebody works.
  if (!last) return {chapter: chapterOf(ticks[0][0])};
  const kept = blocks[stage.block!]!.ticks, chapter = chapterOf(last), isDone = `${chapter.name}#${CHECK}` in kept, step = openStep(chapter, kept, last);
  if (step && !isDone) return {chapter, step};
  if (!isDone) return {chapter, check: true};
  const {written} = chaptersOf(stage), here = written.indexOf(chapter), at = ready.indexOf(stage);
  const rest = [...written.slice(here + 1), ...written.slice(0, here)].map(chapter => ({chapter, stage}));
  const later = [...ready.slice(at + 1), ...ready.slice(0, at)].flatMap(stage => chaptersOf(stage).written.map(chapter => ({chapter, stage})));
  const next = [...rest, ...later].find(({chapter, stage}) => !(`${chapter.name}#${CHECK}` in (blocks[stage.block!]?.ticks ?? {})));
  return next ? {chapter: next.chapter} : 'done';
}
