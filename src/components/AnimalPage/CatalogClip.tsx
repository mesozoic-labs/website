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
import {Trial, TrialResults} from './Trial';
import {trialReadings} from './trialReadings';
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
      title: 'Standing and balance',
      caption: 'Walking is still a training goal for both models.',
      revision: 4,
      description:
        'Watch the feet and tail as the trained controller keeps the body balanced. This ten-second trial used an earlier standing test.',
      source: hold + 'clean.mp4',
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
    title: 'Walking on level ground',
    caption: undefined,
    revision: walk.plant?.physics_revision,
    description: study.description,
    source: siteFile('/static' + walk.path),
    code: walk.controllerPath,
    guide: slug === 'dibothrosuchus_elaphros' ? 'balance-and-reference-walk' : 'reference-walk',
  };
}

export function CatalogClip({
  animal,
  model,
  children,
  tools,
}: {
  animal: Animal;
  model: Species;
  children?: ReactNode;
  tools?: ReactNode;
}) {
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
    ) : (
      <>{tools}</>
    );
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
    collectAnchor('simulation');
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
  const readings = trialReadings[animal.slug];
  return (
    <>
      <Trial
        slug={animal.slug}
        heading={clip.title}
        tools={tools}
        player={<Player {...shared} />}
        label={(walk ? 'Scripted walk' : 'Trained preview · PPO') + ' · ' + revision}
        description={clip.description}
        descriptionId={description}
        caption={clip.caption}
        guide={'/docs/models/' + animal.slug + '/anatomical#' + clip.guide}
        guideLabel={walk ? 'Walk and model notes' : 'Train this model'}
        code={GITHUB + '/mesozoic-labs/' + (walk ? 'blob' : 'tree') + '/main/' + clip.code}
        recording={clip.source}
      />
      {readings && (
        <TrialResults source={readings.source} values={readings.values}>
          <p className={styles.measureText}>{readings.note}</p>
        </TrialResults>
      )}
    </>
  );
}
