import {useEffect} from 'react';
import {useHistory, useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {INTERPRETATIONS} from './interpretation';
import Link from '@docusaurus/Link';
import {fossilPath, simulationPath, type Animal} from '@site/src/data/animals';
import {Breadcrumbs} from '../SearchMetadata';
import {useCollectionSearch} from './useCollectionSearch';
import page from './styles.module.css';
import styles from '../FossilIndex/styles.module.css';

type Section = 'profile' | 'fossils' | 'simulations';

// Old fragments are visible only in the browser. Keep the search string
// and replace this entry so Back returns to the referring page.
function useStudyBookmarks(slug: string, active: Section) {
  const history = useHistory();
  const {search, hash} = useLocation();
  useEffect(() => {
    if (active !== 'profile') return;
    if (slug === 'brachiosaurus_altithorax' && hash === '#fossil-evidence') {
      history.replace(fossilPath({slug}) + search + hash);
      return;
    }
    if (slug === 'quetzalcoatlus_northropi' && hash === '#flight') {
      history.replace(simulationPath({slug}) + search + '#glide');
      return;
    }
    const robot =
      slug === 'triceratops' && ['60-cm', '75-cm'].includes(new URLSearchParams(search).get('version') ?? '');
    const moved =
      /^#(?:movements(?:-[a-z_]+)?|run|replay|(?:robot|anatomical)-[a-z_]+(?:-preview|-reference)?)$/.test(hash) ||
      (slug === 'triceratops' &&
        /^#(?:robot-movements(?:-[a-z_]+)?|robot-heading|movement-heading|scale-comparison|standing-trial)$/.test(
          hash,
        )) ||
      (slug === 'stegosaurus' && (hash === '#walk' || hash === '#walk-description'));
    if (moved || robot) history.replace(simulationPath({slug}) + search + (hash || '#robot-heading'));
  }, [history, search, hash, active, slug]);
}

const classifications: Record<string, string> = {
  triceratops: 'Late Cretaceous · Ceratopsian',
  stegosaurus: 'Late Jurassic · Stegosaur',
  keuppia_levante: 'Late Cretaceous · Marine octopus',
  nanaimoteuthis_haggarti: 'Late Cretaceous · Marine finned octopus',
  quetzalcoatlus_northropi: 'Late Cretaceous · Azhdarchid pterosaur',
};

export function useModelQuery(animal: Animal) {
  const {search} = useLocation();
  const version = useIsBrowser() && new URLSearchParams(search).get('version');
  return animal.models.length > 1 && animal.models.some(m => m.embodiment === version) ? '?version=' + version : '';
}

function SpeciesNav({animal, active}: {animal: Animal; active: Section}) {
  const query = useModelQuery(animal);
  return (
    <nav aria-label={animal.name + ' pages'} className={styles.nav}>
      <Link to={'/animals/' + animal.slug + query} aria-current={active === 'profile' ? 'page' : undefined}>
        Animal profile
      </Link>
      <Link to={fossilPath(animal) + query} aria-current={active === 'fossils' ? 'page' : undefined}>
        Fossil record
      </Link>
      <Link to={simulationPath(animal) + query} aria-current={active === 'simulations' ? 'page' : undefined}>
        Simulations
      </Link>
    </nav>
  );
}

// Keep the animal's identity and all three links in the same place as readers
// move between the reconstruction, its evidence, and the lab's results.
export function SpeciesHeading({animal, active}: {animal: Animal; active: Section}) {
  useStudyBookmarks(animal.slug, active);
  const search = useCollectionSearch();
  const title =
    active === 'simulations'
      ? animal.name + ' simulations'
      : active === 'fossils'
        ? animal.scientificName + ' fossil record'
        : animal.name;
  // Filters and selected model versions are temporary. Keep the public trail stable.
  const profile = '/animals/' + animal.slug;
  const trail: [string, string][] = [['Animal collection', '/animals']];
  if (active === 'fossils') {
    trail.push(['All fossil records', '/animals/fossil-record'], [title, fossilPath(animal)]);
  } else {
    trail.push([animal.scientificName, profile]);
    if (active === 'simulations') trail.push(['Simulations', simulationPath(animal)]);
  }
  return (
    <>
      <Breadcrumbs items={trail} />
      <div className={page.breadcrumb}>
        <Link to={'/animals' + search}>{search ? 'Back to results' : 'Animal collection'}</Link>
        {!search && active !== 'fossils' && (animal.habitat === 'marine' || animal.habitat === 'aerial') && (
          <>
            {' '}
            /{' '}
            <Link to={'/animals?habitat=' + animal.habitat}>
              {animal.habitat === 'marine' ? 'Marine animals' : 'Aerial animals'}
            </Link>
          </>
        )}
        {active === 'fossils' && (
          <>
            {' '}
            / <Link to="/animals/fossil-record">All fossil records</Link>
          </>
        )}
      </div>
      <div className={page.titleRow}>
        <div>
          <h1 aria-label={title} className={animal.name.length >= 13 ? page.longName : undefined}>
            {animal.name}
          </h1>
          <p className={page.scientificName}>
            <i>{animal.scientificName}</i>
          </p>
        </div>
        <p className={page.classification}>
          {classifications[animal.slug] ?? INTERPRETATIONS[animal.slug]?.classification}
        </p>
      </div>
      <SpeciesNav animal={animal} active={active} />
    </>
  );
}
