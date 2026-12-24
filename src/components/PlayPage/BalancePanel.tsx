import {useEffect, useId, useState} from 'react';
import Slider from './Slider';
import styles from './styles.module.css';
import type {Build, Exhibit, Result} from './types';
import Viewer, {useToy} from './Viewer';

const ANSWERS = [{falls: 1, says: 'On its face'}, {falls: -1, says: 'On its bottom'}, {falls: 0, says: 'It stays up'}] as const;
const WHOLE: Build = {tail: 1, head: 1, tilt: 0}, NO_TAIL = {...WHOLE, tail: 0};
const same = (a: Build, b: Build) => a.tail === b.tail && a.head === b.head && a.tilt === b.tilt;
const cm = (metres: number) => `${Math.round(Math.abs(metres) * 100)} cm`;

function describe({falls, behindToes, aheadOfHeels}: Result, {tail}: Build) {
  if (falls > 0) return `It falls on its face. The balance point is ${cm(behindToes)} in front of its toes.`;
  if (falls < 0) return `It ${tail ? 'sits down on its tail' : 'falls on its bottom'}. The balance point is ${cm(aheadOfHeels)} behind its heels.`;
  return `It stands. The balance point is above its feet, ${cm(behindToes)} behind the tips of its toes.`;
}

/** Guess first. Then the animal loses its tail, and visitors can change its tail, its head and how upright it stands. */
export default function BalancePanel({exhibit}: {exhibit: Exhibit}) {
  const question = useId();
  const {toy, view} = useToy(exhibit, async (stage, folder, signal, tell) => (await import('./balanceToy')).createBalanceToy(stage, exhibit, folder, signal, tell));
  const [guess, setGuess] = useState<Result['falls'] | null>(null), [build, setBuild] = useState(NO_TAIL), [result, setResult] = useState<Result | null>(null);
  const guessed = guess !== null;

  useEffect(() => {
    if (!toy || !guessed) return;
    let current = true;
    toy.set(build).then(next => { if (current) setResult(next); });
    return () => { current = false; };
  }, [toy, build, guessed]);

  const change = (part: Partial<Build>) => setBuild({...build, ...part});
  // While only the tail is off, the page tells whether the guess was right.
  const right = result && same(build, NO_TAIL) ? guess === result.falls : null;
  return (
    <>
      <Viewer exhibit={exhibit} view={view} />
      <section className={styles.panel} aria-labelledby={question}>
        <h1 id={question}>{exhibit.question}</h1>
        <div className={styles.answers} role="group" aria-labelledby={question} data-done={guessed}>
          {ANSWERS.map(({falls, says}) => (
            <button key={falls} type="button" aria-pressed={guess === falls} onClick={() => setGuess(falls)}>{says}</button>
          ))}
        </div>
        <p className={styles.verdict} role="status" data-bad={right === null ? Boolean(result?.falls) : !right}>
          {!guessed ? 'Guess first. Then its tail comes off.'
            : !result ? toy ? 'Off comes its tail.' : 'Its tail comes off as soon as the 3D model is here.'
            : (right === null ? '' : right ? 'You guessed right. ' : 'Not quite. ') + describe(result, build)}
        </p>
        {result && (
          <>
            <p>The dot is the balance point, the middle of all its weight. It stands only while that point is above its feet.</p>
            <div className={styles.row}>
              <button type="button" onClick={() => setBuild(WHOLE)}>Give the tail back</button>
              <button type="button" onClick={() => setBuild({...WHOLE, head: 1.6})}>Bigger head</button>
            </div>
            <div className={styles.sliders}>
              <Slider label="Tail length" unit="%" min={0} max={140} step={5} value={build.tail * 100} onChange={value => change({tail: value / 100})} />
              <Slider label="Head size" unit="%" min={50} max={200} step={5} value={build.head * 100} onChange={value => change({head: value / 100})} />
              {toy?.canTilt && <Slider label="Body tilted up" unit="°" min={0} max={45} step={1} value={build.tilt} onChange={tilt => change({tilt})} />}
            </div>
            {exhibit.about && <p>{exhibit.about}</p>}
          </>
        )}
      </section>
    </>
  );
}
