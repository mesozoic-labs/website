import {useLocation} from '@docusaurus/router';
import {PageMetadata} from '@docusaurus/theme-common';
import Head from '@docusaurus/Head';
import font from '@fontsource-variable/mona-sans/files/mona-sans-latin-standard-normal.woff2';
import {CookieConsentProvider} from '@site/src/components/CookieConsent';
import fossilCards from '@site/src/data/fossil-cards.json';

export default function Root({children}: {children: React.ReactNode}) {
  const {pathname} = useLocation();
  const route = pathname.replace(/\/$/, '');
  const study = fossilCards[route as keyof typeof fossilCards];
  const card = /^\/(animals|docs|blog)(\/|$)/.test(pathname);
  return (
    <CookieConsentProvider>
      {/* The font comes with the page, before the styles ask for it. Otherwise the words would jump when it arrives. */}
      <Head>
        <link rel="preload" href={font} as="font" type="font/woff2" crossOrigin="anonymous" />
      </Head>
      {/* Individual pages can override this generated social card with their own artwork. */}
      {card && (
        <PageMetadata image={`/img/cards${route}.jpg`}>
          {study && <meta property="og:image:alt" content={study.alt} />}
          {study && <meta name="twitter:image:alt" content={study.alt} />}
          <meta name="twitter:card" content="summary_large_image" />
        </PageMetadata>
      )}
      {children}
    </CookieConsentProvider>
  );
}
