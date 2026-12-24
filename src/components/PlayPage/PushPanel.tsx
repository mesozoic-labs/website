import {useEffect, useId, useRef, useState} from 'react';
import useIsBrowser from '@docusaurus/useIsBrowser';
import type {PushToy} from './pushToy';
import {GRAVITY, type Outcome, type Push} from './robot';
import Slider from './Slider';
import styles from './styles.module.css';
import type {Exhibit} from './types';
import Viewer, {useToy} from './Viewer';

const WAYS = [{way: 'side', says: 'From the side'}, {way: 'behind', says: 'From behind'}] as const;
const cm = (metres: number) => `${Math.round(metres * 100)} cm`;
const kg = (mass: number) => `${Number(mass.toPrecision(4))} kg`;

interface News {watching: Push | null; outcome: Outcome | null; fallen: boolean}

function describe({watching, outcome, fallen}: News, {stance}: PushToy['robot'], best: number) {
  if (watching) return `${watching.newtons} N. Will it stay up?`;
  if (!outcome) return fallen ? 'It lost its balance and fell.' : 'It stands on its own. What will tip it over?';
  const {newtons, way, fell, slid} = outcome;
  if (fell) {
    return 'It fell. ' + (way === 'side' ? `From side to side its feet are only ${cm(stance.width)} apart.${best && best < newtons ? ` The hardest push it survived from the side is ${best} N.` : ''}`
      : `${newtons} N was too much ${way === 'behind' ? 'even from behind' : 'there'}.`);
  }
  const how = slid > 0.02 ? `It slid ${cm(slid)}, but stayed up` : 'It stayed up';
  return way === 'behind' ? `${how}. From front to back its feet are ${cm(stance.length)} apart.` : `${how} at ${newtons} N. ${way === 'side' ? 'Push harder?' : 'Try another spot.'}`;
}

/** Pick a side and push. Then visitors can push harder, compare the robot's designs and look under its skin. */
export default function PushPanel({exhibit}: {exhibit: Exhibit}) {
  const question = useId(), tell = useRef<(news: News) => void>(() => {});
  // The answers do nothing until React has loaded. Without autoComplete, Firefox enables them early after a reload.
  const answer = {type: 'button', autoComplete: 'off', disabled: !useIsBrowser()} as const;
  const {toy, view} = useToy(exhibit, async (stage, folder, signal, progress) =>
    (await import('./pushToy')).createPushToy(stage, exhibit, folder, signal, progress, news => tell.current(news)));
  const [way, setWay] = useState<'side' | 'behind' | null>(null), [news, setNews] = useState<News | null>(null), [best, setBest] = useState(0);
  const [design, setDesign] = useState(exhibit.designs[0]), [failed, setFailed] = useState<typeof design | null>(null), [skin, setSkin] = useState(true);
  const [force, setForce] = useState(0), [tried, setTried] = useState(false), drawn = view.stage?.draws;
  tell.current = next => {
    setNews(next);
    if (next.watching) setTried(true);
    if (next.outcome?.way === 'side' && !next.outcome.fell) setBest(Math.max(best, next.outcome.newtons));
  };

  // A push that was chosen before the robot was there comes as soon as it is. After a failure, a new robot starts afresh.
  useEffect(() => {
    if (!toy) return;
    setForce(toy.force); setDesign(exhibit.designs[0]); setSkin(true); setBest(0); setFailed(null);
    if (way) toy.push(toy.force, way);
  }, [toy]);

  function push(from: 'side' | 'behind') { setWay(from); toy?.push(force, from); }
  async function use(next: typeof design) {
    setFailed(null);
    try { if (await toy!.use(next)) { setDesign(next); setBest(0); } } catch (error) { console.error(error); setFailed(next); }
  }
  return (
    <>
      <Viewer exhibit={exhibit} view={view} />
      <section className={styles.panel} aria-labelledby={question}>
        <h1 id={question}>{exhibit.question}</h1>
        <div className={styles.answers} role="group" aria-labelledby={question}>
          {WAYS.map(({way: from, says}) => <button key={from} {...answer} onClick={() => push(from)}>{says}</button>)}
        </div>
        <p className={styles.verdict} role="status" data-bad={news?.fallen ?? false}>
          {toy && news ? describe(news, toy.robot, best) : way ? 'It gets your push as soon as it is here.' : 'Pick a side to push it.'}
        </p>
        {toy && tried && (
          <>
            <div className={styles.row}>
              <button type="button" onClick={() => toy.stand()}>Help it up</button>
              {toy.hasSkin && drawn && <button type="button" aria-pressed={skin} onClick={() => { toy.dress(!skin); setSkin(!skin); }}>Show skin</button>}
            </div>
            <Slider label="How hard" unit=" N" note={value => `the weight of ${(value / GRAVITY).toFixed(value < 50 ? 1 : 0)} kg`}
              min={toy.pushes.least} max={toy.pushes.most} step={toy.pushes.step} value={force}
              onChange={value => { toy.force = value; setForce(value); }} />
            <p>Each push lasts a tenth of a second.{drawn && ' You can also tap it anywhere to push it there.'}{drawn && toy.hasSkin && ' Turn “Show skin” off to see its motors and electronics.'}</p>
            {exhibit.designs.length > 1 && (
              <>
                <h2>Which design takes the harder push?</h2>
                <div className={styles.row} role="group" aria-label="Design">
                  {exhibit.designs.map(option => (
                    <button key={option.file} type="button" aria-pressed={option === design} onClick={() => use(option)}>{option.name}</button>
                  ))}
                </div>
              </>
            )}
            <p role="status">{failed && failed !== design ? 'That design didn’t load. Please try again.' : `The ${design.name} weighs ${kg(toy.robot.mass)}.`}</p>
            {exhibit.about && <p>{exhibit.about}</p>}
          </>
        )}
      </section>
    </>
  );
}
