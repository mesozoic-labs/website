import React, {createContext, useContext, useEffect, useState} from 'react';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import CookieIcon from '@site/static/img/cookie.svg';
import navigation from '@site/src/data/navigation.json';
import styles from './styles.module.css';
import {acceptAnalytics, declineAnalytics, followStoredConsent, isAnalyticsEnabled} from './consent';

const Banner = createContext<{visible: boolean; show: (visible: boolean) => void} | null>(null);

// Keep dismissal across route changes even when browser storage is blocked.
// The banner is in the HTML of every page. Until React loads, the head script
// decides whether it shows (see headScript.ts and styles.module.css).
export function CookieConsentProvider({children}: {children: React.ReactNode}) {
  const [visible, setVisible] = useState(true);
  function show(next: boolean) {
    document.documentElement.toggleAttribute('data-ask-cookies', next);
    setVisible(next);
  }
  useEffect(() => {
    if (!isAnalyticsEnabled()) return show(false);
    return followStoredConsent(choice => show(choice === null));
  }, []);

  return <Banner.Provider value={{visible, show}}>{children}</Banner.Provider>;
}

export function CookiePreferences({mobile, onClick}: {mobile?: boolean; onClick?: () => void}) {
  const banner = useContext(Banner);
  if (!useIsBrowser() || !isAnalyticsEnabled() || !banner) return null;

  const review = () => {
    onClick?.(); // Docusaurus closes the mobile drawer.
    banner.show(true);
    // Wait for the dialog to release focus and the banner to mount.
    requestAnimationFrame(() => {
      const section = document.getElementById('cookie-banner');
      section?.scrollIntoView();
      section?.querySelector('button')?.focus();
    });
  };

  if (mobile)
    return (
      <li className="ml-cookie-section">
        <button type="button" className="ml-cookie-row" onClick={review}>
          {navigation.preferences}
        </button>
      </li>
    );

  return (
    <button
      type="button"
      className="ml-cookie-icon"
      title={navigation.preferences}
      aria-label={navigation.preferences}
      onClick={review}
    >
      <CookieIcon />
    </button>
  );
}

export default function CookieConsent() {
  const banner = useContext(Banner);
  // The buttons do nothing until React has loaded. Without autoComplete, Firefox enables them early after a reload.
  const button = {type: 'button', autoComplete: 'off', disabled: !useIsBrowser()} as const;
  if (!banner?.visible) return null;

  function choose(accept: boolean) {
    if (accept) acceptAnalytics();
    else declineAnalytics();
    banner?.show(false);
    document.querySelector<HTMLAnchorElement>('.skip-link')?.focus({preventScroll: true});
  }

  return (
    <section id="cookie-banner" className={styles.cookieBanner} aria-labelledby="cookie-preferences">
      <div className={styles.bannerContent}>
        <p>
          <strong id="cookie-preferences">{navigation.preferences}</strong> May we use analytics cookies on the website
          and Playground? <Link to="/docs/privacy">Privacy policy</Link>
        </p>
        <div className={styles.buttonContainer}>
          <button {...button} onClick={() => choose(false)} aria-label="Decline cookies">
            Decline
          </button>
          <button {...button} onClick={() => choose(true)} aria-label="Accept cookies">
            Accept
          </button>
        </div>
      </div>
    </section>
  );
}
