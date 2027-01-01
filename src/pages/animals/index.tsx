import React from 'react';
import Link from '@docusaurus/Link';
import {useHistory, useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import Layout from '@theme/Layout';
import {AnimalGrid} from '@site/src/components/AnimalPage/AnimalGrid';
import {RotationButton, RotationHelp, useTurntableMotion} from '@site/src/components/AnimalPage/Turntable';
import {ANIMAL_COLLECTION} from '@site/src/data/animals';
import styles from './index.module.css';

const filters = [
  {habitat: 'all', label: 'All animals'},
  {habitat: 'marine', label: 'Marine'},
  {habitat: 'terrestrial', label: 'Terrestrial'},
];

function collectionSearch(habitat: string, sort: string) {
  const params = new URLSearchParams();
  if (habitat !== 'all') params.set('habitat', habitat);
  if (sort === 'za') params.set('sort', sort);
  return params.size ? '?' + params.toString() : '';
}

export default function Animals(): React.JSX.Element {
  const motion = useTurntableMotion();
  const history = useHistory();
  const {pathname, search} = useLocation();
  const isBrowser = useIsBrowser();
  const query = new URLSearchParams(isBrowser ? search : '');
  const habitat = filters.find(filter => filter.habitat === query.get('habitat'))?.habitat ?? 'all';
  const sort = query.get('sort') === 'za' ? 'za' : 'az';
  const animals = ANIMAL_COLLECTION.filter(animal => habitat === 'all' || animal.habitat === habitat);
  if (sort === 'za') animals.reverse();
  return (
    <Layout
      title="Animals"
      description="Explore Mesozoic Labs’ marine and terrestrial animals, their anatomy, robot designs and movement in simulation."
    >
      <main className={styles.page}>
        <header className={styles.intro}>
          <div>
            <h1>Animals</h1>
            <p>
              Choose an animal to explore its anatomy and behavior. “View in 3D” opens an animated reconstruction in the
              Playground.
            </p>
          </div>
          {motion.enabled !== null && (
            <p className={styles.tip}>
              <RotationHelp motion={motion} plural />
            </p>
          )}
        </header>
        <div className={styles.controls}>
          <nav className={styles.habitats} aria-label="Filter animals by habitat">
            <span>Habitat</span>
            {filters.map(filter => (
              <Link
                key={filter.habitat}
                to={'/animals' + collectionSearch(filter.habitat, sort)}
                aria-current={habitat === filter.habitat ? 'page' : undefined}
              >
                {filter.label}
              </Link>
            ))}
          </nav>
          <div className={styles.tools}>
            <RotationButton motion={motion} plural />
            <label className={styles.sort}>
              Sort<span className="sr-only"> by name</span>
              <select
                value={sort}
                onChange={event => history.push({pathname, search: collectionSearch(habitat, event.target.value)})}
              >
                <option value="az">A–Z</option>
                <option value="za">Z–A</option>
              </select>
            </label>
          </div>
        </div>
        <p className="sr-only" role="status">
          {animals.length} {habitat === 'all' ? '' : habitat + ' '}animals, sorted by name{' '}
          {sort === 'az' ? 'A to Z' : 'Z to A'}.
        </p>
        <AnimalGrid animals={animals} motion={motion} />
      </main>
    </Layout>
  );
}
