import type {ReactNode} from 'react';
import Layout from '@theme/Layout';
import {TRICERATOPS, STEGOSAURUS} from '@site/src/data/animals';
import {LifeStudy} from '../FossilStudy';
import {profileTitle} from './metadata';
import {SpeciesHeading} from './SpeciesNav';
import styles from './styles.module.css';

const profiles = {triceratops: TRICERATOPS, stegosaurus: STEGOSAURUS};
type Slug = keyof typeof profiles;

interface Props {
  slug: Slug;
  description: string;
  simulations?: boolean;
  children?: ReactNode;
}

export function SpeciesPage({slug, description, simulations = false, children}: Props) {
  const animal = profiles[slug];
  const title = simulations ? animal.name + ' simulations' : profileTitle(animal);
  return (
    <Layout title={title} description={description}>
      <main className={styles.page}>
        <SpeciesHeading animal={animal} active={simulations ? 'simulations' : 'profile'} />
        {!simulations && <LifeStudy animal={slug} />}
        {children}
      </main>
    </Layout>
  );
}
