import {createContext, useContext, useMemo, useSyncExternalStore} from 'react';
import {CHECK, change, isNewer, parse, seenOf, unread, type Again, type Block, type Changes, type Stage, type Step} from './ticks';

/** What plugins/build-guides.cjs says about a page of a guide. */
export interface GuideFacts {
  robot: {id: string; name: string; address: string}; builds: string;
  kind: 'overview' | 'safety' | 'stages' | 'changes' | 'license' | 'chapter' | 'list'; name: string;
  /** Under this name the browser keeps the ticks of the page: its block, or the robot. */
  block: string; blocks: Record<string, Changes>;
  steps: Step[]; later?: string[]; needs: string[]; rows: string[]; csv?: {address: string; day: string};
  stage?: {number: number; name: string}; again?: Again; stages?: LadderStage[];
  draft: boolean; day: string; commit: string; source: string; home: string; license: {name: string; address: string};
}
export interface LadderStage extends Stage {
  brings: string; state: string; links?: {words: string; address: string}[]; costs: {low: string; likely: string; high: string} | null;
  begin?: {address: string; words: string}; before?: {address: string; words: string};
}

export const Guide = createContext<GuideFacts | null>(null);
export const useGuide = () => useContext(Guide)!;

const PREFIX = 'mesozoic_build:', listeners = new Set<() => void>();
/** Where the browser keeps nothing, the ticks hold here until the page is closed. */
const loose = new Map<string, string>();

function read(key: string): string | null {
  try { return loose.get(key) ?? localStorage.getItem(PREFIX + key); } catch { return null; }
}

/** Reads again before it writes: the guide may be open in another tab too. */
export function update(key: string, renamed: Changes['renamed'], next: (block: Block | null) => Block | null) {
  const text = read(key), block = next(parse(text, renamed));
  if (isNewer(text)) return;
  try {
    if (block) localStorage.setItem(PREFIX + key, JSON.stringify(block)); else localStorage.removeItem(PREFIX + key);
    loose.delete(key);
  } catch { if (block) loose.set(key, JSON.stringify(block)); else loose.delete(key); }
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  addEventListener('storage', listener);
  return () => { listeners.delete(listener); removeEventListener('storage', listener); };
}

/** The ticks of some blocks. Before the page has woken up there are none. */
export function useBlocks(renamed: Record<string, Changes['renamed']>): Record<string, Block | null> {
  const names = Object.keys(renamed), all = useSyncExternalStore(subscribe, () => JSON.stringify(names.map(read)), () => '[]');
  return useMemo(() => { const texts = JSON.parse(all) as (string | null)[]; return Object.fromEntries(names.map((name, i) => [name, parse(texts[i] ?? null, renamed[name])])); }, [all, names.join()]);
}

const never = () => () => {};
/** False in the page as it was built, true once it can be used. */
export const useAwake = () => useSyncExternalStore(never, () => true, () => false);
/** What is wrong with the ticks of a block, if anything: the browser keeps none, or a later version of this page has written them. */
export function useTrouble(key: string): 'loose' | 'newer' | null {
  const trouble = () => {
    try { return isNewer(localStorage.getItem(PREFIX + key)) ? 'newer' : loose.size ? 'loose' : null; } catch { return 'loose'; }
  };
  return useSyncExternalStore(subscribe, trouble, () => null);
}

/** The reader's day, not that of Greenwich. */
export const today = () => { const now = new Date(); return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };

/** Reads and sets the ticks of this page. */
export function useTicks() {
  const {name: page, block: key, blocks, commit, needs} = useGuide(), {renamed, entries} = blocks[key], block = useBlocks({[key]: renamed})[key];
  const full = (name: string) => `${page}#${name}`;
  /** Several at once, and the last one counts as the last. */
  const set = (names: string[], on: boolean) => update(key, renamed, block => names.reduce<Block | null>((block, name) =>
    change(block, full(name), on, {now: {day: today(), commit}, entries, done: full(CHECK), needs: needs.map(full)}), block));
  return {block, has: (name: string) => Boolean(block && full(name) in block.ticks), set};
}

/** When the reader has read Safety. Undefined if they have not, or if it has changed since. */
export function useSafety() {
  const {robot, blocks, commit} = useGuide(), key = `robot/${robot.id}`, {renamed, entries, address} = blocks[key], block = useBlocks({[key]: renamed})[key];
  const before = block?.ticks['safety#read'], changed = before ? unread(block, entries) : [];
  return {
    read: changed.length ? undefined : before?.day, before: before?.day, changed, address,
    set: (on: boolean) => update(key, renamed, block => ({...change(block, 'safety#read', on, {now: {day: today(), commit}, entries}), seen: seenOf(entries)})),
  };
}
