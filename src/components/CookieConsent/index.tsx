import React, {createContext, useContext, useEffect, useState} from 'react';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import styles from './styles.module.css';
import {acceptAnalytics, declineAnalytics, isAnalyticsEnabled, readStoredConsent} from './consent';

const DismissBanner = createContext<(() => void) | null>(null);

// Keep dismissal across route changes even when browser storage is blocked.
// The banner is in the HTML of every page. Until React loads, the head script
// decides whether it shows (see headScript.ts and styles.module.css).
export function CookieConsentProvider({children}: {children: React.ReactNode}) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    setVisible(isAnalyticsEnabled() && readStoredConsent() === null);
  }, []);

  return (
    <DismissBanner.Provider value={visible ? () => setVisible(false) : null}>
      {children}
    </DismissBanner.Provider>
  );
}

export default function CookieConsent() {
  const dismiss = useContext(DismissBanner);
  // The buttons do nothing until React has loaded.
  const ready = useIsBrowser();
  if (!dismiss) return null;

  function choose(accept: boolean) {
    if (accept) acceptAnalytics();
    else declineAnalytics();
    dismiss?.();
    document.querySelector<HTMLAnchorElement>('.skip-link')?.focus({preventScroll: true});
  }

  return (
    <section className={styles.cookieBanner} aria-labelledby="cookie-preferences">
      <div className={styles.bannerContent}>
        <p>
          <strong id="cookie-preferences">Cookie preferences</strong>{' '}
          May we use analytics cookies to learn how people use the site?{' '}
          <Link to="/docs/privacy">Privacy policy</Link>
        </p>
        <div className={styles.buttonContainer}>
          <button type="button" disabled={!ready} onClick={() => choose(false)} aria-label="Decline cookies">Decline</button>
          <button type="button" disabled={!ready} onClick={() => choose(true)} aria-label="Accept cookies">Accept</button>
        </div>
      </div>
    </section>
  );
}
