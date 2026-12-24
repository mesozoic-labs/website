/**
 * Build-time half of the Google Analytics consent setup, used by
 * docusaurus.config.ts: which measurement ID a build reports to, and the
 * inline <head> script that loads Google Analytics only after consent.
 */

import {CONSENT_STORAGE_KEY} from './consent';

export const PRODUCTION_MEASUREMENT_ID = 'G-GGSQ47QSJN';

/**
 * GA_MEASUREMENT_ID when set (an empty value counts as unset); otherwise the
 * production property, but only when Cloudflare builds the main branch;
 * otherwise null, so local builds, previews of other branches and GitHub's
 * checks load no analytics at all.  Cloudflare sets both variables itself.
 */
export function measurementIdFor(env: Record<string, string | undefined>): string | null {
  if (env.GA_MEASUREMENT_ID) {
    return env.GA_MEASUREMENT_ID;
  }
  const production = env.WORKERS_CI === '1' && env.WORKERS_CI_BRANCH === 'main';
  return production ? PRODUCTION_MEASUREMENT_ID : null;
}

/**
 * The inline <head> script (Consent Mode, basic).  It runs before gtag.js
 * could, so the first command on the dataLayer is the default that denies
 * all four signals.  gtag.js is neither requested nor configured until the
 * visitor accepts: at startup when the stored choice is 'granted' (a guarded
 * read, since browsers that block site data throw), otherwise from the
 * banner through window.mzAnalytics.grant().  Only analytics_storage is
 * ever granted; the ad signals stay denied.  ./consent.ts handles decline
 * and reset.
 *
 * gtag.js asks window['ga-disable-<id>'] before it records anything.  The
 * answer looks up the stored choice each time, so a Decline or Reset in any
 * tab counts at once.  With blocked storage, the page's own choice counts.
 *
 * Without a stored choice it also marks <html> with data-ask-cookies.  The
 * banner is part of every page and hidden without that mark, so it shows
 * from the first paint and never pushes the page down later.
 */
export function consentHeadScript(measurementId: string): string {
  return (
    'window.dataLayer=window.dataLayer||[];' +
    'function gtag(){dataLayer.push(arguments);}' +
    'window.gtag=gtag;' +
    "gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied'," +
    "ad_personalization:'denied',analytics_storage:'denied'});" +
    '(function(){' +
    `var mz=window.mzAnalytics={id:${JSON.stringify(measurementId)},loaded:false,granted:false,` +
    'grant:function(){' +
    'mz.granted=true;' +
    "gtag('consent','update',{analytics_storage:'granted'});" +
    'if(mz.loaded){return;}' +
    'mz.loaded=true;' +
    "gtag('js',new Date());" +
    "gtag('config',mz.id,{anonymize_ip:true});" +
    "var s=document.createElement('script');" +
    's.async=true;' +
    "s.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(mz.id);" +
    'document.head.appendChild(s);' +
    '}};' +
    "Object.defineProperty(window,'ga-disable-'+mz.id,{get:function(){" +
    `try{return !mz.granted||localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)})!=='granted';}` +
    'catch(e){return !mz.granted;}}});' +
    `var stored=null;try{stored=localStorage.getItem(${JSON.stringify(CONSENT_STORAGE_KEY)});}catch(e){}` +
    "if(stored==='granted'){mz.grant();}" +
    "else if(stored!=='denied'){document.documentElement.setAttribute('data-ask-cookies','');}" +
    '})();'
  );
}
