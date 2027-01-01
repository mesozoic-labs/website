import Link from '@docusaurus/Link';
import styles from './styles.module.css';

export function CollectionNav({active}: {active: 'animals' | 'fossils'}) {
  return (
    <nav aria-label="Browse animals" className={styles.nav}>
      <Link to="/animals" aria-current={active === 'animals' ? 'page' : undefined}>
        Animal collection
      </Link>
      <Link to="/animals/fossil-record" aria-current={active === 'fossils' ? 'page' : undefined}>
        Fossil record
      </Link>
    </nav>
  );
}
