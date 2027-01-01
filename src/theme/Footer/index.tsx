import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import {isMultiColumnFooterLinks, useThemeConfig} from '@docusaurus/theme-common';
import LinkItem from '@theme/Footer/LinkItem';
import {PLAYGROUND, playgroundFrom, ROBOT_LICENSES} from '@site/src/data/links';
import Wordmark from '@site/static/img/mesozoic-labs.svg';
import styles from './styles.module.css';

export default function Footer() {
  const {footer} = useThemeConfig();
  const {pathname} = useLocation();
  if (!footer || !footer.links.length || !isMultiColumnFooterLinks(footer.links)) return null;

  return (
    <footer className={`theme-layout-footer footer ${styles.footer}`}>
      <nav aria-label="Footer" className={styles.groups}>
        <Link to="/" className={styles.brand} aria-label="Mesozoic Labs home">
          <Wordmark aria-hidden="true" width={192} height={60} />
        </Link>
        {footer.links.map(({title, items}) => (
          <div key={title}>
            <h2>{title}</h2>
            <ul className="clean-list">
              {items.map(item => (
                <li key={item.label}>
                  <LinkItem item={item.to === PLAYGROUND ? {...item, to: playgroundFrom(pathname)} : item} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className={styles.bottom}>
        <nav aria-label="Policies and attribution">
          <LinkItem item={{label: 'Privacy and cookies', to: '/docs/privacy#cookie-settings'}} />
          <LinkItem item={{label: 'Robot licenses', href: ROBOT_LICENSES}} />
          <LinkItem item={{label: 'Finding Theta', href: 'https://findingtheta.com'}} />
        </nav>
        <p>
          {footer.copyright} <span>Built with Docusaurus.</span>
        </p>
      </div>
    </footer>
  );
}
