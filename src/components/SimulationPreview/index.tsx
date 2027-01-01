import {useId, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {GITHUB} from '@site/src/data/links';
import {siteFile} from '@site/src/data/siteRepository';
import {adultWalk, standingTrial} from '../AnimalPage/interpretation';
import {Player} from './Player';
import styles from './styles.module.css';

type Animal = 'triceratops' | 'stegosaurus';
const study = {
  triceratops: {
    name: 'Triceratops',
    species: 'triceratops_horridus',
    path: adultWalk.path,
    poster: adultWalk.poster,
    duration: '0:23',
    caption: 'After three seconds at rest, the model steps forward. Follow the bars to see which feet carry weight.',
  },
  stegosaurus: {
    name: 'Stegosaurus',
    species: 'stegosaurus_stenops',
    path: '/videos/stegosaurus_stenops_anatomical_reference_walk.mp4',
    poster: '/img/posters/stegosaurus_stenops_anatomical_reference_walk.webp',
    duration: '0:10',
    caption:
      'Watch the hips shift as each hind foot lifts. The bars show which feet carried weight over the last three seconds.',
  },
};

export function ProfileWalk({animal, children}: {animal: Animal; children: (play: ReactNode) => ReactNode}) {
  const clip = study[animal];
  const description = useId();
  useBrokenLinks().collectAnchor('simulation');
  return (
    <div id="simulation" className={styles.profileWalk} data-simulation={animal}>
      <Player
        clip="walk"
        src={clip.path}
        poster={clip.poster}
        duration={clip.duration}
        label={clip.name + ' walking on level ground'}
        descriptionId={description}
        renderModel={children}
      />
      <span className="sr-only" id={description}>
        Scripted MuJoCo simulation. {clip.caption}
      </span>
    </div>
  );
}

function Walk({animal, results}: {animal: Animal; results?: boolean}) {
  const clip = study[animal];
  const description = useId();
  return (
    <figure className={styles.clip}>
      <Player
        clip="walk"
        src={clip.path}
        poster={clip.poster}
        duration={clip.duration}
        label={clip.name + ' walking on level ground'}
        descriptionId={description}
      />
      <figcaption>
        <p className={styles.kicker}>Scripted walk · MuJoCo</p>
        <h3>Walking on level ground</h3>
        <p id={description}>{clip.caption}</p>
        <div className={styles.links}>
          {results && (
            <>
              <Link to={'/docs/models/' + clip.species + '/anatomical#run-the-simulation'}>Run this walk</Link>
              <a href={GITHUB + '/mesozoic-labs/tree/main/examples/' + clip.species}>View code on GitHub</a>
            </>
          )}
          <a href={siteFile('/static' + clip.path)}>
            Original recording<span className="sr-only"> of {clip.name} walking</span>
          </a>
        </div>
      </figcaption>
    </figure>
  );
}

function StandingTrial() {
  const description = useId();
  const readings = useId();
  const [open, setOpen] = useState(false);
  useBrokenLinks().collectAnchor('standing-trial');
  return (
    <figure className={styles.clip} id="standing-trial">
      <Player
        clip="balance"
        src={standingTrial + 'clean.mp4'}
        poster={standingTrial + 'poster.webp'}
        duration="0:10"
        label="Triceratops standing and balancing"
        descriptionId={description}
      />
      <figcaption>
        <p className={styles.kicker}>Trained controller · PPO preview</p>
        <h3>Standing and balance</h3>
        <p id={description}>
          Can a trained controller keep the animal still? In this ten-second trial it finishes 0.78 cm from its starting
          point.
        </p>
        <details onToggle={event => setOpen(event.currentTarget.open)}>
          <summary>Dashboard and trial details</summary>
          <p id={readings}>
            The lab reconstructed this dashboard from archived measurements. Peak drift was 0.85 cm. All three training
            seeds passed the original test. This episode remains a preview.
          </p>
          <p>Seed 42 · Physics r2 · Policy interface r3 · Visual r2</p>
          {open && (
            <Player
              clip="dashboard"
              src={standingTrial + 'dashboard.mp4'}
              poster={standingTrial + 'poster.webp'}
              duration="0:10"
              label="Triceratops standing with dashboard"
              descriptionId={readings}
            />
          )}
          <a
            className={styles.source}
            href="https://huggingface.co/mesozoic-labs/triceratops-horridus-anatomical-ppo/blob/1127355d6d693aeea395deeb2af5f90da65ef38c/hold/README.md"
          >
            Published episode and measurements
          </a>
        </details>
      </figcaption>
    </figure>
  );
}

function ResultsIntro({animal}: {animal: Animal}) {
  const trike = animal === 'triceratops';
  return (
    <header className={styles.intro}>
      <div className={styles.heading}>
        <h2 id="simulation">{trike ? 'Walking and balance' : 'A scripted walk'}</h2>
        {trike && (
          <nav aria-label="Training models">
            <Link to="#movements">Adult tests</Link>
            <Link to="#robot-movements">Robot tests</Link>
            <Link to="#robot-heading">Robot design</Link>
          </nav>
        )}
      </div>
      {trike ? (
        <p>
          The adult kept at least three feet down during its scripted walk. For the <Link to="/robot">60 cm robot</Link>
          , we’ll test two motors on a bench before building a leg.
        </p>
      ) : (
        <p>
          The model walked nearly 14 m in 56 seconds. We also test how weight shifts between four feet in our{' '}
          <Link to="/robot">Triceratops robot simulation</Link>.
        </p>
      )}
    </header>
  );
}

export function SimulationPreview({animal, heading, results}: {animal: Animal; heading?: string; results?: boolean}) {
  const {collectAnchor} = useBrokenLinks();
  if (heading || results) collectAnchor('simulation');
  const trike = animal === 'triceratops';
  return (
    <div className={styles.preview} data-simulation={animal}>
      {results && <ResultsIntro animal={animal} />}
      {heading && (
        <div className={styles.heading}>
          <h2 id="simulation">{heading}</h2>
          <Link to={'/docs/models/' + study[animal].species + '/anatomical'}>Model notes and tests →</Link>
        </div>
      )}
      <div className={trike ? styles.pair : styles.single}>
        <Walk animal={animal} results={results} />
        {trike && <StandingTrial />}
      </div>
    </div>
  );
}
