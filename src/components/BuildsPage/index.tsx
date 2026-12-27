import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Layout from '@theme/Layout';
import {Draft} from '@site/src/components/GuidePage';
import {Next} from '@site/src/components/GuidePage/GoOn';
import {useBlocks, type LadderStage} from '@site/src/components/GuidePage/store';
import {chaptersOf, readable, type Changes} from '@site/src/components/GuidePage/ticks';
import {useQuestions} from '@site/src/components/PlayPage/links';
import styles from './styles.module.css';

interface Robot {
  id: string; name: string; animal?: string; toy?: string; plan?: string;
  guide?: {address: string; draft: boolean; day: string; alt: string; width: number; height: number; what: string; status: string; warning: string;
    costs: {name: string; low: string; likely: string; high: string}[]; stages: LadderStage[]; blocks: Record<string, Changes>; shared: string[]};
}

const LEAD = 'How to build our robots on your own. You begin on your computer, for nothing, and pay for one stage at a time. Drawings, programs and order lists are open to everybody.';

/** For somebody with ticks: where they go on, or what they have already from another robot that shares a block with this one. */
function Mine({guide: {stages, blocks, shared}}: {guide: NonNullable<Robot['guide']>}) {
  const kept = useBlocks(Object.fromEntries(Object.entries(blocks).map(([key, {renamed}]) => [key, renamed])));
  if (stages.some(({block}) => block && kept[block] && !shared.includes(block))) return <Next stages={stages} blocks={kept} className={styles.mine} />;
  return stages.filter(({block}) => block && kept[block]).map(stage => {
    const {done, all} = chaptersOf(stage, kept[stage.block!]);
    return <p key={stage.number} className={styles.mine}>You have done {done} of {all} chapters of stage {stage.number} already</p>;
  });
}

function Entry({robot: {id, name, animal, toy, plan, guide}, picture}: {robot: Robot; picture?: string}) {
  const question = useQuestions().find(question => question.id === toy)?.question;
  useBrokenLinks().collectAnchor(id);
  return (
    <article id={id} className={guide ? styles.robot : undefined}>
      {guide && <img src={picture} alt={guide.alt} width={guide.width} height={guide.height} />}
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
  const drawn = robots.filter(({guide}) => guide);
  return (
    <Layout title="Build one yourself" description={LEAD}>
      {drawn.some(({guide}) => guide!.draft) && <Head><meta name="robots" content="noindex, nofollow" /></Head>}
      <main className={styles.page}>
        <h1>Build one yourself</h1>
        <p className={styles.lead}>{LEAD}</p>
        {robots.map(robot => <Entry key={robot.id} robot={robot} picture={pictures[drawn.indexOf(robot)]?.picture} />)}
      </main>
    </Layout>
  );
}
