import {useLocation} from '@docusaurus/router';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useIsBrowser from '@docusaurus/useIsBrowser';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import SharePreview from '@site/src/components/SharePreview';
import {trainingVideoDescription} from '@site/src/components/SpeciesVideoSection/descriptions';
import {ANIMALS, animalModelImage, type Animal} from '@site/src/data/animals';
import {siteFile} from '@site/src/data/siteRepository';
import {headlineFor, posterFor, type Species} from '@site/src/data/species';
import {AnimalHeader} from './AnimalHeader';
import BrachiosaurusEvidence from './BrachiosaurusEvidence';
import MovementStudy, {StudyRecording} from './MovementStudy';
import {ReplayChoice} from './ReplayChoice';
import {INTERPRETATIONS, studyLabel} from './interpretation';
import styles from './styles.module.css';

const REPO = 'https://github.com/mesozoic-labs/mesozoic-labs';

function MovementStudies({animal, model}: {animal: Animal; model: Species}) {
  const study = INTERPRETATIONS[animal.slug];
  useBrokenLinks().collectAnchor('movements');
  const result = model.featuredResult;
  const headline = result && headlineFor(result);
  const docsPath = '/docs/models/' + animal.slug + '/' + model.embodiment;
  const details = model.embodiment === 'robot' ? study?.robot : study;

  return (
    <>
      <section aria-labelledby="movements">
        <div className={styles.sectionHead}>
          <h2 id="movements" tabIndex={-1}>Movement studies</h2>
          <Link to={docsPath}>Open model notes</Link>
        </div>
        <div className={styles.studyGrid}>
          {model.stages.map((stage) => {
            const label = studyLabel(study, model.embodiment, stage.id);
            const reference = label?.referenceRecording;
            return (
              <MovementStudy
                key={stage.id}
                label={stage.title}
                title={label?.title ?? stage.title}
                description={label?.description ?? stage.description}
                href={REPO + '/blob/main/' + (reference?.controllerPath ?? stage.configPath)}
                linkLabel={reference ? 'Reference walk controller' : 'Current training settings'}
              />
            );
          })}
        </div>
      </section>
      <dl className={styles.specs}>
        <div><dt>Support</dt><dd>{model.gait === 'Quadrupedal' ? 'Four limbs' : model.embodiment === 'robot' ? 'Two legs' : 'Two hind limbs'}</dd></div>
        <div>
          <dt>{details?.detailLabel ?? 'Observations'}</dt>
          <dd>{details?.detail ?? model.observationDim}</dd>
        </div>
        <div><dt>Whole model</dt><dd>{model.actuators} actuators</dd></div>
      </dl>
      {result && headline && (
        <section className={styles.result} aria-labelledby="run">
          <div>
            <h2 id="run">Published run</h2>
            <p>{result.algorithm} · {result.date} · {result.provenance.modelRevisionStatus} model · {result.provenance.verificationStatus}</p>
          </div>
          <p><strong>{headline.value}</strong> {headline.label}</p>
          <a href={REPO + '/blob/main/' + result.summaryPath}>Run record</a>
        </section>
      )}
    </>
  );
}

const movements: Record<string, string> = {
  hold: 'Standing',
  recover: 'Regaining balance',
  locomote: 'Walking',
  follow_direction: 'Following directions',
};

function modelReplays(model: Species) {
  const study = INTERPRETATIONS[model.species];
  return model.stages.flatMap(stage => {
    const label = studyLabel(study, model.embodiment, stage.id);
    const reference = label?.referenceRecording;
    const video = stage.video;
    const path = reference?.path ?? video?.path;
    const caption = reference?.caption ?? (video &&
      `${video.algorithm} simulation · ${video.modelRevisionStatus} model · ${video.verificationStatus} recording`);
    if (!path || !caption) return [];

    const descriptionId = 'recording-' + stage.id;
    const description = trainingVideoDescription(path) ?? label?.description ?? stage.description;
    return [(
      <ReplayChoice key={stage.id} title={movements[stage.id] ?? stage.title}
        subtitle={reference ? 'Scripted reference' : caption}>
        <p id={descriptionId}>{description}</p>
        <StudyRecording descriptionId={descriptionId} recording={{
          src: path,
          poster: posterFor(path),
          label: `${model.name} simulation, stage ${stage.label}: ${stage.title} (silent video)`,
          caption,
          source: siteFile('/static' + path),
        }} />
      </ReplayChoice>
    )];
  });
}

function SpeciesSpread({animal}: {animal: Animal}) {
  const location = useLocation();
  const isBrowser = useIsBrowser();
  const version = isBrowser ? new URLSearchParams(location.search).get('version') : null;
  // This published route opened the Triceratops robot before the adult was registered.
  const defaultVersion = animal.slug === 'triceratops_horridus' ? 'robot' : null;
  const model = animal.models.find((entry) => entry.embodiment === (version ?? defaultVersion)) ?? animal.models[0];
  const study = INTERPRETATIONS[animal.slug];
  const isRobot = model.embodiment === 'robot';
  const details = isRobot ? study?.robot : study;
  const hasVersions = animal.models.length > 1;

  return (
    <Layout title={animal.name} description={animal.summary}>
      {animal.slug === 'brachiosaurus_altithorax' && <SharePreview page="brachiosaurus" />}
      <main className={styles.page}>
        <AnimalHeader
          animal={animal}
          model={model}
          replays={modelReplays(model)}
          researchSlug={model.species}
          classification={study?.classification ?? model.gait}
          collection={hasVersions ? 'Anatomy & robotics' : isRobot ? 'Robot studies' : 'Anatomical studies'}
          modelLabel={isRobot ? 'Robot model' : 'Anatomical model'}
          title={details?.title ?? model.specialty}
          description={details?.anatomy ?? animal.summary}
          image={animalModelImage(model)}
          alt={details?.alt ?? model.name}
          caption={`MuJoCo · ${isRobot ? 'Robot' : 'Anatomical model'} in its reference pose`}
          source={REPO + '/blob/main/' + model.model.path}
        >
          {animal.slug === 'brachiosaurus_altithorax' && (
            <BrachiosaurusEvidence image={animalModelImage(model)} />
          )}
          <MovementStudies key={model.embodiment} animal={animal} model={model} />
        </AnimalHeader>
      </main>
    </Layout>
  );
}

export default function AnimalPage({slug}: {slug: string}) {
  const animal = ANIMALS.find((candidate) => candidate.slug === slug);
  if (!animal?.models.length) throw new Error('Unknown catalog animal: ' + slug);
  return <SpeciesSpread key={slug} animal={animal} />;
}
