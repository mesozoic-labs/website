import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Layout from '@theme/Layout';
import SharePreview from '@site/src/components/SharePreview';
import {BUILD_OVERVIEW} from '@site/src/data/links';
import styles from './timeline.module.css';

const repository = 'https://github.com/mesozoic-labs/mesozoic-labs/blob/';
const hardwareNotes = repository + 'main/docs/hardware/';
// The judged flat-floor trials and the ramp and delay sweep, side by side.
const walkingResults =
  'https://github.com/mesozoic-labs/mesozoic-labs/tree/7bfeef5334d0d7484e5428f1b77d2d1847d35c8c/hardware/triceratops_build/walk/results';

interface Milestone {
  id: string;
  when: string;
  dateTime?: string;
  category: string;
  title: string;
  description: string;
  href: string;
  linkText: string;
}

const recorded: Milestone[] = [
  {
    id: 'lab-launch',
    when: '21 Dec 2025',
    dateTime: '2025-12-21',
    category: 'Project launch',
    title: 'The lab opens with simulated animals',
    description:
      'Mesozoic Labs introduced an open-source project to explore how dinosaur-inspired bodies move. Articulated models in MuJoCo gave the lab a place to train and test controllers.',
    href: '/blog/welcome',
    linkText: 'Read the launch announcement',
  },
  {
    id: 'simulation-release',
    when: '27 Sep 2026',
    dateTime: '2026-09-27',
    category: 'Open-source software',
    title: 'A snapshot of the simulation project',
    description:
      'Release 0.3.8 brings together the early animal models, training tools and website. Its public change history traces the work back to the first landing page.',
    href: 'https://github.com/mesozoic-labs/mesozoic-labs/releases/tag/0.3.8',
    linkText: 'Read the release notes',
  },
  {
    id: 'standing-study',
    when: 'Oct 2026',
    dateTime: '2026-10',
    category: 'Simulation study',
    title: 'What counts as standing?',
    description:
      'A trained T. rex spread its feet at the start and leaned on one leg. Comparing its foot placement with a motionless reference showed how it had passed the earlier balance test.',
    href: '/blog/teaching-dinosaurs-to-stand',
    linkText: 'See the balance study',
  },
  {
    id: 'triceratops-build-decision',
    when: '18 Nov 2026',
    dateTime: '2026-11-18',
    category: 'Design decision',
    title: 'Triceratops becomes the first planned build',
    description:
      'The lab chose a four-legged robot for its first hardware demonstration. A Triceratops can keep three feet down during a slow walk. The two-legged T. rex study was paused for a later build.',
    href: hardwareNotes + 'README.md#where-things-stand',
    linkText: 'Read the build decision',
  },
  {
    id: 'triceratops-walking-trials',
    when: '19 Nov 2026',
    dateTime: '2026-11-19',
    category: 'Simulation result',
    title: 'Forty flat-floor trials',
    description:
      'The 60 cm Triceratops completed ten trials in each of four simulated floor conditions. It stayed upright in all forty. A separate test on a 5° ramp reduced its speed by 27%.',
    href: walkingResults,
    linkText: 'See the walking trial results',
  },
  {
    id: 'marine-cephalopods',
    when: '5 Dec 2026',
    dateTime: '2026-12-05',
    category: 'Simulation result',
    title: 'The first two marine cephalopods',
    description:
      'The 8 m Nanaimoteuthis model swam 2.41 m in 12 seconds with equal fin strokes and turned about 21° when one fin pitched less. On a simulated tabletop, Keuppia moved its arm tip 107 mm with a tendon pull.',
    href: '/docs/aquatic-models',
    linkText: 'Explore the two trials and replays',
  },
  {
    id: 'website-release',
    when: '26 Dec 2026',
    dateTime: '2026-12-26',
    category: 'Animal models',
    title: 'New reconstructions and the first website release',
    description:
      'The first numbered website release updated the bodies and measurements of Velociraptor, Triceratops and Nanaimoteuthis. Visitors could explore two interactive models in the browser.',
    href: 'https://github.com/mesozoic-labs/website/blob/main/CHANGELOG.md',
    linkText: 'Read the website changelog',
  },
  {
    id: 'playground-stegosaurus',
    when: '1 Jan 2027',
    dateTime: '2027-01-01',
    category: 'Open-source software',
    title: 'Six animals in the Playground',
    description:
      'Stegosaurus joined the interactive collection on a dry riverbed. The website and Playground now share a repository so contributors can work on the animal profiles and their 3D scenes together.',
    href: '/animals/stegosaurus',
    linkText: 'Explore Stegosaurus',
  },
];

const planned: Milestone[] = [
  {
    id: 'motor-bench-test',
    when: 'Next',
    category: 'Planned bench test',
    title: 'Measure two motors on a table',
    description:
      'The robot’s legs need two types of motor. A simple tabletop rig would let the lab measure one of each: how late it answers a command, how much turning force it can hold and how it behaves at speed. Those measurements can be checked against the simulation before the lab builds one hind leg.',
    href: BUILD_OVERVIEW,
    linkText: 'Read the build overview',
  },
  {
    id: 'triceratops-hardware-walk',
    when: '2028',
    dateTime: '2028',
    category: 'Hardware target',
    title: 'Walk the 60 cm Triceratops in public',
    description:
      'The robot is to be built in nine stages, each tested before the next one is paid for: legs first, then the body, and the head after it walks.',
    href: '/animals/triceratops/simulations#scale-comparison',
    linkText: 'See the 60 cm design to scale',
  },
  {
    id: 'tyrannosaurus-hardware-build',
    when: 'After the Triceratops',
    category: 'Hardware target',
    title: 'Build and test the 75 cm T. rex',
    description:
      'The biped adds a balance challenge at every step. Its retained simulation studies include tests of how motor response time affects its ability to stay upright.',
    href: hardwareNotes + 'LESSONS_LEARNED.md#if-the-t-rex-resumes',
    linkText: 'Explore the T. rex study and restart plan',
  },
];

function TimelineEntry({milestone}: {milestone: Milestone}) {
  const {id, when, dateTime, category, title, description, href, linkText} = milestone;
  useBrokenLinks().collectAnchor(id);
  return (
    <li className={styles.entry} id={id}>
      <div className={styles.when}>{dateTime ? <time dateTime={dateTime}>{when}</time> : when}</div>
      <div className={styles.story}>
        <p className={styles.category}>{category}</p>
        <h3>{title}</h3>
        <p>{description}</p>
        <Link to={href}>{linkText}</Link>
      </div>
    </li>
  );
}

export default function Timeline() {
  const latest = recorded[recorded.length - 1];
  const {collectAnchor} = useBrokenLinks();
  collectAnchor('recorded');
  collectAnchor('planned');
  return (
    <Layout
      title="Project timeline"
      description="Follow the open-source project from its first balance studies to marine models, the 3D Playground and plans for a walking robot."
    >
      <SharePreview page="timeline" />
      <main className={styles.page}>
        <header className={styles.intro}>
          <div>
            <h1>Project timeline</h1>
            <p>
              From the first balance tests to swimming octopuses and a walking robot, follow the models, software and
              hardware behind Mesozoic Labs.
            </p>
            <nav className={styles.jump} aria-label="Timeline sections">
              <a href="#recorded">Recorded milestones</a>
              <a href="#planned">Hardware plans</a>
            </nav>
          </div>
          <aside className={styles.latest} aria-label="Latest milestone">
            <p className={styles.category}>Latest · {latest.when}</p>
            <h2>
              <a href={'#' + latest.id}>{latest.title}</a>
            </h2>
            <Link to="https://github.com/mesozoic-labs/website">Explore the source code</Link>
          </aside>
        </header>
        <section aria-labelledby="recorded">
          <h2 id="recorded" tabIndex={-1}>
            Recorded milestones
          </h2>
          {/* Keep the list semantics in Safari when the timeline replaces list markers. */}
          <ol className={styles.entries} role="list">
            {[...recorded].reverse().map(milestone => (
              <TimelineEntry key={milestone.id} milestone={milestone} />
            ))}
          </ol>
        </section>
        <section className={styles.plans} aria-labelledby="planned">
          <h2 id="planned" tabIndex={-1}>
            Hardware plans
          </h2>
          <ol className={styles.entries} role="list">
            {planned.map(milestone => (
              <TimelineEntry key={milestone.id} milestone={milestone} />
            ))}
          </ol>
        </section>
      </main>
    </Layout>
  );
}
