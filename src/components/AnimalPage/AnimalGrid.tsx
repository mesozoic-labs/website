import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {ANIMAL_COLLECTION, type Animal} from '@site/src/data/animals';
import {PlaygroundLink} from './PlaygroundLink';
import {Turntable, type useTurntableMotion} from './Turntable';
import styles from './grid.module.css';

type Motion = ReturnType<typeof useTurntableMotion>;

function AnimalCard({animal, motion}: {animal: Animal; motion?: Motion}) {
  const Heading = motion ? 'h2' : 'h3';
  const to = '/animals/' + animal.slug;
  const image = useBaseUrl(animal.image);
  const label = (
    <div className={styles.label}>
      <div>
        <Heading>{animal.name}</Heading>
        <i>{animal.scientificName}</i>
      </div>
      <span aria-hidden="true">→</span>
    </div>
  );
  return (
    <article>
      {motion ? (
        <Turntable
          name={animal.name}
          image={animal.image}
          alt=""
          className={styles.specimen}
          motion={motion}
          catalogLink={{to, className: styles.entry}}
        >
          {label}
        </Turntable>
      ) : (
        <Link to={to} className={styles.entry}>
          <img src={image} alt="" className={styles.specimen} loading="lazy" />
          {label}
        </Link>
      )}
      {motion && (
        <>
          <PlaygroundLink animal={animal} />
          <p>{animal.summary}</p>
        </>
      )}
    </article>
  );
}

export function AnimalGrid({animals, motion}: {animals: Animal[]; motion?: Motion}) {
  return (
    <ul className={styles.catalog} role="list">
      {animals.map(animal => (
        <li key={animal.slug}>
          <AnimalCard animal={animal} motion={motion} />
        </li>
      ))}
    </ul>
  );
}

// A robot, a biped and a swimmer. Use stills here so the home page never
// starts downloading the collection's rotation videos.
const featured = ['triceratops', 'tyrannosaurus_rex', 'nanaimoteuthis_haggarti']
  .map(slug => ANIMAL_COLLECTION.find(animal => animal.slug === slug))
  .filter((animal): animal is Animal => !!animal);

export function FeaturedAnimals() {
  useBrokenLinks().collectAnchor('explore');
  return (
    <section className={styles.featured} aria-labelledby="explore">
      <div className={styles.heading}>
        <h2 id="explore">Explore the animals</h2>
        <Link to="/animals">
          All {ANIMAL_COLLECTION.length} animals <span aria-hidden="true">→</span>
        </Link>
      </div>
      <AnimalGrid animals={featured} />
    </section>
  );
}
