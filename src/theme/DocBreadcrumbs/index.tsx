import Link from '@docusaurus/Link';
import {useDoc, useSidebarBreadcrumbs} from '@docusaurus/plugin-content-docs/client';
import {ThemeClassNames} from '@docusaurus/theme-common';
import HomeBreadcrumbItem from '@theme/DocBreadcrumbs/Items/Home';
import StructuredData from '@theme/DocBreadcrumbs/StructuredData';

const home = {type: 'link', label: 'Home', href: '/'} as const;
const docs = {type: 'link', label: 'Docs', href: '/docs'} as const;

export default function DocBreadcrumbs() {
  const {metadata} = useDoc();
  const sidebar = useSidebarBreadcrumbs();
  const href = metadata.permalink.replace(/\/$/, '');
  const isIndex = href === docs.href;
  // Preserve the sidebar context visually. Only public pages have a URL in the structured trail.
  const groups = (sidebar?.slice(0, -1) ?? []).map(item =>
    item.type === 'category' && item.linkUnlisted ? {...item, href: undefined} : item,
  );
  const parents = isIndex ? [] : [docs, ...groups];
  // Short sidebar labels like “Anatomical” need the species name outside the sidebar.
  const current = isIndex ? docs : {type: 'link' as const, label: metadata.title, href};

  return (
    <>
      <StructuredData breadcrumbs={[home, ...parents, current]} />
      <nav className={ThemeClassNames.docs.docBreadcrumbs + ' margin-bottom--sm'} aria-label="Breadcrumbs">
        <ul className="breadcrumbs breadcrumbs--sm">
          <HomeBreadcrumbItem />
          {parents.map(item => (
            <li className="breadcrumbs__item" key={item.label}>
              {item.href ? (
                <Link className="breadcrumbs__link" to={item.href}>
                  {item.label}
                </Link>
              ) : (
                <span className="breadcrumbs__link">{item.label}</span>
              )}
            </li>
          ))}
          <li className="breadcrumbs__item breadcrumbs__item--active" aria-current="page">
            <span className="breadcrumbs__link">
              {isIndex ? docs.label : (sidebar?.at(-1)?.label ?? metadata.title)}
            </span>
          </li>
        </ul>
      </nav>
    </>
  );
}
