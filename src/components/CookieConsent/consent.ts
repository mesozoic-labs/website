// Shared with Playground via npm run sync:design. The inline script owns
// storage so that first paint and subsequent UI decisions use the same value.
export const CONSENT_STORAGE_KEY = 'mesozoic_cookie_consent';

export type ConsentChoice = 'granted' | 'denied';

export interface AnalyticsRuntime {
  id: string;
  loaded: boolean;
  granted: boolean;
  grant: () => void;
  read: () => ConsentChoice | null;
  save: (choice: ConsentChoice | null) => void;
}

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    mzAnalytics?: AnalyticsRuntime;
  }
}

export function readStoredConsent(): ConsentChoice | null {
  return typeof window === 'undefined' ? null : window.mzAnalytics?.read() ?? null;
}

export function isAnalyticsEnabled(): boolean {
  return typeof window !== 'undefined' && window.mzAnalytics !== undefined;
}

export function isAnalyticsActive(): boolean {
  const runtime = typeof window === 'undefined' ? undefined : window.mzAnalytics;
  return !!runtime?.loaded && runtime.granted && runtime.read() === 'granted';
}

export function acceptAnalytics(): void {
  window.mzAnalytics?.save('granted');
  window.mzAnalytics?.grant();
  window.dispatchEvent(new Event('mesozoic-consent'));
}

export function declineAnalytics(): void {
  window.mzAnalytics?.save('denied');
  revokeAnalytics();
  window.dispatchEvent(new Event('mesozoic-consent'));
}

export function resetConsent(): void {
  window.mzAnalytics?.save(null);
  revokeAnalytics();
  window.dispatchEvent(new Event('mesozoic-consent'));
}

/**
 * Storage events don't cross origins. Watch the preference cookie where
 * supported and recheck on return, including Safari's back/forward cache.
 * The ga-disable getter consults the cookie even before an event arrives.
 */
export function followStoredConsent(onChange?: (choice: ConsentChoice | null) => void): () => void {
  const runtime = window.mzAnalytics;
  if (!runtime) return () => {};
  let previous: ConsentChoice | null | undefined;
  const follow = () => {
    const choice = runtime.read();
    if (choice === previous) return;
    previous = choice;
    if (runtime.granted && choice !== 'granted') revokeAnalytics();
    if (!runtime.granted && choice === 'granted') runtime.grant();
    onChange?.(choice);
  };
  const changed = (event: CookieChangeEvent) => {
    if ([...event.changed, ...event.deleted].some(cookie => cookie.name === CONSENT_STORAGE_KEY)) follow();
  };
  follow();
  window.addEventListener('mesozoic-consent', follow);
  window.addEventListener('storage', follow);
  window.addEventListener('focus', follow);
  window.addEventListener('pageshow', follow);
  document.addEventListener('visibilitychange', follow);
  let cookies: CookieStore | undefined;
  try {
    cookies = window.cookieStore;
    cookies?.addEventListener('change', changed);
  } catch {
    // Cookie Store can be inaccessible in a sandboxed page.
  }
  return () => {
    window.removeEventListener('mesozoic-consent', follow);
    window.removeEventListener('storage', follow);
    window.removeEventListener('focus', follow);
    window.removeEventListener('pageshow', follow);
    document.removeEventListener('visibilitychange', follow);
    cookies?.removeEventListener('change', changed);
  };
}

function revokeAnalytics(): void {
  const runtime = window.mzAnalytics;
  if (runtime) {
    runtime.granted = false;
    window.gtag?.('consent', 'update', {analytics_storage: 'denied'});
  }
  try {
    deleteAnalyticsCookies(runtime?.id);
  } catch {
    // Blocked site data can also make document.cookie throw.
  }
}

/**
 * Expires _ga, _ga_<container> (one per measurement ID) and any legacy _gid,
 * on the current host and on each parent domain: gtag.js sets its cookies
 * on the highest domain it can (e.g. .mesozoiclabs.com for
 * www.mesozoiclabs.com).
 */
function deleteAnalyticsCookies(measurementId: string | undefined): void {
  const names = new Set(['_ga', '_gid']);
  if (measurementId !== undefined) {
    names.add(`_ga_${measurementId.replace(/^G-/, '')}`);
  }
  for (const pair of document.cookie.split(';')) {
    const name = pair.split('=')[0].trim();
    if (name.startsWith('_ga_')) {
      names.add(name);
    }
  }
  const domains = cookieDomains(window.location.hostname);
  for (const name of names) {
    for (const domain of domains) {
      document.cookie =
        `${name}=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Path=/` +
        (domain ? `; Domain=${domain}` : '');
    }
  }
}

/**
 * '' (a host-only cookie) and every domain a cookie set from `hostname` may
 * be scoped to, the top-level domain excluded: for www.mesozoiclabs.com,
 * ['', '.www.mesozoiclabs.com', '.mesozoiclabs.com'].
 */
function cookieDomains(hostname: string): string[] {
  const domains = [''];
  // An IP address has no parent domains.
  if (/^[\d.]+$/.test(hostname) || hostname.includes(':')) {
    return domains;
  }
  const labels = hostname.split('.');
  for (let i = 0; i < labels.length - 1; i++) {
    domains.push(`.${labels.slice(i).join('.')}`);
  }
  return domains;
}
