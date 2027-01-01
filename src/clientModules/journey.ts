import type {ClientModule} from '@docusaurus/types';
import {isAnalyticsActive, isAnalyticsEnabled} from '../components/CookieConsent/consent';

// GA4 already measures route changes. Record only the actions that page views
// cannot distinguish. Never pass link text, URLs or query strings as parameters.
function followLink(event: MouseEvent) {
  if (event.button !== (event.type === 'auxclick' ? 1 : 0) || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>('a[href]');
  if (!link || !isAnalyticsActive()) return;

  const animal = link.dataset.fossilWalk;
  if (animal === 'triceratops' || animal === 'stegosaurus') {
    window.gtag?.('event', 'fossil_walk_click', {animal});
  } else if (link.origin === 'https://github.com') {
    // Exclude the website (including video credits), skins and unrelated repositories.
    const repository = /^\/mesozoic-labs\/(mesozoic-labs|triceratops-robot)(?:\/|$)/.exec(link.pathname)?.[1];
    if (repository) window.gtag?.('event', 'project_github_click', {repository});
  }
}

// "playing" requires actual playback. Buffering, resuming and reopening the
// dashboard can all fire it again. A fragment jump is still the same visit.
const played = new Set<string>();
function onPlaying({target}: Event) {
  if (!(target instanceof HTMLVideoElement)) return;
  const clip = target.dataset.clip;
  if (clip !== 'walk' && clip !== 'balance' && clip !== 'dashboard') return;
  const animal = target.closest<HTMLElement>('[data-simulation]')?.dataset.simulation;
  if (animal !== 'triceratops' && animal !== 'stegosaurus') return;
  const key = animal + '/' + clip;
  if (played.has(key) || !isAnalyticsActive()) return;
  played.add(key);
  window.gtag?.('event', 'simulation_play', {animal, clip});
}

const journey: ClientModule = {
  onRouteDidUpdate({location, previousLocation}) {
    if (location.pathname !== previousLocation?.pathname) played.clear();
    if (previousLocation || !isAnalyticsEnabled()) return;
    document.addEventListener('click', followLink, true);
    document.addEventListener('auxclick', followLink, true);
    document.addEventListener('playing', onPlaying, true);
  },
};

export default journey;
