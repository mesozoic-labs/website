import {useEffect, type ReactNode} from 'react';
import Layout from '@theme/Layout';
import {useHistory, useLocation} from '@docusaurus/router';
import {TRICERATOPS, STEGOSAURUS} from '@site/src/data/animals';
import {LifeStudy} from '../FossilStudy';
import {SimulationPreview} from '../SimulationPreview';
import {SpeciesHeading} from './SpeciesNav';
import styles from './styles.module.css';

const profiles = {triceratops: TRICERATOPS, stegosaurus: STEGOSAURUS};
type Slug = keyof typeof profiles;

// Fragment links are only visible in the browser. Replace the current visit so Back
// returns to the referring page. Leave #simulation on the profile for quick playback.
function useStudyBookmarks(slug: Slug, simulations: boolean) {
  const history = useHistory();
  const {search, hash} = useLocation();
  useEffect(() => {
    if (simulations) return;
    const robot =
      slug === 'triceratops' && ['60-cm', '75-cm'].includes(new URLSearchParams(search).get('version') ?? '');
    const moved =
      slug === 'triceratops'
        ? /^#(?:(?:robot-)?movements(?:-(?:hold|locomote|recover|follow_direction))?|(?:robot-movements-)?run|robot-heading|movement-heading|scale-comparison|standing-trial)$/.test(
            hash,
          )
        : hash === '#walk' || hash === '#walk-description';
    if (moved || robot) {
      history.replace('/animals/' + slug + '/simulations' + search + (hash || '#robot-heading'));
    }
  }, [history, search, hash, simulations, slug]);
}

interface Props {
  slug: Slug;
  description: string;
  simulations?: boolean;
  children?: ReactNode;
}

export function SpeciesPage({slug, description, simulations = false, children}: Props) {
  const animal = profiles[slug];
  const title = animal.name + (simulations ? ' simulations' : '');
  useStudyBookmarks(slug, simulations);
  return (
    <Layout title={title} description={description}>
      <main className={styles.page}>
        <SpeciesHeading animal={animal} active={simulations ? 'simulations' : 'profile'} />
        {simulations ? (
          <SimulationPreview
            animal={slug}
            heading={slug === 'triceratops' ? 'Walking and balance' : 'A scripted walk'}
          />
        ) : (
          <LifeStudy animal={slug} />
        )}
        {children}
      </main>
    </Layout>
  );
}

export function Measurements({values}: {values: [string, string][]}) {
  return (
    <dl className={styles.readings}>
      {values.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
