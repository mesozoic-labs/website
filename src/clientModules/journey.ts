import type {ClientModule} from '@docusaurus/types';
import {isAnalyticsActive, isAnalyticsEnabled} from '../components/CookieConsent/consent';

// Keep analytics independent of the full model catalog and accept only
// published profile identifiers, never arbitrary text from the page.
const animals = new Set([
  'allosaurus_fragilis',
  'brachiosaurus_altithorax',
  'compsognathus_longipes',
  'dibothrosuchus_elaphros',
  'keuppia_levante',
  'nanaimoteuthis_haggarti',
  'quetzalcoatlus_northropi',
  'stegosaurus',
  'triceratops',
  'tyrannosaurus_rex',
  'velociraptor_mongoliensis',
]);

// GA4 already measures route changes. Record only the actions that page views
// cannot distinguish. Never pass link text, URLs or query strings as parameters.
function followLink(event: MouseEvent) {
  if (event.button !== (event.type === 'auxclick' ? 1 : 0) || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>('a[href]');
  if (!link || !isAnalyticsActive()) return;

  const animal = link.dataset.fossilWalk ?? link.dataset.fossilTrial;
  if (animal && animals.has(animal)) {
    window.gtag?.('event', link.dataset.fossilWalk ? 'fossil_walk_click' : 'fossil_trial_click', {animal});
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
  // The marine GIFs are mounted only after the reader presses Play.
  if (!(target instanceof HTMLVideoElement || target instanceof HTMLImageElement)) return;
  const clip = target.dataset.clip;
  if (target instanceof HTMLImageElement) {
    if (clip !== 'arm' && clip !== 'swim') return;
  } else if (clip !== 'walk' && clip !== 'balance' && clip !== 'dashboard' && clip !== 'glide' && clip !== 'bank')
    return;
  const animal = target.closest<HTMLElement>('[data-simulation]')?.dataset.simulation;
  if (!animal || !animals.has(animal)) return;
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
    document.addEventListener('load', onPlaying, true);
  },
};

export default journey;
