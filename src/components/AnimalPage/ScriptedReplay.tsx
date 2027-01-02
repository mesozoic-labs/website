import {useId, useState} from 'react';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import revision from '@site/labs-data.json';
import type {Animal} from '@site/src/data/animals';
import {GITHUB} from '@site/src/data/links';
import styles from './scriptedReplay.module.css';

// The sync script copies both the GIF and the measurements from this revision.
export function marineStudy(animal: Animal, view: 'tree' | 'blob' = 'blob') {
  return `${GITHUB}/mesozoic-labs/${view}/${revision.commit}/examples/${animal.slug}/`;
}

interface ScriptedReplayProps {
  animal: Animal;
  clip: 'arm' | 'swim';
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
  simulations: boolean;
}

export function ScriptedReplay({animal, clip, src, alt, caption, width, height, simulations}: ScriptedReplayProps) {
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

  return (
    <div className={styles.player} data-simulation={animal.slug}>
      <div className={styles.actions}>
        {hydrated ? (
          <button
            type="button"
            className={styles.play}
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
            {control}
          </button>
        ) : (
          <a className={styles.play} href={src}>
            {control}
          </a>
        )}
        <span>{clip === 'arm' ? 'Scripted tabletop trial · 6 s' : 'Scripted fin trials · 12 s'}</span>
        {!simulations && <Link to={'/animals/' + animal.slug + '/simulations#replay'}>Explore results →</Link>}
      </div>
      {/* The GIF runs continuously while mounted. Removing the image stops it. */}
      <figure className={styles.replay} id={id} hidden={!open}>
        {open && !failed && (
          <img src={src} data-clip={clip} alt={alt} width={width} height={height} onError={() => setFailed(true)} />
        )}
        <figcaption>
          {failed ? <span role="status">Playback failed.</span> : caption}{' '}
          <a href={failed ? study + clip + '.gif' : src}>
            {failed ? 'Open original recording' : 'Open full-size replay'}
          </a>
        </figcaption>
      </figure>
      {simulations && (
        <div className={styles.credits}>
          <span>
            Simulation by Mesozoic Labs · <a href="/licenses/animal-media.txt">Credits and license</a>
          </span>
          <Link to="/docs/aquatic-models#reproduce-the-trials">Run this trial</Link>
          <a href={marineStudy(animal, 'tree')}>View code on GitHub</a>
        </div>
      )}
    </div>
  );
}
