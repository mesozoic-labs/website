import {useEffect, useState, type ComponentProps} from 'react';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import {PageMetadata} from '@docusaurus/theme-common';
import {useBaseUrlUtils} from '@docusaurus/useBaseUrl';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {usePluginData} from '@docusaurus/useGlobalData';
import {MDXProvider} from '@mdx-js/react';
import clsx from 'clsx';
import DocItem from '@theme/DocItem';
import type {Props} from '@theme/DocItem';
import {placeOf} from '../place';
import {GoOn} from './GoOn';
import {Ladder} from './Ladder';
import {Picture, PictureLink} from './Picture';
import {ListBar, News, NewForYou, Progress, ReadSafety, RedBox, StepBar, StepHeading, TickBox} from './Ticking';
import {Guide, useAwake, useGuide, type GuideFacts} from './store';
import {readable} from './ticks';
import styles from './styles.module.css';

/** The title keeps its address, because GitHub gives it one and the pages link to it. Above it stands where this page belongs. */
function Title(props: ComponentProps<'h1'>) {
  const {builds, kind, robot, stage} = useGuide();
  useBrokenLinks().collectAnchor(props.id);
  return (
    <header>
      <p className={styles.path}>
        <Link to={builds}>Build guides</Link> › {kind === 'overview' ? robot.name : <Link to={robot.address}>{robot.name}</Link>}
        {stage && <> › <Link to={`${robot.address}#stage-${stage.number}`}>Stage {stage.number}. {stage.name}</Link></>}
      </p>
      <h1 {...props} />
      <Visitor />
    </header>
  );
}

/** For somebody who builds another robot and came here from a chapter that both share. */
function Visitor() {
  const {robot} = useGuide(), {robots} = usePluginData('build-guides') as {robots: {id: string; name: string}[]}, {search} = useLocation(), awake = useAwake();
  const from = robots.find(({id}) => id === new URLSearchParams(search).get('from') && id !== robot.id);
  return awake && from ? <p className={styles.panel}>This page is about the {robot.name}, not the {from.name}. <Link to={robot.address.replace(/[^/]+$/, from.id)}>Back to the {from.name}</Link></p> : null;
}

/** One line below the bar of a phone: where somebody is who looks at a long chapter again after a while. A step begins when its heading has reached this line. */
function Here() {
  const {steps} = useGuide(), [here, setHere] = useState<HTMLElement>();
  useEffect(() => {
    const isPlace = ({tagName, id}: HTMLElement) => tagName === 'H2' || steps.some(({slug}) => slug === id);
    const look = () => setHere(Array.from(document.querySelectorAll<HTMLElement>('.markdown :is(h2, h3)')).filter(heading => isPlace(heading) && heading.getBoundingClientRect().top < 110).at(-1));
    addEventListener('scroll', look, {passive: true});
    return () => removeEventListener('scroll', look);
  }, []);
  const number = steps.findIndex(({slug}) => slug === here?.id) + 1;
  return here ? <p className={styles.here} aria-hidden="true"><span>{here.textContent}</span>{number > 0 && ` ${number} of ${steps.length}`}</p> : null;
}

/** What plugins/guide-translate.cjs puts into the pages. */
const PARTS = {
  'guide-title': Title, 'guide-picture': Picture, 'guide-open': PictureLink, 'guide-tick': TickBox, 'guide-step': StepBar, 'guide-heading': StepHeading, 'guide-red': RedBox, 'guide-progress': Progress,
  'guide-list': ListBar, 'guide-read': ReadSafety, 'guide-news': News, 'guide-new': NewForYou, 'guide-go': GoOn, 'guide-ladder': Ladder,
};

export function Draft({day}: {day: string}) {
  return <p className={styles.draft}>Draft of {readable(day)}, not published. Order nothing from it.</p>;
}

/** One page of a robot's build guide: the docs page, with ticks that stay and pictures that open large. */
export default function GuidePage(props: Props) {
  const {frontMatter, contentTitle: title} = props.content, {guide: facts} = frontMatter as unknown as {guide: GuideFacts};
  const {robot, kind, draft, day, commit, source, home, license} = facts, {withBaseUrl} = useBaseUrlUtils(), {pathname, hash} = useLocation(), awake = useAwake();
  // The notes below the title come with the reader's ticks and move the page. Who came to a step should still see it.
  useEffect(() => {
    const goal = awake && placeOf(hash);
    if (goal && Math.abs(goal.getBoundingClientRect().top) < innerHeight) goal.scrollIntoView();
  }, [awake]);
  return (
    <Guide.Provider value={facts}>
      <MDXProvider components={PARTS as unknown as ComponentProps<typeof MDXProvider>['components']}>
        <div className={clsx(styles.guide, kind === 'overview' && styles.overview)}>
          {['chapter', 'list'].includes(kind) && <Here />}
          {draft && <Draft day={day} />}
          <DocItem {...props} />
          {/* After the page, so that it wins over what the page says about itself. */}
          <PageMetadata title={title!.includes(robot.name) ? title : `${title}, ${robot.name}`}>
            <link rel="canonical" href={withBaseUrl(home, {absolute: true})} />
          </PageMetadata>
          <footer className={styles.end}>
            <p>Version of {readable(day)}, {commit}. <a href={source}>This page on GitHub</a></p>
            <p>Mesozoic Labs, <Link to={license.address}>{license.name}</Link></p>
            <p className={styles.paper}>{withBaseUrl(pathname, {absolute: true}).replace('https://', '')}</p>
          </footer>
        </div>
      </MDXProvider>
    </Guide.Provider>
  );
}
