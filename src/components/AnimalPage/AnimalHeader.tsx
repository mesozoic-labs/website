import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import {fossilPath, huggingFaceRepository, type Animal} from '@site/src/data/animals';
import type {Species} from '@site/src/data/species';
import {SimulationPreview} from '../SimulationPreview';
import {AnimalTabs} from './AnimalTabs';
import {PlaygroundLink} from './PlaygroundLink';
import {RotationHelp, Turntable, useTurntableMotion} from './Turntable';
import styles from './styles.module.css';

interface AnimalHeaderProps {
  animal: Animal;
  model?: Species;
  behaviors: ReactNode;
  children?: ReactNode;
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
  repositoryNote?: string;
  compact?: boolean;
}

export function AnimalHeader({
  animal,
  model,
  behaviors,
  children,
  speciesId,
  classification,
  collection,
  collectionTo,
  repositoryNote,
  ...figure
}: AnimalHeaderProps) {
  const {name, scientificName} = animal;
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
      {model && animal.models.length > 1 && (
        <nav className={styles.versions} aria-label="Choose a model">
          {animal.models.map(option => (
            <Link
              key={option.embodiment}
              to={'/animals/' + animal.slug + '?version=' + option.embodiment}
              aria-current={option.embodiment === model.embodiment ? 'true' : undefined}
            >
              {option.embodiment === 'robot' ? 'Robot simulation' : 'Anatomical model'}
            </Link>
          ))}
        </nav>
      )}
      {model?.species === 'triceratops_horridus' && model.embodiment === 'anatomical' && (
        <SimulationPreview animal="triceratops" heading="Movement &amp; simulation" />
      )}
      <AnimalTabs key={model?.embodiment} animal={name} record={fossilPath(animal)} behaviors={behaviors}>
        <ModelFigure name={name} {...figure} />
        {children}
      </AnimalTabs>
      <ModelRepository speciesId={speciesId} scientificName={scientificName} repositoryNote={repositoryNote} />
    </>
  );
}

export function ModelRepository({
  speciesId,
  scientificName,
  repositoryNote,
}: {
  speciesId: string;
  scientificName: string;
  repositoryNote?: string;
}) {
  return (
    <a className={styles.repository} href={huggingFaceRepository(speciesId)}>
      Hugging Face<span className="sr-only"> repository for {scientificName} (anatomical PPO)</span>
      {repositoryNote && ` (${repositoryNote})`}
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
