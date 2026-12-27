import type {ChangeEvent, ComponentProps, ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import {today, update, useAwake, useBlocks, useGuide, useLoose, useSafety, useTicks} from './store';
import {CHECK, openStep, readable, unread, type Entry} from './ticks';
import styles from './styles.module.css';

/** "Step 5" inside a sentence: step 5. */
export const lower = (label: string) => label.replace(/^(Step|Part)/, word => word.toLowerCase());

/** What stands on Safety has to be true each time. A tick from last week would say that it is true today, so none stays there. */
function Box({name, label}: {name: string; label?: string}) {
  const {has, set} = useTicks(), kept = useGuide().kind !== 'safety' && {checked: has(name), onChange: ({target}: ChangeEvent<HTMLInputElement>) => set(name, target.checked)};
  return <input type="checkbox" autoComplete="off" disabled={!useAwake()} aria-label={label} {...kept} />;
}

/** A line with a box, or the box of a row in an order list. */
export function TickBox({name, label, children}: {name: string; label?: string; children?: ReactNode}) {
  return label ? <Box name={name} label={label} /> : <label className={styles.tick}><Box name={name} /><span>{children}</span></label>;
}

/** Below each step: a wide bar to tick, also with dirty hands. */
export function StepBar({name, label, help}: {name: string; label: string; help: string}) {
  return (
    <div className={styles.step} data-added="">
      <label><Box name={name} /> <span>{label} is done</span></label>
      <Link to={help}>Something wrong or unclear<span className="sr-only"> in {lower(label)}</span>?</Link>
    </div>
  );
}

/** The heading of a step. With its tick it carries a check mark. */
export function StepHeading({name, ...props}: ComponentProps<typeof Heading> & {name: string}) {
  return <Heading {...props} className={useTicks().has(name) ? styles.done : undefined} />;
}

function Loose() {
  return useLoose() ? <p>This browser does not keep your ticks. They are gone when you close the page.</p> : null;
}

const Entries = ({entries, address}: {entries: Entry[]; address: string}) => (
  <ul>{entries.map(({slug, title, urgent}) => <li key={slug}><Link to={`${address}#${slug}`}>{title}</Link> ({urgent})</li>)}</ul>
);

/** The red box of the overview, whole until the reader has read Safety. On paper it is always whole. */
export function RedBox({children}: {children: ReactNode}) {
  const {robot} = useGuide(), {read} = useSafety();
  return (
    <div data-added="">
      {read && <p className={styles.quiet}>You read <Link to={`${robot.address}/safety`}>Safety</Link> on {readable(read)}.</p>}
      <div className={read && styles.onlyPaper}>{children}</div>
    </div>
  );
}

/** Below the title, for somebody with ticks: what has changed for them, and how far they are. */
export function Progress() {
  const {kind, name, block: key, blocks, steps, needs, rows} = useGuide(), {block, has} = useTicks(), {before, changed, address} = useSafety();
  if (kind === 'safety' && before && changed.length) return <div className={styles.panel}><p>Changed since you read this page on {readable(before)}:</p><Entries entries={changed} address={address} /></div>;
  if (!block || !['chapter', 'list'].includes(kind)) return null;
  const news = unread(block, blocks[key].entries), done = steps.filter(({name}) => has(name)).length, check = needs[0]?.startsWith(CHECK);
  const last = Object.keys(block.ticks).filter(tick => tick.startsWith(`${name}#`)).at(-1), step = last && openStep({title: '', name, steps, check}, block.ticks, last);
  const finished = block.ticks[`${name}#${CHECK}`], next = step || steps.find(({name}) => !has(name));
  return !news.length && !last ? null : (
    <div className={styles.panel}>
      {news.length > 0 && <><p>Changed since you began on {readable(block.first.day)}:</p><Entries entries={news} address={blocks[key].address} /></>}
      {last && !rows.length && (finished
        ? <p>You finished this chapter on {readable(finished.day)}.{!needs.every(has) && ' Its check has other words since then.'}</p>
        : next ? <p>{done} of {steps.length} steps done. <Link to={`#${next.slug}`}>Go on with {lower(next.label)}</Link></p>
          : check && <p>{steps.length > 0 && `All ${steps.length} steps done. `}Next: <Link to={`#${CHECK}`}>Check before you go on</Link></p>)}
      <Loose />
    </div>
  );
}

const daysSince = (day: string) => Math.round((Date.parse(today()) - Date.parse(day)) / 86_400_000);

/** Above an order list: how much is there, and how old the prices are. The styles hide the rows that are ticked. */
export function ListBar() {
  const {rows, csv} = useGuide(), {has} = useTicks(), days = useAwake() ? daysSince(csv!.day) : 0;
  return (
    <div className={styles.panel} data-added="">
      <p>You have {rows.filter(has).length} of {rows.length}. <label className={styles.only}><input type="checkbox" disabled={!useAwake()} /> Show only what is missing</label></p>
      <p><a href={csv!.address} download="">The list for a spreadsheet (CSV)</a></p>
      <p>Prices read from {readable(csv!.day)} on{days > 1 && `, up to ${days} days ago`}. Ask before you pay.</p>
      <Loose />
    </div>
  );
}

/** The end of Safety. Whoever ticks it sees the red box as one line from then on, until this page changes. */
export function ReadSafety() {
  const {read, set} = useSafety(), awake = useAwake();
  return <div className={styles.step} data-added=""><label><input type="checkbox" checked={Boolean(read)} disabled={!awake} onChange={({target}) => set(target.checked)} /> <span>I have read this page</span></label></div>;
}

/** The entries of "What has changed" that this reader has not seen, over all blocks of the robot in which they have a tick. */
function useNews() {
  const {robot, blocks} = useGuide(), keys = Object.keys(blocks).filter(key => key !== `robot/${robot.id}`);
  const kept = useBlocks(Object.fromEntries(keys.map(key => [key, blocks[key].renamed]))), begun = keys.filter(key => kept[key]);
  const entries = begun.flatMap(key => unread(kept[key], blocks[key].entries).map(entry => ({...entry, address: blocks[key].address})));
  return {kept, begun, news: entries.filter(({slug}, i) => entries.findIndex(other => other.slug === slug) === i),
    see: () => begun.forEach(key => update(key, blocks[key].renamed, block => block && {...block, seen: blocks[key].entries[0].slug}))};
}

export function News() {
  const {news, see} = useNews(), here = useGuide().home, own = news.filter(({address}) => address === here);
  return own.length ? <div className={styles.panel}><p>New for you:</p><Entries entries={own} address={here} /><p><button type="button" onClick={see}>I have seen this</button></p></div> : null;
}

export function NewForYou({name}: {name: string}) {
  return useNews().news.some(({slug}) => slug === name) ? <p className={styles.new}>New for you</p> : null;
}

export {useNews};
