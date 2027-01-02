import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import {fossilPath, huggingFaceRepository, simulationPath, type Animal} from '@site/src/data/animals';
import type {Species} from '@site/src/data/species';
import {SimulationPreview} from '../SimulationPreview';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {ProfileStudy} from '../FossilStudy/ProfileStudy';
import {CatalogClip} from './CatalogClip';
import {SpeciesHeading} from './SpeciesNav';
import {AnimalTabs, BehaviorsActive} from './AnimalTabs';
import {PlaygroundLink} from './PlaygroundLink';
import {RotationHelp, Turntable, useTurntableMotion} from './Turntable';
import styles from './styles.module.css';

interface AnimalHeaderProps {
  animal: Animal;
  model?: Species;
  behaviors: ReactNode;
  children?: ReactNode;
  renderProfile?: (pose: ReactNode) => ReactNode;
  simulations?: boolean;
  speciesId: string;
  classification: string;
  collection: string;
  collectionTo?: string;
  modelLabel: string;
  title: string;
  description: string;
  image: string;
  alt: string;
  caption: string;
  source: string;
  sourceLabel?: string;
  compact?: boolean;
}

export function AnimalHeader({
  animal,
  model,
  behaviors,
  children,
  renderProfile,
  simulations = false,
  speciesId,
  classification,
  collection,
  collectionTo,
  ...figure
}: AnimalHeaderProps) {
  const {name, scientificName} = animal;
  const hydrated = useIsBrowser();
  const versions = model && animal.models.length > 1 && (
    <nav className={styles.versions} aria-label="Choose a model">
      {animal.models.map(option => (
        <Link
          key={option.embodiment}
          to={'/animals/' + animal.slug + (simulations ? '/simulations' : '') + '?version=' + option.embodiment}
          aria-current={option.embodiment === model.embodiment ? 'true' : undefined}
        >
          {option.embodiment === 'robot' ? 'Robot simulation' : 'Anatomical model'}
        </Link>
      ))}
    </nav>
  );
  const pose = <ModelFigure name={name} {...figure} />;
  const repository = model && <ModelRepository speciesId={speciesId} scientificName={scientificName} />;
  function withTrial(view: ReactNode) {
    if (!model) return renderProfile ? renderProfile(view) : view;
    return (
      <CatalogClip key={model.embodiment} animal={animal} model={model}>
        {view}
      </CatalogClip>
    );
  }

  // Keep the separate Triceratops training-model route and its legacy tabs.
  if (animal.slug !== 'triceratops_horridus') {
    return (
      <>
        <SpeciesHeading animal={animal} active={simulations ? 'simulations' : 'profile'} />
        {!simulations && versions}
        {simulations ? (
          <>
            <BehaviorsActive.Provider key={model?.embodiment} value={hydrated}>
              {model && <CatalogClip animal={animal} model={model} tools={versions} />}
              {behaviors}
            </BehaviorsActive.Provider>
            {repository}
          </>
        ) : (
          <>
            <ProfileStudy
              key={animal.slug}
              animal={animal}
              model={pose}
              renderProfile={withTrial}
              evidence={
                <div className={styles.modelCredits}>
                  <a href={figure.source}>{figure.sourceLabel ?? 'Anatomical model source'}</a>
                  <a href="/licenses/animal-media.txt">Simulation credits</a>
                </div>
              }
            >
              <h2>{figure.title}</h2>
              <p>{figure.description}</p>
            </ProfileStudy>
            {children}
          </>
        )}
        {model?.species === 'compsognathus_longipes' && model.embodiment === 'robot' && (
          <p className={styles.measureText}>
            Leg mechanism adapted from Open Duck Mini v2 by apirrone and contributors.{' '}
            <a href="/licenses/open-duck-mini-notice.txt">Changes and credits</a> ·{' '}
            <a href="/licenses/open-duck-mini-apache-2.0.txt">Apache License 2.0</a>
          </p>
        )}
      </>
    );
  }
  return (
    <>
      <div className={styles.profileLinks}>
        <div className={styles.breadcrumb}>
          <Link to="/animals">Animal collection</Link>
          <span aria-hidden="true"> / </span>
          {collectionTo ? <Link to={collectionTo}>{collection}</Link> : collection}
        </div>
      </div>
      <div className={styles.titleRow}>
        <div>
          <h1>{name}</h1>
          <p className={styles.scientificName}>
            <i>{scientificName}</i>
          </p>
        </div>
        <div className={styles.profileAction}>
          <p className={styles.classification}>{classification}</p>
          <PlaygroundLink animal={animal} describe />
        </div>
      </div>
      {versions}
      {model?.species === 'triceratops_horridus' && model.embodiment === 'anatomical' && (
        <SimulationPreview animal="triceratops" heading="Movement &amp; simulation" />
      )}
      <Link
        className={styles.returnLink}
        to={simulationPath(animal) + (model?.embodiment === 'robot' ? '#robot-movements' : '#movements')}
      >
        ← Back to Triceratops simulations
      </Link>
      <AnimalTabs key={model?.embodiment} animal={name} record={fossilPath(animal)} behaviors={behaviors}>
        {pose}
        {children}
      </AnimalTabs>
      {repository}
    </>
  );
}

export function ModelRepository({speciesId, scientificName}: {speciesId: string; scientificName: string}) {
  return (
    <a className={styles.repository} href={huggingFaceRepository(speciesId)}>
      Hugging Face<span className="sr-only"> repository for {scientificName} (anatomical PPO)</span>
      <svg
        aria-hidden="true"
        width="15"
        height="15"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path d="M3 13 13 3M4 3h9v9" />
      </svg>
    </a>
  );
}

type FigureProps = Pick<
  AnimalHeaderProps,
  'modelLabel' | 'title' | 'description' | 'image' | 'alt' | 'caption' | 'source' | 'sourceLabel' | 'compact'
> & {name: string};

export function ModelFigure({
  name,
  modelLabel,
  title,
  description,
  image,
  alt,
  caption,
  source,
  sourceLabel = 'Model source',
  compact,
}: FigureProps) {
  const motion = useTurntableMotion();
  return (
    <figure className={compact ? styles.compactSpecimen : styles.specimen}>
      <div className={styles.plate}>
        <Turntable key={image} name={name} className={styles.specimenImage} image={image} alt={alt} motion={motion} />
        <div className={styles.plateText}>
          <p className={styles.meta}>{modelLabel}</p>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
      </div>
      <figcaption className={styles.caption}>
        <span className={styles.captionControls}>
          {caption}
          <RotationHelp motion={motion} />
        </span>
        <a href={source}>{sourceLabel}</a>
      </figcaption>
    </figure>
  );
}
