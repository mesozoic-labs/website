import {useId, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {simulationPath, type Animal} from '@site/src/data/animals';
import {posterFor, type Species} from '@site/src/data/species';
import {GITHUB} from '@site/src/data/links';
import {siteFile} from '@site/src/data/siteRepository';
import {Player} from '../SimulationPreview/Player';
import video from '../SimulationPreview/styles.module.css';
import {studyLabel, INTERPRETATIONS} from './interpretation';
import {useModelQuery} from './SpeciesNav';
import styles from './styles.module.css';

const durations: Record<string, string> = {
  allosaurus_fragilis: '0:12',
  brachiosaurus_altithorax: '0:08',
  dibothrosuchus_elaphros: '0:20',
  tyrannosaurus_rex: '0:16',
  velociraptor_mongoliensis: '0:16',
};

// The lab publishes this episode to its own replay host. Pin it to the
// description in the corresponding release. The current badge is independent.
const hold =
  'https://media.mesozoiclabs.com/replays/compsognathus_longipes/anatomical/ppo/hold/6eb08e88306817077efc6bda7fae30995351d8b0d20b2f5fceb63eeaad219160/';
const episode =
  'https://huggingface.co/mesozoic-labs/compsognathus-longipes-anatomical-ppo/blob/f0e728e4ac036633fcd1a5c5876e5d23195bec39/hold/README.md';

function recording(animal: Animal, model: Species) {
  const slug = animal.slug;
  if (model.embodiment !== 'anatomical') return;
  if (slug === 'compsognathus_longipes') {
    return {
      clip: 'balance' as const,
      src: hold + 'clean.mp4',
      poster: hold + 'poster.webp',
      duration: '0:10',
      label: animal.name + ' standing and balancing',
      title: 'Balancing on two feet',
      caption: 'Controller trained with PPO · Standing test',
      revision: 4,
      description:
        'The trained model ends this ten-second standing trial 0.16 cm from its starting point. The test has since changed.',
      source: episode,
      code: 'environments/compsognathus_longipes',
      guide: 'training',
    };
  }
  const study = studyLabel(INTERPRETATIONS[slug], model.embodiment, 'locomote');
  const walk = study?.referenceRecording;
  if (!walk) return;
  return {
    clip: 'walk' as const,
    src: walk.path,
    poster: walk.poster ?? posterFor(walk.path),
    duration: durations[slug],
    label: animal.name + ' walking on level ground',
    title: study.title,
    caption: walk.caption.replace('Scripted reference walk · ', ''),
    revision: walk.plant?.physics_revision,
    description: study.description,
    source: siteFile('/static' + walk.path),
    code: walk.controllerPath,
    guide: slug === 'dibothrosuchus_elaphros' ? 'balance-and-reference-walk' : 'reference-walk',
  };
}

export function CatalogClip({animal, model, children}: {animal: Animal; model: Species; children?: ReactNode}) {
  const name = useId();
  const {collectAnchor} = useBrokenLinks();
  const query = useModelQuery(animal);
  const clip = recording(animal, model);
  if (!clip)
    return children ? (
      <>
        {children}
        <Link className={styles.repository} to={simulationPath(animal) + query}>
          Explore movement tests →
        </Link>
      </>
    ) : null;
  collectAnchor('simulation');
  const walk = clip.clip === 'walk';
  const earlier =
    clip.revision && model.model.plantContract && clip.revision < model.model.plantContract.physics.revision;
  const revision = clip.revision
    ? (earlier ? 'Earlier model · ' : '') + 'Physics r' + clip.revision
    : 'Model revision unknown';
  const description = walk ? 'anatomical-locomote-reference' : name;
  const shared = {
    src: clip.src,
    clip: clip.clip,
    label: clip.label,
    descriptionId: description,
    duration: clip.duration,
    poster: clip.poster,
  };
  if (children) {
    return (
      <div className={video.profileWalk} id="simulation" data-simulation={animal.slug}>
        <Player
          {...shared}
          renderModel={play => (
            <>
              <div className={styles.clipActions}>
                {play}
                <span>
                  {walk ? 'Scripted walk' : 'Trained preview'} · {earlier ? 'Earlier model' : clip.duration}
                </span>
                <Link to={simulationPath(animal) + query + '#simulation'}>Explore results →</Link>
              </div>
              {children}
            </>
          )}
        />
        <span id={description} className="sr-only">
          {clip.description}
        </span>
      </div>
    );
  }
  return (
    <section className={styles.clipStudy} data-simulation={animal.slug} aria-labelledby="simulation">
      <h2 id="simulation">{clip.title}</h2>
      <div className={styles.clipPair}>
        <Player {...shared} />
        <div>
          <p className={styles.clipLabel}>
            {walk ? 'Scripted walk' : 'Trained preview'} · {revision}
          </p>
          <p id={description}>{clip.description}</p>
          <p className={styles.meta}>{clip.caption}</p>
          <div className={styles.clipActions}>
            <Link to={'/docs/models/' + animal.slug + '/anatomical#' + clip.guide}>
              {walk ? 'Walk and model notes' : 'Train this model'}
            </Link>
            <a href={GITHUB + '/mesozoic-labs/' + (walk ? 'blob' : 'tree') + '/main/' + clip.code}>
              View code on GitHub
            </a>
          </div>
        </div>
      </div>
      <div className={styles.caption}>
        <span>
          Mesozoic Labs · <a href="/licenses/animal-media.txt">Credits and licenses</a>
        </span>
        <a href={clip.source}>{walk ? 'Original recording' : 'Published episode and measurements'}</a>
      </div>
    </section>
  );
}
