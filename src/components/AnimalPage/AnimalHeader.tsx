import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import type {Animal} from '@site/src/data/animals';
import type {Species} from '@site/src/data/species';
import {AnimalTabs} from './AnimalTabs';
import {RotationButton, Turntable, useTurntableMotion} from './Turntable';
import styles from './styles.module.css';

interface AnimalHeaderProps {
  animal: Animal;
  model?: Species;
  replays?: ReactNode[];
  children?: ReactNode;
  researchSlug: string;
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
  animal, model, replays, children, researchSlug, classification, collection, collectionTo, modelLabel, title, description,
  image, alt, caption, source, sourceLabel = 'Model source', compact = false,
}: AnimalHeaderProps) {
  const motion = useTurntableMotion();
  const {name, scientificName} = animal;
  return (
    <>
      <div className={styles.breadcrumb}>
        <Link to="/animals">Animal collection</Link>
        <span aria-hidden="true"> / </span>
        {collectionTo ? <Link to={collectionTo}>{collection}</Link> : collection}
      </div>
      <div className={styles.titleRow}>
        <div>
          <h1>{name}</h1>
          <p className={styles.scientificName}><i>{scientificName}</i></p>
        </div>
        <p className={styles.classification}>{classification}</p>
      </div>
      {model && animal.models.length > 1 && (
        <nav className={styles.versions} aria-label="Choose a model">
          {animal.models.map((option) => (
            <Link key={option.embodiment}
              to={'/animals/' + animal.slug + '?version=' + option.embodiment}
              aria-current={option.embodiment === model.embodiment ? 'true' : undefined}>
              {option.embodiment === 'robot' ? 'Robot' : 'Anatomical'} model
            </Link>
          ))}
        </nav>
      )}
      <AnimalTabs key={model?.embodiment} animal={name} replays={replays}>
        {animal.slug === 'triceratops' && (
          <nav aria-label="Triceratops studies" className={styles.triceratops}>
            <Link to="/animals/triceratops_horridus?version=anatomical#movements">Adult behaviors</Link>
            <Link to="/animals/triceratops_horridus?version=robot#movements">Robot behaviors</Link>
            <Link to="#robot-heading">Robot designs</Link>
          </nav>
        )}
        <figure className={compact ? styles.compactSpecimen : styles.specimen}>
          <div className={styles.plate}>
            <Turntable key={image} name={name} className={styles.specimenImage} image={image} alt={alt} motion={motion} />
            <div className={styles.plateText}>
              <p className={styles.meta}>{modelLabel}</p>
              <h2>{title}</h2>
              <p>{description}</p>
              <div className={styles.more}>
                {model && <Link to="#movements">Movement studies</Link>}
                <Link to={'/docs/fossil-record/' + researchSlug}>Fossil record and references</Link>
              </div>
            </div>
          </div>
          <figcaption className={styles.caption}>
            <span className={styles.captionControls}>
              {caption} · Rotate with the arrow buttons, left and right arrow keys, or by dragging
              <RotationButton motion={motion} />
            </span>
            <a href={source}>{sourceLabel}</a>
          </figcaption>
        </figure>
        {children}
      </AnimalTabs>
    </>
  );
}
