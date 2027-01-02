import {useId, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {GITHUB} from '@site/src/data/links';
import {siteFile} from '@site/src/data/siteRepository';
import {adultWalk, standingTrial} from '../AnimalPage/interpretation';
import {Trial} from '../AnimalPage/Trial';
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

function Walk({animal}: {animal: Animal}) {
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

// Model guides retain their compact previews. Species pages present
// the measurements of the main experiment before additional recordings.
export function WalkStudy({animal}: {animal: Animal}) {
  const clip = study[animal];
  const description = useId();
  const trike = animal === 'triceratops';
  return (
    <Trial
      slug={animal}
      heading="Walking on level ground"
      player={
        <Player
          clip="walk"
          src={clip.path}
          poster={clip.poster}
          duration={clip.duration}
          label={clip.name + ' walking on level ground'}
          descriptionId={description}
        />
      }
      label="Scripted walk · MuJoCo"
      description={clip.caption}
      descriptionId={description}
      caption={
        trike ? (
          <>
            Compare the adult’s footfalls with the gait of our simulated <Link to="/robot">60 cm robot</Link>.
          </>
        ) : (
          <>
            Compare how the feet share the load in our <Link to="/robot">Triceratops robot simulation</Link>.
          </>
        )
      }
      guide={'/docs/models/' + clip.species + '/anatomical#run-the-simulation'}
      guideLabel="Run this walk"
      code={GITHUB + '/mesozoic-labs/tree/main/examples/' + clip.species}
      recording={siteFile('/static' + clip.path)}
      recordingLabel={
        <>
          Original recording<span className="sr-only"> of {clip.name} walking</span>
        </>
      }
    />
  );
}

export function StandingStudy() {
  return (
    <div className={styles.preview} data-simulation="triceratops">
      <div className={styles.single}>
        <StandingTrial />
      </div>
    </div>
  );
}

export function SimulationPreview({animal, heading}: {animal: Animal; heading?: string}) {
  const {collectAnchor} = useBrokenLinks();
  if (heading) collectAnchor('simulation');
  const trike = animal === 'triceratops';
  return (
    <div className={styles.preview} data-simulation={animal}>
      {heading && (
        <div className={styles.heading}>
          <h2 id="simulation">{heading}</h2>
          <Link to={'/docs/models/' + study[animal].species + '/anatomical'}>Model notes and tests →</Link>
        </div>
      )}
      <div className={trike ? styles.pair : styles.single}>
        <Walk animal={animal} />
        {trike && <StandingTrial />}
      </div>
    </div>
  );
}
