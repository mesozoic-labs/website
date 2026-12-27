import {useEffect, useRef, useState, type ChangeEvent, type ComponentProps, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import {useHistory} from '@docusaurus/router';
import Heading from '@theme/Heading';
import {today, update, useAwake, useBlocks, useGuide, useSafety, useTicks, useTrouble} from './store';
import {CHECK, beginAgain, hasBegun, isDone, isOneDone, lastIn, lower, named, openBefore, openStep, readable, seenOf, stepsAgain, unread, type Again, type Entry} from './ticks';
import styles from './styles.module.css';

/** "Show only what is missing" takes a row away when it is ticked. The keyboard goes on at the next one that is left. */
function focusNext(box: HTMLInputElement) {
  const preventScroll = !box.matches(':focus-visible'), isSeen = (box: HTMLInputElement) => box.getClientRects().length > 0;
  requestAnimationFrame(() => {
    const boxes = Array.from(document.querySelectorAll<HTMLInputElement>('main input[type=checkbox]'));
    if (!isSeen(box)) (boxes.slice(boxes.indexOf(box)).find(isSeen) ?? boxes.filter(isSeen).at(-1))?.focus({preventScroll});
  });
}

/** What stands on Safety has to be true each time. A tick from last week would say that it is true today, so none stays there. */
function Box({name, label}: {name: string; label?: string}) {
  const {has, set} = useTicks(), kept = useGuide().kind !== 'safety' && {checked: has(name), onChange: ({target}: ChangeEvent<HTMLInputElement>) => { set([name], target.checked); focusNext(target); }};
  return <input type="checkbox" autoComplete="off" disabled={!useAwake()} aria-label={label} {...kept} />;
}

/** A line with a box, or the box of a row in an order list. */
export function TickBox({name, label, children}: {name: string; label?: string; children?: ReactNode}) {
  return label ? <Box name={name} label={label} /> : <label className={styles.tick}><Box name={name} /><span>{children}</span></label>;
}

/** Below each step: a wide bar to tick, also with dirty hands. */
export function StepBar({name, label, help}: {name: string; label: string; help: string}) {
  const guide = useGuide(), {block, set} = useTicks(), bar = useRef<HTMLLabelElement>(null), open = block ? openBefore({title: '', ...guide}, block.ticks, name) : [];
  return (
    <div data-added="">
      <div className={styles.step}>
        <label ref={bar}><Box name={name} /> <span>{label} is done</span></label>
        <Link to={help}>Something wrong or unclear<span className="sr-only"> in {lower(label)}</span>?</Link>
      </div>
      {open.length > 0 && <p className={`${styles.quiet} ${styles.open} ${styles.onlyScreen}`}>{named(open)} still open. <button type="button" onClick={() => {
        set([...open.map(({name}) => name), name], true);
        bar.current?.querySelector('input')?.focus();
      }}>Tick {open.length > 1 ? 'them' : 'it'} too</button></p>}
    </div>
  );
}

/** The heading of a step. With its tick it carries a check mark. */
export function StepHeading({name, ...props}: ComponentProps<typeof Heading> & {name: string}) {
  return <Heading {...props} className={`${styles.mark} ${useTicks().has(name) ? styles.done : ''}`} />;
}

/** Where the ticks are, or what is wrong with them. */
export function Kept({block, fine}: {block: string; fine?: string}) {
  const trouble = useTrouble(block);
  return trouble === 'newer' ? <p>This page is older than your ticks. Load it again.</p>
    : trouble ? <p>This browser does not keep your ticks. They are gone when you close the page.</p> : fine ? <p>{fine}</p> : null;
}
/** The words that explain the ticks, wherever there is room for them. Seven days of using Safari without a visit, to be exact. */
export const KEPT = 'Your ticks stay in this browser and go nowhere. Safari forgets them after seven days without a visit. A page that you print keeps them.';

const Entries = ({entries, address}: {entries: Entry[]; address: string}) => (
  <ul>{entries.map(({slug, title, urgent}) => <li key={slug}><Link to={`${address}#${slug}`}>{title}</Link> ({urgent})</li>)}</ul>
);

/** The red box of the overview, whole until the reader has read Safety. On paper it is always whole. */
export function RedBox({children}: {children: ReactNode}) {
  const {robot} = useGuide(), {read} = useSafety();
  return (
    <div data-added="">
      {read && <p className={`${styles.quiet} ${styles.onlyScreen}`}>You read <Link to={`${robot.address}/safety`}>Safety</Link> on {readable(read)}.</p>}
      <div className={read && styles.onlyPaper}>{children}</div>
    </div>
  );
}

/** The button that makes room for the ticks of the next motor. It says before what it takes away, and what stays. */
function Begin({block: key, again}: {block: string; again: Again}) {
  const {blocks, commit} = useGuide(), {push} = useHistory(), {what, begin, places} = again, words = places.map(({words}) => words);
  const start = () => {
    if (!confirm(`Take away your ticks of ${words.slice(0, -1).join('; ')}${words.length > 1 ? ' and ' : ''}${words.at(-1)}? No others, and what you have measured stays in its files.`)) return;
    update(key, blocks[key].renamed, block => block && beginAgain(block, again, {day: today(), commit}));
    push(begin.address);
  };
  return <button type="button" onClick={start}>Begin with the next {what}</button>;
}

/** One motor has been through everything that is done with each of them. Where the next one begins, and what it goes through once more. */
export function Turn({block, again}: {block: string; again: Again}) {
  const {what, begin, places} = again;
  return (
    <>
      <p className={styles.goOn}>This {what} is done.</p>
      <p>The next {what} begins with <Link to={begin.address}>{begin.words}</Link>. Then it goes once more through:</p>
      <ul>{places.map(({address, words}) => <li key={address}><Link to={address}>{words}</Link></li>)}</ul>
      <p>The button takes away your ticks of these places, and no others. What you have measured stays in its files. <Begin block={block} again={again} /></p>
    </>
  );
}

/** Below the title: how to use the boxes, then how far the reader is, always in the same place and as high. What has changed for them stands above it. */
export function Progress() {
  const guide = useGuide(), {kind, name, block: key, blocks, steps, needs, again} = guide, {block, has} = useTicks(), {before, changed, address} = useSafety(), awake = useAwake(), trouble = useTrouble(key);
  if (kind === 'safety' && before && changed.length) return <div className={styles.panel}><p>Changed since you read this page on {readable(before)}:</p><Entries entries={changed} address={address} /></div>;
  const news = ['chapter', 'list'].includes(kind) ? unread(block, blocks[key].entries) : [], chapter = {...guide, title: '', check: needs[0]?.startsWith(CHECK)}, ticks = block?.ticks ?? {};
  const last = lastIn(chapter, ticks), more = stepsAgain(again, name), done = steps.filter(({name}) => has(name)).length;
  const finished = isDone(name, block, more) && [CHECK, ...more].flatMap(step => ticks[`${name}#${step}`]?.day ?? []).sort().at(-1);
  // After the check, only a step can be open that the next motor goes through once more.
  const once = has(CHECK) && steps.find(({name}) => more.includes(name) && !has(name)), next = last && openStep(chapter, ticks, last) || steps.find(({name}) => !has(name));
  const far = !last ? `Tick each ${steps.length ? 'step when it is done' : 'line of the check when it is true'}.${trouble ? '' : ' This device remembers it.'}`
    : again && isOneDone(again, block) ? <>This {again.what} is done. <Begin block={key} again={again} /></>
      : finished ? `You finished this chapter on ${readable(finished)}${again ? `, with one ${again.what}` : ''}.${needs.every(has) ? '' : ' Its check has other words since then.'}`
        : once ? <>The next {again!.what} goes through {lower(once.label)} once more. <Link to={`#${once.slug}`}>Go on with {lower(once.label)}</Link></>
          : next ? <>{done} of {steps.length} steps done. <Link to={`#${next.slug}`}>Go on with {lower(next.label)}</Link></>
            : <>{steps.length > 0 && `All ${steps.length} steps done. `}Next: <Link to={`#${CHECK}`}>Check before you go on</Link></>;
  return !news.length && (kind !== 'chapter' || !needs.length) ? null : (
    <div className={styles.panel}>
      {news.length > 0 && <><p>Changed since you began on {readable(block!.first.day)}:</p><Entries entries={news} address={blocks[key].address} /></>}
      {kind === 'chapter' && needs.length > 0 && trouble !== 'newer' && <p className={styles.far} style={{visibility: awake ? undefined : 'hidden'}}><span>{far}</span></p>}
      <Kept block={key} />
    </div>
  );
}

const daysSince = (day: string) => Math.round((Date.parse(today()) - Date.parse(day)) / 86_400_000);

/** Above an order list: how much is there, and how old the prices are. The styles hide the rows that are ticked. */
export function ListBar() {
  const {rows, csv, block} = useGuide(), {has} = useTicks(), days = useAwake() ? daysSince(csv!.day) : 0;
  return (
    <div className={styles.panel} data-added="">
      <p>You have {rows.filter(has).length} of {rows.length}. <label className={styles.only}><input type="checkbox" disabled={!useAwake()} /> Show only what is missing</label></p>
      <p><a href={csv!.address} download="">The list for a spreadsheet (CSV)</a></p>
      <p>Prices read from {readable(csv!.day)} on{days > 1 && `, up to ${days} days ago`}. Ask before you pay.</p>
      <Kept block={block} fine={`Tick a part when it lies on your table, not when you order it. ${KEPT}`} />
    </div>
  );
}

/** The end of Safety. Whoever ticks it sees the red box as one line from then on, until this page changes. */
export function ReadSafety() {
  const {read, set} = useSafety(), awake = useAwake();
  return <div className={styles.step} data-added=""><label><input type="checkbox" checked={Boolean(read)} disabled={!awake} onChange={({target}) => set(target.checked)} /> <span>I have read this page</span></label></div>;
}

/** The entries of "What has changed" that this reader has not seen, in all blocks of the robot in which they have a tick, by the page on which they stand. */
export function useNews() {
  const {robot, blocks} = useGuide(), keys = Object.keys(blocks).filter(key => key !== `robot/${robot.id}`);
  const kept = useBlocks(Object.fromEntries(keys.map(key => [key, blocks[key].renamed]))), begun = keys.filter(key => hasBegun(kept[key]));
  const lists = [...new Set(begun.map(key => blocks[key].address))].map(address => {
    const here = begun.filter(key => blocks[key].address === address), entries = here.flatMap(key => unread(kept[key], blocks[key].entries));
    return {address, owner: blocks[here[0]].owner, entries: entries.filter(({slug}, i) => entries.findIndex(other => other.slug === slug) === i)};
  }).filter(({entries}) => entries.length);
  /** Only what stands on this page has been seen. A robot can share a block, and its changes stand in the list of its owner. */
  const see = (address: string) => begun.filter(key => blocks[key].address === address).forEach(key => update(key, blocks[key].renamed, block => block && {...block, seen: seenOf(blocks[key].entries)}));
  return {kept, begun, lists, see};
}

export const changesThat = (number: number) => `${number} ${number === 1 ? 'change' : 'changes'} that a builder has to know`;

/** Stands where a button has done its work and is gone, so that the keyboard goes on from there. */
export function Said({children}: {children: ReactNode}) {
  const place = useRef<HTMLParagraphElement>(null);
  useEffect(() => { place.current?.focus(); }, []);
  return <p ref={place} tabIndex={-1} className={styles.panel}>{children}</p>;
}

export function News() {
  const {lists, see} = useNews(), here = useGuide().home, own = lists.find(({address}) => address === here), others = lists.filter(({address}) => address !== here), [seen, setSeen] = useState(false);
  return (
    <>
      {own ? <div className={styles.panel}><p>New for you:</p><Entries entries={own.entries} address={here} /><p><button type="button" onClick={() => { see(here); setSeen(true); }}>I have seen this</button></p></div>
        : seen && <Said>You have seen everything that is new on this page.</Said>}
      {others.map(({address, owner, entries}) => <p key={address} className={styles.panel}>New for you in the list of the {owner}: <Link to={address}>{changesThat(entries.length)}</Link></p>)}
    </>
  );
}

export function NewForYou({name}: {name: string}) {
  const here = useGuide().home;
  return useNews().lists.some(({address, entries}) => address === here && entries.some(({slug}) => slug === name)) ? <p className={styles.new}>New for you</p> : null;
}
