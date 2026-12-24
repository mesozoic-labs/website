import {useEffect, useId, useState} from 'react';
import useIsBrowser from '@docusaurus/useIsBrowser';
import Slider from './Slider';
import styles from './styles.module.css';
import type {Build, Exhibit, Result} from './types';
import Viewer, {useToy} from './Viewer';

const ANSWERS = [{falls: 1, says: 'On its face'}, {falls: -1, says: 'On its bottom'}, {falls: 0, says: 'It stays up'}] as const;
const WHOLE: Build = {tail: 1, head: 1, tilt: 0}, NO_TAIL = {...WHOLE, tail: 0};
const same = (a: Build, b: Build) => a.tail === b.tail && a.head === b.head && a.tilt === b.tilt;
const cm = (metres: number) => `${Math.round(Math.abs(metres) * 100) || 'less than 1'} cm`;

function describe({falls, behindToes, aheadOfHeels}: Result, {tail}: Build) {
  if (falls > 0) return `It falls on its face. Its balance point was ${cm(behindToes)} in front of its toes.`;
  if (falls < 0) return `It ${tail ? 'sits down on its tail' : 'falls on its bottom'}. Its balance point was ${cm(aheadOfHeels)} behind its feet.`;
  return `It stands. The balance point is above its feet, ${cm(behindToes)} behind the tips of its toes.`;
}

/** Guess first. Then the animal loses its tail, and visitors can change its tail, its head and how upright it stands. */
export default function BalancePanel({exhibit}: {exhibit: Exhibit}) {
  const question = useId();
  // The answers do nothing until React has loaded. Without autoComplete, Firefox enables them early after a reload.
  const answer = {type: 'button', autoComplete: 'off', disabled: !useIsBrowser()} as const;
  const {toy, view} = useToy(exhibit, async (stage, folder, signal, tell) => (await import('./balanceToy')).createBalanceToy(stage, exhibit, folder, signal, tell));
  const [guess, setGuess] = useState<Result['falls'] | null>(null), [build, setBuild] = useState(NO_TAIL), [shown, setShown] = useState<{build: Build; result: Result} | null>(null);
  const guessed = guess !== null;

  useEffect(() => {
    if (!toy || !guessed) return;
    let current = true;
    toy.set(build).then(result => { if (current) setShown({build, result}); });
    return () => { current = false; };
  }, [toy, build, guessed]);

  const change = (part: Partial<Build>) => setBuild({...build, ...part});
  // While only the tail is off, the page tells whether the guess was right.
  const right = shown && same(shown.build, NO_TAIL) ? guess === shown.result.falls : null;
  return (
    <>
      <Viewer exhibit={exhibit} view={view} />
      <section className={styles.panel} aria-labelledby={question}>
        <h1 id={question}>{exhibit.question}</h1>
        <div className={styles.answers} role="group" aria-labelledby={question} data-done={guessed}>
          {ANSWERS.map(({falls, says}) => (
            // Every answer takes the tail off again.
            <button key={falls} {...answer} aria-pressed={guess === falls} onClick={() => { setGuess(falls); setBuild(NO_TAIL); }}>{says}</button>
          ))}
        </div>
        <p className={styles.verdict} role="status" data-bad={right === null ? Boolean(shown?.result.falls) : !right}>
          {!guessed ? 'Guess first. Then its tail comes off.'
            : !shown ? toy ? 'Off comes its tail.' : 'Its tail comes off as soon as the 3D model is here.'
            : (right === null ? '' : right ? 'You guessed right. ' : 'Not quite. ') + describe(shown.result, shown.build)}
        </p>
        {shown && (
          <>
            <p>{view.stage?.draws ? 'The dot is the balance point, the middle' : 'The balance point is the middle'} of all its weight. It stands only while that point is above its feet.</p>
            <div className={styles.row}>
              <button type="button" onClick={() => setBuild(WHOLE)}>Give the tail back</button>
              <button type="button" onClick={() => setBuild({...WHOLE, head: 1.6})}>Bigger head</button>
            </div>
            <div className={styles.sliders}>
              <Slider label="Tail length" unit="%" min={0} max={140} step={5} value={build.tail * 100} onChange={value => change({tail: value / 100})} />
              <Slider label="Head size" unit="%" min={50} max={200} step={5} value={build.head * 100} onChange={value => change({head: value / 100})} />
              {toy?.canTilt && <Slider label="Body tilted up" unit="°" min={0} max={45} step={1} value={build.tilt} onChange={tilt => change({tilt})} />}
              <p role="status">{shown.result.leans && 'Its tail touches the ground, so it can’t stand up any straighter.'}</p>
            </div>
            {exhibit.about && <p>{exhibit.about}</p>}
          </>
        )}
      </section>
    </>
  );
}
