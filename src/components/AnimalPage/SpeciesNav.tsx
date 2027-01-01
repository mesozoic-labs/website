import Link from '@docusaurus/Link';
import {fossilPath, type Animal} from '@site/src/data/animals';
import styles from '../FossilIndex/styles.module.css';

export function SpeciesNav({animal, record = false}: {animal: Animal; record?: boolean}) {
  return (
    <nav aria-label={animal.name + ' pages'} className={styles.nav}>
      <Link to={'/animals/' + animal.slug} aria-current={!record ? 'page' : undefined}>
        Animal profile
      </Link>
      <Link to={fossilPath(animal)} aria-current={record ? 'page' : undefined}>
        Fossil record
      </Link>
      {!record && (
        <a href="#simulation" className={styles.videos}>
          Videos <span aria-hidden="true">↓</span>
        </a>
      )}
    </nav>
  );
}
