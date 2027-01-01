import Head from '@docusaurus/Head';
import font from '@fontsource-variable/mona-sans/files/mona-sans-latin-standard-normal.woff2';
import {CookieConsentProvider} from '@site/src/components/CookieConsent';

export default function Root({children}: {children: React.ReactNode}) {
  return (
    <CookieConsentProvider>
      {/* The font comes with the page, before the styles ask for it. Otherwise the words would jump when it arrives. */}
      <Head>
        <link rel="preload" href={font} as="font" type="font/woff2" crossOrigin="anonymous" />
      </Head>
      {children}
    </CookieConsentProvider>
  );
}
