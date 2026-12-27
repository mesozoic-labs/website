import Link from '@docusaurus/Link';
import {update, useGuide, useLoose, type LadderStage} from './store';
import {lower, useNews} from './Ticking';
import {goOn, readable, type Block} from './ticks';
import styles from './styles.module.css';

/** Where a reader goes on, as a link. Nothing for somebody without ticks. */
export function Next({stages, blocks, className}: {stages: LadderStage[]; blocks: Record<string, Block | null>; className?: string}) {
  const next = goOn(stages, blocks);
  if (!next) return null;
  if (next === 'done') return <p className={className}>You have done everything that is ready.</p>;
  const {chapter, step, check} = next;
  return <p className={className}>Go on with <Link to={chapter.address + (step ? `#${step.slug}` : check ? '#check-before-you-go-on' : '')}>{chapter.title}{step ? `, ${lower(step.label)}` : check ? ', the check at its end' : ''}</Link></p>;
}

/** On top of a robot's page, for somebody who has begun. */
export function GoOn() {
  const {robot, blocks, stages} = useGuide(), {kept, begun, news} = useNews(), loose = useLoose();
  if (!begun.length) return null;
  const first = begun.map(key => kept[key]!.first.day).sort()[0], lists = stages!.flatMap(({block, chapters}) => chapters.filter(({rows}) => rows).map(({name, rows}) => rows!.map(row => Boolean(block && kept[block]?.ticks[`${name}#${row}`]))));
  const rows = lists.flat();
  const forget = () => { if (confirm(`Forget all your ticks on the pages of the ${robot.name}? Nobody can bring them back.`)) Object.keys(blocks).forEach(key => update(key, {}, () => null)); };
  return (
    <aside className={styles.panel} aria-label="Your build">
      <Next stages={stages!} blocks={kept} className={styles.goOn} />
      {rows.some(Boolean) && <p>Parts that you have: {rows.filter(Boolean).length} of {rows.length}.</p>}
      <p>Since you began on {readable(first)}{news.length
        ? <>: <Link to={news[0].address}>{news.length} {news.length === 1 ? 'change' : 'changes'} that a builder has to know</Link>.</>
        : ' nothing has changed that a builder has to know.'}</p>
      <p>{loose ? 'This browser does not keep your ticks. They are gone when you close the page.' : 'Your ticks stay in this browser and go nowhere.'} <button type="button" onClick={forget}>Forget all my ticks</button></p>
    </aside>
  );
}
