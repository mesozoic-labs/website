import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import {PageMetadata} from '@docusaurus/theme-common';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Layout from '@theme/Layout';
import {Draft} from '@site/src/components/GuidePage';
import {To} from '@site/src/components/GuidePage/To';
import {useBlocks, type LadderStage} from '@site/src/components/GuidePage/store';
import {chaptersOf, goOn, hasBegun, readable, stopsOf, type Changes} from '@site/src/components/GuidePage/ticks';
import {useQuestions} from '@site/src/components/PlayPage/links';
import styles from './styles.module.css';

interface Robot {
  id: string; name: string; animal?: string; toy?: string; plan?: string;
  guide?: {address: string; draft: boolean; day: string; alt: string; caption?: string; width: number; height: number; what: string; status: string; warning: string;
    costs: {name: string; low: string; likely: string; high: string}[]; stages: LadderStage[]; blocks: Record<string, Changes>; shared: string[]};
}

const LEAD = 'How to build our robots on your own. You begin on your computer, for nothing, and pay for one stage at a time. Drawings, programs and order lists are open to everybody.';

const useKept = (blocks: Record<string, Changes>) => useBlocks(Object.fromEntries(Object.entries(blocks).map(([key, {renamed}]) => [key, renamed])));

/** For somebody with ticks: where they go on, or what they have already from another robot that shares a block with this one. */
function Mine({guide: {stages, blocks, shared}}: {guide: NonNullable<Robot['guide']>}) {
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

function Entry({robot: {id, name, animal, toy, plan, guide}, picture}: {robot: Robot; picture?: string}) {
  const question = useQuestions().find(question => question.id === toy)?.question;
  useBrokenLinks().collectAnchor(id);
  return (
    <article id={id} className={guide ? styles.robot : undefined}>
      {guide && <figure>
        <img src={picture} alt={guide.alt} width={guide.width} height={guide.height} />
        {guide.caption && <figcaption>{guide.caption}</figcaption>}
      </figure>}
      <div>
        {guide?.draft && <Draft day={guide.day} />}
        <h2>{name}</h2>
        {plan && <p>{plan}</p>}
        {guide && <>
          <p>{guide.what}</p>
          <p><strong>{guide.status}</strong></p>
          <p className={styles.warning}>{guide.warning}</p>
          <p>{guide.costs.map(({name, low, likely, high}) => <span key={name}>{name}: <strong>{likely}</strong> ({low}&nbsp;to&nbsp;{high})<br /></span>)}
            <small>Estimates in US dollars, from the version of {readable(guide.day)}</small></p>
          <Mine guide={guide} />
        </>}
        <p className={styles.ways}>
          {guide && <Link className="button button--primary" to={guide.address}>See the guide<span className="sr-only"> of the {name}</span></Link>}
          {animal && <Link to={`/animals/${animal}`}>The animal<span className="sr-only">: {name}</span></Link>}
          {question && <Link to={`/play/${toy}`}>{question}</Link>}
        </p>
      </div>
    </article>
  );
}

/** All robots of the list, those with a guide and those that are planned. */
export default function BuildsPage({robots, pictures}: {robots: Robot[]; pictures: {picture: string}[]}) {
  const drawn = robots.filter(({guide}) => guide), card = pictures.find(({picture}) => !picture.endsWith('.svg'));
  return (
    <Layout title="Build one yourself" description={LEAD}>
      {card && <PageMetadata image={card.picture} />}
      {drawn.some(({guide}) => guide!.draft) && <Head><meta name="robots" content="noindex, nofollow" /></Head>}
      <main className={styles.page}>
        <h1>Build one yourself</h1>
        <Stops robots={robots} />
        <p className={styles.lead}>{LEAD}</p>
        {robots.map(robot => <Entry key={robot.id} robot={robot} picture={pictures[drawn.indexOf(robot)]?.picture} />)}
      </main>
    </Layout>
  );
}
