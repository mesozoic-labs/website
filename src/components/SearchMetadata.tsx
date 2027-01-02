import Head from '@docusaurus/Head';
import {GITHUB} from '@site/src/data/links';
import navigation from '@site/src/data/navigation.json';

const {website} = navigation;

function StructuredData({data}: {data: object}) {
  // Keep catalog strings from closing the script in the server-rendered HTML.
  const json = JSON.stringify({'@context': 'https://schema.org', ...data}).replaceAll('<', '\\u003c');
  return (
    <Head>
      <script type="application/ld+json">{json}</script>
    </Head>
  );
}

export function SiteIdentity() {
  const url = website + '/';
  return (
    <StructuredData
      data={{
        '@type': 'WebSite',
        name: 'Mesozoic Labs',
        url,
        publisher: {
          '@type': 'Organization',
          name: 'Mesozoic Labs',
          url,
          logo: website + '/apple-touch-icon.png',
          sameAs: [GITHUB],
        },
      }}
    />
  );
}

export function Breadcrumbs({items}: {items: [name: string, path: string][]}) {
  return (
    <StructuredData
      data={{
        '@type': 'BreadcrumbList',
        itemListElement: items.map(([name, path], index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name,
          item: website + path,
        })),
      }}
    />
  );
}
