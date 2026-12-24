import {useEffect, useRef, useState, type CSSProperties, type RefObject} from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import {Tool} from '../SpecimenExplorer/Tool';
import type {Stage} from './stage';
import styles from './styles.module.css';
import type {Exhibit, Toy} from './types';

type Phase = 'loading' | 'ready' | 'failed';
export interface View {
  host: RefObject<HTMLDivElement>; stage: Stage | null; phase: Phase; progress: number; retry: () => void;
}
type Make<T> = (stage: Stage, folder: string, signal: AbortSignal, tell: (part: number) => void) => Promise<T>;

/** Brings an exhibit in. The 3D programs load only here, so that no other page carries them. */
export function useToy<T extends Toy>(exhibit: Exhibit, make: Make<T>): {toy: T | null; view: View} {
  const host = useRef<HTMLDivElement>(null), folder = useBaseUrl(`/exhibits/${exhibit.id}/`), maker = useRef(make);
  const [phase, setPhase] = useState<Phase>('loading'), [progress, setProgress] = useState(0), [attempt, setAttempt] = useState(0);
  const [there, setThere] = useState<{stage: Stage; toy: T} | null>(null), outdated = useRef(false);
  maker.current = make;

  useEffect(() => {
    const leaving = new AbortController(), {signal} = leaving;
    let stage: Stage | null = null;
    const fail = (error?: unknown) => {
      if (signal.aborted) return;
      if (error) console.error(error);
      // A program file that is gone means that a newer version of the site is out. Then only a new page helps, or after a second failure.
      outdated.current = attempt > 0 || (error as Error | undefined)?.name === 'ChunkLoadError';
      leaving.abort(); // Nothing of this attempt may still arrive.
      setThere(null); setPhase('failed');
    };
    (async () => {
      const {createStage} = await import('./stage');
      if (signal.aborted) return;
      const keys = `Use the arrow keys to look around, and plus and minus to move closer or farther away.${exhibit.toy === 'push' ? ' Enter pushes it away from you.' : ''}`;
      stage = createStage(host.current!, `${exhibit.picture} ${keys}`, fail);
      const toy = await maker.current(stage, folder, signal, part => { if (!signal.aborted) setProgress(Math.floor(part * 100)); });
      if (signal.aborted) return;
      setThere({stage, toy}); setPhase('ready');
    })().catch(fail);
    return () => { leaving.abort(); stage?.dispose(); };
  }, [attempt, exhibit, folder]);

  const retry = () => {
    if (outdated.current && navigator.onLine) { location.reload(); return; }
    setPhase('loading'); setProgress(0); setAttempt(attempt + 1);
  };
  return {toy: there?.toy ?? null, view: {host, stage: there?.stage ?? null, phase, progress, retry}};
}

export default function Viewer({exhibit, view: {host, stage, phase, progress, retry}}: {exhibit: Exhibit; view: View}) {
  const folder = useBaseUrl(`/exhibits/${exhibit.id}/`), drawn = stage?.draws ?? false, box = useRef<HTMLDivElement>(null);
  const posters = {'--light': `url("${folder}poster.webp")`, '--dark': `url("${folder}poster-dark.webp")`} as CSSProperties;
  return (
    <div ref={box} className={styles.view} tabIndex={-1}>
      <div ref={host} className={styles.canvas} data-drawn={drawn} />
      <div className={styles.poster} style={posters} hidden={drawn} role="img" aria-label={exhibit.picture} />
      {exhibit.label && <p className={styles.label}>{exhibit.label}</p>}
      {phase === 'loading' && (
        <div className={styles.note}>
          <span role="status">Loading the 3D model</span>
          <progress max={100} value={progress} aria-label="Loaded" /> <span aria-hidden="true">{progress}%</span>
        </div>
      )}
      {phase === 'failed' && (
        <div className={styles.note} role="alert">
          The 3D model didn’t load. <button type="button" onClick={() => { box.current!.focus({preventScroll: true}); retry(); }}>Try again</button>
        </div>
      )}
      {phase === 'ready' && !drawn && <p className={styles.note} role="status">This browser can’t show 3D here, so the picture stays still. The answers still work.</p>}
      {drawn && stage && (
        <div className={styles.tools} role="group" aria-label="Look around">
          <Tool icon="left" label="Turn left" action={() => stage.turn(20)} />
          <Tool icon="right" label="Turn right" action={() => stage.turn(-20)} />
          <Tool icon="up" label="Look from higher up" action={() => stage.turn(0, 15)} />
          <Tool icon="down" label="Look from lower down" action={() => stage.turn(0, -15)} />
          <Tool icon="minus" label="Farther away" action={() => stage.zoom(1 / 1.3)} />
          <Tool icon="plus" label="Closer" action={() => stage.zoom(1.3)} />
          <Tool icon="reset" label="Back to the first view" action={stage.reset} />
        </div>
      )}
    </div>
  );
}
