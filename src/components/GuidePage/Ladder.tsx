import {Fragment, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {useBlocks, useGuide, type LadderStage} from './store';
import {chaptersOf, goOn, readable, type Block} from './ticks';
import {To} from './To';
import styles from './styles.module.css';

const capital = (text: string) => text.replace(/^./, first => first.toUpperCase());

/** The state of a stage, with the links that its words have in the repository. */
function linked(text: string, links: LadderStage['links'] = []): ReactNode {
  const [link, ...rest] = links, at = link ? text.toLowerCase().indexOf(link.words.toLowerCase()) : -1;
  return !link || at < 0 ? text : <>{text.slice(0, at)}<Link to={link.address}>{text.slice(at, at + link.words.length)}</Link>{linked(text.slice(at + link.words.length), rest)}</>;
}

function Rung({stage, block}: {stage: LadderStage; block: Block | null}) {
  const {number, name, brings, state, links, ready, costs, before, begin} = stage, {written, all, done} = chaptersOf(stage, block), [first] = written;
  const {blocks} = useGuide(), way = goOn([stage], {[stage.block!]: block}); // The way through this stage only.
  useBrokenLinks().collectAnchor(`stage-${number}`);
  return (
    <li id={`stage-${number}`} className={ready ? undefined : styles.later}>
      <div><h4>Stage {number}. {name}</h4><p>{brings}</p></div>
      <p className={styles.costs}>{costs ? <><strong>{costs.likely}</strong> <span>{costs.low} to {costs.high}</span></> : <strong>Costs nothing</strong>}</p>
      <div>
        <p>{linked(capital(state), links)}</p>
        {before && <p>What has to be true first: <Link to={before.address}>{before.words}</Link></p>}
        {!first ? begin && <p><Link to={begin.address}>{ready ? begin.words : <>What it consists of<span className="sr-only">: stage {number}</span></>}</Link></p>
          : ready ? <p>{!way ? <><Link to={first.address}>Begin with {first.title}</Link>. </> : way.next && <>Go on with <To next={way.next} blocks={blocks} />. </>}{done ? `${done} of ${all} chapters done` : `${all} chapters`}</p>
            : <p><Link to={first.address}>Read what is there: {first.title}</Link>. {written.length} of {all} chapters are written</p>}
      </div>
    </li>
  );
}

/** The stages of a robot, in the place of the table in its overview. */
export function Ladder() {
  const {robot, day, blocks, stages = []} = useGuide(), kept = useBlocks(Object.fromEntries(Object.entries(blocks).map(([key, {renamed}]) => [key, renamed])));
  const parts = stages.reduce<LadderStage[][]>((parts, stage) => { // One part ends wherever "ready" changes.
    if (parts.at(-1)?.[0].ready === stage.ready) parts.at(-1)!.push(stage); else parts.push([stage]);
    return parts;
  }, []);
  return (
    <div className={styles.ladder} data-added="">
      <p className={styles.quiet}>Likely cost in US dollars, then low to high. Estimates from the version of {readable(day)}. What the sums hold: <Link to={`${robot.address}/stages`}>Stages and costs</Link></p>
      {parts.map(part => (
        <Fragment key={part[0].number}>
          <h3>{part[0].ready ? 'You can do these today' : 'Not ready yet: order nothing for these'}</h3>
          <ol>{part.map(stage => <Rung key={stage.number} stage={stage} block={stage.block ? kept[stage.block] : null} />)}</ol>
        </Fragment>
      ))}
    </div>
  );
}
