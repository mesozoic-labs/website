import {useLocation} from '@docusaurus/router';
import {PageMetadata} from '@docusaurus/theme-common';
import Head from '@docusaurus/Head';
import font from '@fontsource-variable/mona-sans/files/mona-sans-latin-standard-normal.woff2';
import {CookieConsentProvider} from '@site/src/components/CookieConsent';
import fossilCards from '@site/src/data/fossil-cards.json';

const directoryDescriptions: Record<string, string> = {
  '/blog/tags':
    'Browse Mesozoic Labs posts by topic, including dinosaurs, robotics, reinforcement learning and simulation.',
  '/blog/authors':
    'Meet the open-source contributors behind the Mesozoic Labs blog and find their posts on simulation and robotics.',
};

export default function Root({children}: {children: React.ReactNode}) {
  const {pathname} = useLocation();
  const route = pathname.replace(/\/$/, '');
  const study = fossilCards[route as keyof typeof fossilCards];
  const card = /^\/(animals|docs|blog)(\/|$)/.test(pathname);
  return (
    <CookieConsentProvider>
      {/* The font comes with the page, before the styles ask for it. Otherwise the words would jump when it arrives. */}
      <Head>
        <meta property="og:site_name" content="Mesozoic Labs" />
        <meta property="og:type" content="website" />
        <link rel="preload" href={font} as="font" type="font/woff2" crossOrigin="anonymous" />
      </Head>
      {/* Individual pages can override this generated social card with their own artwork. */}
      {directoryDescriptions[route] && <PageMetadata description={directoryDescriptions[route]} />}
      {card && (
        <PageMetadata image={`/img/cards${route}.jpg`}>
          <meta property="og:image:width" content="1200" />
          <meta property="og:image:height" content="630" />
          {study && <meta property="og:image:alt" content={study.alt} />}
          {study && <meta name="twitter:image:alt" content={study.alt} />}
          <meta name="twitter:card" content="summary_large_image" />
        </PageMetadata>
      )}
      {children}
    </CookieConsentProvider>
  );
}
