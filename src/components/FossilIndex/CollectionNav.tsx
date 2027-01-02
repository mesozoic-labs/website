import Link from '@docusaurus/Link';
import {useCollectionSearch} from '../AnimalPage/useCollectionSearch';
import styles from './styles.module.css';

export function CollectionNav({active, filters}: {active: 'animals' | 'fossils'; filters?: string}) {
  const search = useCollectionSearch(filters);
  return (
    <nav aria-label="Browse animals" className={styles.nav}>
      <Link to={'/animals' + search} aria-current={active === 'animals' ? 'page' : undefined}>
        Animal collection
      </Link>
      <Link to="/animals/fossil-record" aria-current={active === 'fossils' ? 'page' : undefined}>
        Fossil record
      </Link>
    </nav>
  );
}
