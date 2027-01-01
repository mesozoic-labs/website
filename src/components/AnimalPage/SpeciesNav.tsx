import Link from '@docusaurus/Link';
import {fossilPath, simulationPath, type Animal} from '@site/src/data/animals';
import page from './styles.module.css';
import styles from '../FossilIndex/styles.module.css';

type Section = 'profile' | 'fossils' | 'simulations';

export function SpeciesNav({animal, active}: {animal: Animal; active: Section}) {
  const simulations = simulationPath(animal);
  return (
    <nav aria-label={animal.name + ' pages'} className={styles.nav}>
      <Link to={'/animals/' + animal.slug} aria-current={active === 'profile' ? 'page' : undefined}>
        Animal profile
      </Link>
      <Link to={fossilPath(animal)} aria-current={active === 'fossils' ? 'page' : undefined}>
        Fossil record
      </Link>
      {simulations && (
        <Link to={simulations} aria-current={active === 'simulations' ? 'page' : undefined}>
          Simulations
        </Link>
      )}
    </nav>
  );
}

// Keep the animal's identity and all three links in the same place as readers
// move between the reconstruction, its evidence, and the lab's results.
export function SpeciesHeading({animal, active}: {animal: Animal; active: Section}) {
  const title =
    active === 'simulations'
      ? animal.name + ' simulations'
      : active === 'fossils'
        ? animal.scientificName + ' fossil record'
        : animal.name;
  return (
    <>
      <div className={page.breadcrumb}>
        <Link to="/animals">Animal collection</Link>
        {active === 'fossils' && (
          <>
            {' '}
            / <Link to="/animals/fossil-record">All fossil records</Link>
          </>
        )}
      </div>
      <div className={page.titleRow}>
        <div>
          <h1 aria-label={title}>{animal.name}</h1>
          <p className={page.scientificName}>
            <i>{animal.scientificName}</i>
          </p>
        </div>
        <p className={page.classification}>
          {animal.slug === 'triceratops' ? 'Late Cretaceous · Ceratopsian' : 'Late Jurassic · Stegosaur'}
        </p>
      </div>
      <SpeciesNav animal={animal} active={active} />
    </>
  );
}
