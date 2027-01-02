import {useContext} from 'react';
import {useLocation} from '@docusaurus/router';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useIsBrowser from '@docusaurus/useIsBrowser';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import SharePreview from '@site/src/components/SharePreview';
import {trainingVideoDescription} from '@site/src/components/SpeciesVideoSection/descriptions';
import {ANIMALS, animalModelImage, fossilPath, type Animal} from '@site/src/data/animals';
import {siteFile} from '@site/src/data/siteRepository';
import {headlineFor, posterFor, type Species, type SpeciesStage} from '@site/src/data/species';
import {previewFor} from '@site/src/data/replayPreviews';
import {catalogDescription, profileTitle} from './metadata';
import {AnimalHeader} from './AnimalHeader';
import {BehaviorsActive} from './AnimalTabs';
import {BehaviorStatus} from './BehaviorStatus';
import {useCertificationBoard} from '../CertificationBoard/useCertificationBoard';
import type {BehaviorRow} from '../../data/certification';
import {StudyRecording} from './MovementStudy';
import {PublishedReplay, usePublishedReplay} from './PublishedReplay';
import type {Replay} from './replays';
import {CurrentPlant, ReplayChoice} from './ReplayChoice';
import {standingTrial, INTERPRETATIONS, studyLabel, type StudyLabel} from './interpretation';
import styles from './styles.module.css';

const REPO = 'https://github.com/mesozoic-labs/mesozoic-labs';

// Subscribe only when the simulation page or legacy movement tab is visible.
export function ActiveModelBehaviors({model, heading}: {model: Species; heading?: string}) {
  const active = useContext(BehaviorsActive);
  const {rows, loading} = useCertificationBoard(active);
  // Marine results are also available from the bundled training catalog.
  const pending = loading && model.workflow !== 'swim';
  return <ModelBehaviors model={model} heading={heading} rows={pending ? undefined : rows} />;
}

export function ModelBehaviors({
  model,
  rows,
  heading = 'Training goals and replays',
  id = 'movements',
  summary = false,
}: {
  model: Species;
  rows: BehaviorRow[] | undefined;
  heading?: string;
  id?: string;
  summary?: boolean;
}) {
  useBrokenLinks().collectAnchor(id);
  const swimming = model.workflow === 'swim';
  const result = model.featuredResult;
  const headline = result && headlineFor(result);
  const docsPath = '/docs/models/' + model.species + '/' + model.embodiment;
  const robot = model.embodiment === 'robot';
  const runId = id === 'movements' ? 'run' : id + '-run';

  return (
    <section aria-labelledby={id}>
      {!summary && !swimming && id === 'movements' && (
        <p className={styles.explanation}>
          Ready means a public Hugging Face record confirms certification for this model in simulation. Preview means we
          could not confirm it. Recordings can show earlier models or scripted movements.
        </p>
      )}
      {summary ? (
        <h3 id={id} tabIndex={-1}>
          {heading}
        </h3>
      ) : (
        <>
          <div className={styles.sectionHead}>
            <h2 id={id} tabIndex={-1}>
              {heading}
            </h2>
            <Link to={docsPath}>
              Open model notes<span className="sr-only"> for {model.name}</span>
            </Link>
          </div>
          {swimming ? (
            <p className={styles.explanation}>
              Ready means the training catalog confirms certification in paired swimming tests. One verified pass
              unlocks the next behavior. To confirm replication, repeat the test with a different training seed.{' '}
              <Link to="/collaborate#certification">Check the certification board</Link>
            </p>
          ) : (
            <CurrentPlant plant={model.model.plantContract} />
          )}
        </>
      )}
      <div className={styles.behaviors}>
        {model.stages.map(stage => (
          <Behavior
            key={stage.id}
            model={model}
            stage={stage}
            id={id}
            summary={summary}
            row={rows?.find(row => row.model === model && row.stage.id === stage.id)}
          />
        ))}
      </div>
      {summary && (
        <div className={styles.trainingLinks}>
          <Link to={docsPath + (robot ? '#training' : '#training-the-adult')}>
            {robot ? 'Train the robot model' : 'Train the adult model'}
          </Link>
          <Link to={'/animals/' + model.species + '?version=' + model.embodiment + '#movements'}>
            {robot ? 'Robot' : 'Adult'} model details
          </Link>
        </div>
      )}
      {result && headline && (
        <section className={styles.result} aria-labelledby={runId}>
          <div>
            <h3 id={runId}>Published run</h3>
            <p>
              {result.algorithm} · {result.date} · {result.provenance.modelRevisionStatus} model ·{' '}
              {result.provenance.verificationStatus}
            </p>
          </div>
          <p>
            <strong>{headline.value}</strong> {headline.label}
          </p>
          <a href={REPO + '/blob/main/' + result.summaryPath}>
            Run record<span className="sr-only"> for {model.name}</span>
          </a>
        </section>
      )}
    </section>
  );
}

const movements: Record<string, string> = {
  hold: 'Standing',
  recover: 'Regaining balance',
  locomote: 'Walking',
  follow_direction: 'Following directions',
};

function Behavior({
  model,
  stage,
  id,
  summary,
  row,
}: {
  model: Species;
  stage: SpeciesStage;
  id: string;
  summary: boolean;
  row: BehaviorRow | undefined;
}) {
  const release = usePublishedReplay(model, stage);
  const study = INTERPRETATIONS[model.species];
  const label = studyLabel(study, model.embodiment, stage.id);
  // Reference captions describe a scripted film. Use the actual training
  // objective here so a successful demonstration cannot imply a pass.
  const description =
    stage.id === 'locomote' && label?.referenceRecording
      ? 'Walk at the requested speed, stay on course and stand still when the command is zero.'
      : (label?.description ?? stage.description);
  const title = model.workflow === 'swim' ? stage.title : (movements[stage.id] ?? label?.title ?? stage.title);
  const context = title + ' · ' + model.name;
  const titleId = id + '-' + stage.id;
  const status = stage.deliverable ? <BehaviorStatus row={row} /> : <BehaviorStatus status="training" />;
  const replays = (
    <BehaviorReplays model={model} stage={stage} label={label} context={context} release={release} summary={summary} />
  );
  if (summary) {
    return (
      <article className={styles.test} aria-labelledby={titleId}>
        <h4 id={titleId}>{title}</h4>
        {status}
        {replays}
      </article>
    );
  }
  return (
    <article className={styles.behavior} aria-labelledby={titleId}>
      <div>
        <p className={styles.label}>{model.workflow === 'swim' ? `Stage ${stage.position}` : stage.title}</p>
        <h3 id={titleId}>{title}</h3>
        {status}
      </div>
      <div>
        <p>{/[.!?]$/.test(description) ? description : description + '.'}</p>
        {model.workflow === 'swim' ? (
          <details>
            <summary>Pass criteria</summary>
            <p>{stage.passCriteria}</p>
          </details>
        ) : (
          replays
        )}
        <a href={REPO + '/blob/main/' + stage.configPath} className={styles.settings}>
          Training settings<span className="sr-only"> for {context}</span>
        </a>
      </div>
    </article>
  );
}

function BehaviorReplays({
  model,
  stage,
  label,
  context,
  release,
  summary,
}: {
  summary: boolean;
  release: Replay | null | undefined;
  model: Species;
  stage: SpeciesStage;
  label?: StudyLabel;
  context: string;
}) {
  const current = model.model.plantContract;
  const preview = previewFor(model, stage.id);
  // Scripted walks and the Triceratops standing trial are already featured above the results.
  // Keep new releases available here without repeating the featured recordings.
  const featuredWalk = !!label?.referenceRecording;
  const featuredHold =
    model.species === 'triceratops_horridus' && model.embodiment === 'anatomical' && stage.id === 'hold';
  const reference = label?.referenceRecording;
  const video = stage.video;
  const caption =
    video &&
    `${video.algorithm} simulation · ${video.modelRevisionStatus} model · ${video.verificationStatus} recording`;
  // configs/plant_versions.toml at the recorded Labs commit. The recordings
  // predate artifact hashes and retain the catalog's unverified label.
  const archivedPlant =
    model.species === 'brachiosaurus_altithorax' &&
    model.embodiment === 'anatomical' &&
    video?.repositoryCommit === 'e179198baddbaa1b3003031b7e97472594946b34'
      ? {physics_revision: 1, policy_interface_revision: 1, visual_revision: 1}
      : undefined;
  const id = model.embodiment + '-' + stage.id;
  const empty = !preview && !reference && !video ? <small className={styles.empty}>No replay yet</small> : null;

  return (
    <>
      {featuredWalk && (
        <p>
          <a href="#simulation">See the scripted walk</a>
        </p>
      )}
      {featuredHold && (
        <p>
          <a href="#standing-trial">See the standing trial</a>
        </p>
      )}
      {release && release.clean !== standingTrial + 'clean.mp4' && (
        <PublishedReplay model={model} stage={stage} context={context} release={release} />
      )}
      {!summary && !featuredWalk && !featuredHold && release === null && empty}
      {preview && (
        <ReplayChoice
          title="Watch replay"
          context={context}
          subtitle="Preview · Not ready yet"
          preview
          current={current}
          recorded={preview.plant}
        >
          <p id={id + '-preview'}>{preview.description}</p>
          <StudyRecording
            descriptionId={id + '-preview'}
            recording={{
              src: preview.path,
              poster: animalModelImage(model),
              label: `${model.name} · ${stage.title} preview (silent video)`,
              caption: 'Preview · Not ready yet',
              source: siteFile('/static' + preview.path),
            }}
          />
        </ReplayChoice>
      )}
      {video && caption && (
        <ReplayChoice
          title="Watch replay"
          context={context}
          subtitle={'Trained behavior · ' + caption}
          current={current}
          recorded={archivedPlant}
          fromCommit
        >
          <p id={id}>{trainingVideoDescription(video.path) ?? stage.description}</p>
          <StudyRecording
            descriptionId={id}
            recording={{
              src: video.path,
              poster: posterFor(video.path),
              label: `${model.name} simulation, stage ${stage.label}: ${stage.title} (silent video)`,
              caption,
              source: siteFile('/static' + video.path),
            }}
          />
        </ReplayChoice>
      )}
    </>
  );
}

function SpeciesSpread({animal, simulations}: {animal: Animal; simulations: boolean}) {
  const location = useLocation();
  const isBrowser = useIsBrowser();
  const version = isBrowser ? new URLSearchParams(location.search).get('version') : null;
  // This published route opened the Triceratops robot before the adult was registered.
  const defaultVersion = animal.slug === 'triceratops_horridus' ? 'robot' : null;
  const model = animal.models.find(entry => entry.embodiment === (version ?? defaultVersion)) ?? animal.models[0];
  const study = INTERPRETATIONS[animal.slug];
  const isRobot = model.embodiment === 'robot';
  const details = isRobot ? study?.robot : study;
  const title =
    animal.slug === 'triceratops_horridus'
      ? `${animal.name} · ${isRobot ? 'Robot' : 'Anatomical'} movement tests`
      : profileTitle(animal);

  return (
    <Layout
      title={simulations ? animal.name + ' simulations' : title}
      description={catalogDescription(animal, simulations)}
    >
      {!simulations && animal.slug === 'brachiosaurus_altithorax' && <SharePreview page="brachiosaurus" />}
      <main className={styles.page}>
        <AnimalHeader
          animal={animal}
          simulations={simulations}
          model={model}
          behaviors={<ActiveModelBehaviors model={model} />}
          speciesId={model.species}
          classification={study?.classification ?? model.gait}
          collection={
            animal.models.length > 1 ? 'Anatomy & robotics' : isRobot ? 'Robot studies' : 'Anatomical studies'
          }
          modelLabel={isRobot ? 'Robot simulation' : 'Anatomical model'}
          title={details?.title ?? model.specialty}
          description={details?.anatomy ?? animal.summary}
          image={animalModelImage(model)}
          alt={details?.alt ?? model.name}
          caption={`MuJoCo · ${isRobot ? 'Simulated robot' : 'Anatomical model'} in its reference pose`}
          source={REPO + '/blob/main/' + model.model.path}
        >
          <dl className={styles.specs}>
            <div>
              <dt>Support</dt>
              <dd>
                {model.gait === 'Quadrupedal'
                  ? 'Four limbs'
                  : model.embodiment === 'robot'
                    ? 'Two legs'
                    : 'Two hind limbs'}
              </dd>
            </div>
            <div>
              <dt>{details?.detailLabel ?? 'Observations'}</dt>
              <dd>{details?.detail ?? model.observationDim}</dd>
            </div>
            <div>
              <dt>Whole model</dt>
              <dd>{model.actuators} actuators</dd>
            </div>
          </dl>
          {!simulations && animal.slug === 'brachiosaurus_altithorax' && (
            <Link className={styles.repository} to={fossilPath(animal) + '#fossil-evidence'}>
              Which details come from fossils? See the labeled diagram →
            </Link>
          )}
        </AnimalHeader>
      </main>
    </Layout>
  );
}

export default function AnimalPage({slug, simulations = false}: {slug: string; simulations?: boolean}) {
  const animal = ANIMALS.find(candidate => candidate.slug === slug);
  if (!animal?.models.length) throw new Error('Unknown catalog animal: ' + slug);
  return <SpeciesSpread key={slug} animal={animal} simulations={simulations} />;
}
