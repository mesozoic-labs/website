import type {CSSProperties} from 'react';
import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import {PageMetadata} from '@docusaurus/theme-common';
import {useBaseUrlUtils} from '@docusaurus/useBaseUrl';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Layout from '@theme/Layout';
import {button, link} from '@site/src/components/FrontPage';
import {Draft} from '@site/src/components/GuidePage';
import {To} from '@site/src/components/GuidePage/To';
import {useBlocks, type LadderStage} from '@site/src/components/GuidePage/store';
import {chaptersOf, goOn, hasBegun, readable, stopsOf, type Changes} from '@site/src/components/GuidePage/ticks';
import styles from './styles.module.css';

interface Guide {
  address: string; draft: boolean; day: string; alt: string; caption?: string; width: number; height: number; what: string; status: string; warning: string;
  costs: {name: string; low: string; likely: string; high: string}[]; stages: LadderStage[]; blocks: Record<string, Changes>; shared: string[];
}
interface Robot {id: string; name: string; animal?: string; toy?: string; focus?: string; plan?: string; still?: {src: string; width: number; height: number}; guide?: Guide}

const LEAD = 'You begin on your computer, for nothing, and pay for one stage at a time. Drawings, programs and order lists are open to everybody.';

const useKept = (blocks: Record<string, Changes>) => useBlocks(Object.fromEntries(Object.entries(blocks).map(([key, {renamed}]) => [key, renamed])));

/** For somebody with ticks: where they go on, or what they have already from another robot that shares a block with this one. */
function Mine({guide: {stages, blocks, shared}}: {guide: Guide}) {
  const kept = useKept(blocks), way = goOn(stages, kept), begun = stages.filter(({block}) => block && kept[block]);
  if (begun.some(({block}) => !shared.includes(block!))) return !way ? null : (
    <p className={styles.mine}>
      {way.turn ? <>This {way.turn.again.what} is done. The next {way.turn.again.what} begins with <Link to={way.turn.again.begin.address}>{way.turn.again.begin.words}</Link></>
        : way.next ? <>Go on with <To next={way.next} blocks={blocks} /></> : 'You have done everything that is ready.'}
    </p>
  );
  return begun.map(stage => {
    const {done, all} = chaptersOf(stage, kept[stage.block!]);
    return <p key={stage.number} className={styles.mine}>You have done {done} of {all} chapters of stage {stage.number} already</p>;
  });
}

/** What says "Stop" to somebody with a tick in one of its blocks. It stands above all robots, once, whichever of them has the block. */
function Stops({robots}: {robots: Robot[]}) {
  const blocks: Record<string, Changes> = Object.assign({}, ...robots.map(({guide}) => guide?.blocks)), kept = useKept(blocks);
  const stops = Object.entries(blocks).filter(([key]) => !key.startsWith('robot/') && hasBegun(kept[key])).flatMap(([, changes]) => stopsOf(changes).map(entry => ({...entry, to: `${changes.address}#${entry.slug}`})));
  return stops.filter(({to}, i) => stops.findIndex(other => other.to === to) === i).map(({to, title}) => (
    <p key={to} className={styles.stop}><strong>Stop. {title}.</strong> Do not switch it on again before you have done what the entry says. <Link to={to}>Read what has changed</Link></p>
  ));
}

/** A robot with a guide: its picture as wide as the window, then what it is, how dangerous, what it costs, and the way on. */
function Ready({robot, guide, picture}: {robot: Robot; guide: Guide; picture: string}) {
  const {id, name, toy, focus} = robot;
  useBrokenLinks().collectAnchor(id);
  return (
    <article id={id} className={styles.robot} aria-labelledby={`${id}-name`}>
      <figure style={{'--focus': focus} as CSSProperties}>
        <img src={picture} alt={guide.alt} width={guide.width} height={guide.height} />
        {guide.caption && <figcaption>{guide.caption}</figcaption>}
      </figure>
      {guide.draft && <Draft day={guide.day} />}
      <div className={styles.facts}>
        <div>
          <h2 id={`${id}-name`}>{name}</h2>
          <p>{guide.what}</p>
          <p className={styles.small}>{guide.status}</p>
          <p className={styles.warning}>{guide.warning}</p>
        </div>
        <div>
          <dl>
            {guide.costs.map(({name, low, likely, high}) => (
              <div key={name}><dt>{name}<br />{low} to {high}</dt><dd>{likely}</dd></div>
            ))}
          </dl>
          <p className={styles.small}>Estimates in US dollars, from the version of {readable(guide.day)}</p>
          <Mine guide={guide} />
          <p className={styles.ways}>
            <Link className={button} to={guide.address}>Read the build guide<span className="sr-only"> of the {name}</span></Link>
            {toy && <Link className={link} to={`/play/${toy}`}>Play with the simulated robot</Link>}
          </p>
        </div>
      </div>
    </article>
  );
}

/** A robot that is planned: a card with its animal. */
function Planned({robot}: {robot: Robot}) {
  const {id, name, animal, plan, still} = robot, {withBaseUrl} = useBaseUrlUtils();
  useBrokenLinks().collectAnchor(id);
  return (
    <article id={id}>
      {still && <img src={withBaseUrl(still.src)} alt={`The living ${name}, seen from the side`} width={still.width} height={still.height} loading="lazy" />}
      <h3>{name}</h3>
      {plan && <p>{plan}</p>}
      {animal && <Link className={link} to={`/animals/${animal}`}>See the animal<span className="sr-only">: {name}</span></Link>}
    </article>
  );
}

/** All robots of the list, those with a guide and those that are planned. */
export default function BuildsPage({robots, pictures}: {robots: Robot[]; pictures: {picture: string}[]}) {
  const ready = robots.filter(({guide}) => guide), planned = robots.filter(({guide}) => !guide), card = pictures.find(({picture}) => !picture.endsWith('.svg'));
  return (
    <Layout title="Build one yourself" description={`How to build our robots on your own. ${LEAD}`}>
      {card && <PageMetadata image={card.picture} />}
      {ready.some(({guide}) => guide!.draft) && <Head><meta name="robots" content="noindex, nofollow" /></Head>}
      <main className={styles.page}>
        <div className={styles.night}>
          <header>
            <h1>Build one yourself</h1>
            <p>{LEAD}</p>
            <Stops robots={robots} />
          </header>
          {ready.map((robot, i) => <Ready key={robot.id} robot={robot} guide={robot.guide!} picture={pictures[i].picture} />)}
        </div>
        {planned.length > 0 && <section className={styles.planned} aria-labelledby="planned">
          <h2 id="planned">The next robots</h2>
          <div>{planned.map(robot => <Planned key={robot.id} robot={robot} />)}</div>
        </section>}
      </main>
    </Layout>
  );
}
