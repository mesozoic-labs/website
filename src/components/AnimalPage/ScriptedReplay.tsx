import {useId, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import revision from '@site/labs-data.json';
import {resultsPath, type Animal} from '@site/src/data/animals';
import {GITHUB} from '@site/src/data/links';
import video from '../SimulationPreview/styles.module.css';
import styles from './scriptedReplay.module.css';
import page from './styles.module.css';

// The sync script copies both the GIF and the measurements from this revision.
export function marineStudy(animal: Animal, view: 'tree' | 'blob' = 'blob') {
  return `${GITHUB}/mesozoic-labs/${view}/${revision.commit}/environments/${animal.slug}/anatomical/`;
}

interface ScriptedReplayProps {
  animal: Animal;
  clip: 'arm' | 'swim';
  src: string;
  alt: string;
  caption: string;
  seconds: number;
  width: number;
  height: number;
  simulations: boolean;
  children?: ReactNode;
}

export function ScriptedReplay({
  animal,
  clip,
  src,
  alt,
  caption,
  seconds,
  width,
  height,
  simulations,
  children,
}: ScriptedReplayProps) {
  const hydrated = useIsBrowser();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const label = clip === 'arm' ? 'Play arm curl' : 'Play swim';
  const study = marineStudy(animal);
  const control = (
    <>
      <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
        <path d={open ? 'M4 4h12v12H4Z' : 'M4 2L18 10 4 18Z'} fill="currentColor" />
      </svg>
      {open ? 'Stop replay' : label}
    </>
  );

  // Keep the same button focused when the poster gives way to the animation.
  const covered = simulations && !open;
  const className = covered ? video.cover : styles.play;
  const content = covered ? <span className={video.start}>{control}</span> : control;
  const toggle = hydrated ? (
    <button
      type="button"
      className={className}
      aria-expanded={open}
      aria-controls={id}
      onClick={() => {
        setFailed(false);
        setOpen(!open);
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') setOpen(false);
      }}
    >
      {content}
    </button>
  ) : (
    <a className={className} href={src}>
      {content}
    </a>
  );
  // The GIF runs continuously while mounted. Removing the image stops it.
  const animation = open && !failed && (
    <img src={src} data-clip={clip} alt={alt} width={width} height={height} onError={() => setFailed(true)} />
  );
  const recording = failed ? (
    <>
      <span role="status">Playback failed.</span> <a href={study + clip + '.gif'}>Open original recording</a>
    </>
  ) : (
    <a href={src}>Open full-size replay</a>
  );

  if (simulations) {
    return (
      <div className={styles.trial}>
        <div className={styles.screen}>
          {!animation && <img src={animal.image} alt="" />}
          <div id={id} hidden={!open}>
            {animation}
          </div>
        </div>
        <div className={open ? styles.controls : undefined}>
          {toggle}
          {covered && (
            <span className={video.time}>
              <span className="sr-only">Duration </span>0:{String(seconds).padStart(2, '0')}
            </span>
          )}
          {open && recording}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.player} data-simulation={animal.slug}>
      <div className={page.clipActions}>
        {toggle}
        <span>
          {clip === 'arm' ? 'Scripted tabletop trial' : 'Scripted fin trials'} · {seconds} s
        </span>
        <Link to={resultsPath(animal.slug)}>Explore results →</Link>
      </div>
      {!open && children}
      <figure className={styles.replay} id={id} hidden={!open}>
        {animation}
        <figcaption>
          {!failed && caption} {recording}
        </figcaption>
      </figure>
    </div>
  );
}
