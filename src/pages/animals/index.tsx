import React from 'react';
import Link from '@docusaurus/Link';
import {useHistory, useLocation} from '@docusaurus/router';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {CollectionNav} from '@site/src/components/FossilIndex/CollectionNav';
import Layout from '@theme/Layout';
import {AnimalGrid} from '@site/src/components/AnimalPage/AnimalGrid';
import {RotationButton, RotationHelp, useTurntableMotion} from '@site/src/components/AnimalPage/Turntable';
import {ANIMAL_COLLECTION} from '@site/src/data/animals';
import {playgroundFor} from '@site/src/data/links';
import styles from './index.module.css';

const filters = [
  {habitat: 'all', label: 'All animals'},
  {habitat: 'aerial', label: 'Aerial'},
  {habitat: 'marine', label: 'Marine'},
  {habitat: 'terrestrial', label: 'Terrestrial'},
];

function collectionSearch(habitat: string, sort: string, scenes: boolean) {
  const params = new URLSearchParams();
  if (habitat !== 'all') params.set('habitat', habitat);
  if (sort === 'za') params.set('sort', sort);
  if (scenes) params.set('scenes', '1');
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
  const scenes = query.get('scenes') === '1';
  const from =
    scenes && ANIMAL_COLLECTION.find(animal => animal.slug === query.get('from') && !playgroundFor(animal.slug));
  const group = ANIMAL_COLLECTION.filter(animal => habitat === 'all' || animal.habitat === habitat);
  const playable = group.filter(animal => playgroundFor(animal.slug));
  const animals = scenes ? playable : group;
  if (sort === 'za') animals.reverse();
  return (
    <Layout
      title="Mesozoic animals, 3D models and simulations"
      description="Explore how Mesozoic animals glide, swim and walk through anatomical models, robot designs and movement tests."
    >
      <main className={styles.page}>
        <header className={styles.intro}>
          <div>
            <h1>Animals</h1>
            <p>
              {from
                ? `${from.name} has no Playground scene. Choose another animal to view in 3D.`
                : 'Choose a profile or open a 3D scene.'}
            </p>
          </div>
          {motion.enabled !== null && (
            <p className={styles.tip}>
              <RotationHelp motion={motion} plural />
            </p>
          )}
        </header>
        <CollectionNav active="animals" filters={collectionSearch(habitat, sort, scenes)} />
        <div className={styles.controls}>
          <nav className={styles.habitats} aria-label="Filter animals by habitat">
            <span>Habitat</span>
            {filters.map(filter => (
              <Link
                key={filter.habitat}
                to={'/animals' + collectionSearch(filter.habitat, sort, scenes)}
                aria-current={habitat === filter.habitat ? 'page' : undefined}
              >
                {filter.label}
              </Link>
            ))}
          </nav>
          <label className={styles.scenes}>
            <input
              type="checkbox"
              checked={scenes}
              onChange={event =>
                history.push({pathname, search: collectionSearch(habitat, sort, event.target.checked)})
              }
            />
            3D scenes ({playable.length})
          </label>
          <div className={styles.tools}>
            <RotationButton motion={motion} plural />
            <label className={styles.sort}>
              Sort<span className="sr-only"> by name</span>
              <select
                value={sort}
                onChange={event =>
                  history.push({pathname, search: collectionSearch(habitat, event.target.value, scenes)})
                }
              >
                <option value="az">A–Z</option>
                <option value="za">Z–A</option>
              </select>
            </label>
          </div>
        </div>
        <p className="sr-only" role="status">
          {animals.length} {scenes ? 'playable ' : ''}
          {habitat === 'all' ? '' : habitat + ' '}
          {animals.length === 1 ? 'animal' : 'animals'}, sorted by name {sort === 'az' ? 'A to Z' : 'Z to A'}.
        </p>
        <AnimalGrid animals={animals} motion={motion} />
      </main>
    </Layout>
  );
}
