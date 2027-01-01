// Shared with Playground via npm run sync:design. Both sites use one GA4 stream.
import {CONSENT_STORAGE_KEY} from './consent';

export const PRODUCTION_MEASUREMENT_ID = 'G-GGSQ47QSJN';

export function measurementIdFor(env: Record<string, string | undefined>): string | null {
  if (env.WORKERS_CI === '1' && env.WORKERS_CI_BRANCH !== 'main') return null;
  return env.GA_MEASUREMENT_ID || (env.WORKERS_CI === '1' ? PRODUCTION_MEASUREMENT_ID : null);
}

/**
 * Runs before first paint on both sites. Only the production hosts share
 * cookies. Local tests with a placeholder ID keep their origin-local storage.
 * Basic consent mode: no Google request or configuration before acceptance.
 */
export function consentHeadScript(measurementId: string): string {
  const id = JSON.stringify(measurementId).replace(/</g, '\\u003c');
  return `(function () {
    var id = ${id}, key = ${JSON.stringify(CONSENT_STORAGE_KEY)};
    var shared = location.protocol === 'https:' &&
      ['mesozoiclabs.com', 'www.mesozoiclabs.com', 'play.mesozoiclabs.com'].includes(location.hostname);
    if (!shared && id === ${JSON.stringify(PRODUCTION_MEASUREMENT_ID)}) return;

    var temporary;
    function read() {
      if (temporary !== undefined) return temporary;
      try {
        var value;
        if (shared) {
          var entries = document.cookie.split(';').map(function (s) { return s.trim(); })
            .filter(function (s) { return s.startsWith(key + '='); });
          if (entries.length !== 1) return null;
          value = entries[0].slice(key.length + 1);
        } else value = localStorage.getItem(key);
        return value === 'granted' || value === 'denied' ? value : null;
      } catch (e) { return null; }
    }
    function save(value) {
      temporary = undefined;
      try {
        if (shared) {
          document.cookie = key + '=' + (value || '') + '; Domain=mesozoiclabs.com; Path=/; Secure; SameSite=Lax; Max-Age=' +
            (value === null ? 0 : 15552000);
        } else if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch (e) {}
      if (read() !== value) temporary = value;
    }
    if (shared) {
      // Respect a legacy refusal. Website-only acceptance did not cover Playground.
      try {
        if (localStorage.getItem(key) === 'denied' && !read()) save('denied');
        localStorage.removeItem(key);
      } catch (e) {}
    }

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    gtag('consent', 'default', {ad_storage:'denied', ad_user_data:'denied',
      ad_personalization:'denied', analytics_storage:'denied'});
    var mz = window.mzAnalytics = {
      id: id, loaded: false, granted: false, read: read, save: save,
      grant: function () {
        if (mz.granted || read() !== 'granted') return;
        mz.granted = true;
        gtag('consent', 'update', {analytics_storage:'granted'});
        if (mz.loaded) return;
        mz.loaded = true;
        gtag('js', new Date());
        var options = {anonymize_ip:true};
        if (shared) options.cookie_domain = 'mesozoiclabs.com';
        gtag('config', id, options);
        var script = document.createElement('script');
        script.async = true;
        script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
        document.head.appendChild(script);
      }
    };
    Object.defineProperty(window, 'ga-disable-' + id, {get:function () {
      return !mz.granted || read() !== 'granted';
    }});
    var choice = read();
    if (choice === 'granted') mz.grant();
    else if (!choice) document.documentElement.setAttribute('data-ask-cookies', '');
  })();`;
}
