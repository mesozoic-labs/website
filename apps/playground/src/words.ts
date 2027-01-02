// The words about an animal: on the page, in its title and for search engines. The build uses them too.
import type {About, Measured} from './walkers';

/** `swims`: it lives in a place under water. */
type Who = {about: About; measured: Measured; swims: boolean};

/** Only a walking animal has a lane alongside it for the robot. */
export const walks = (about: About, swims: boolean) => !swims && !about.flightHeight;
export const facts = ({about: {facts, known, flightHeight}, measured: {walk}, swims}: Who) =>
  `${facts}, shown ${flightHeight ? 'gliding' : swims ? 'swimming' : 'walking'} at ${((walk.length / walk.seconds) * 3.6).toFixed(1)} km/h.${known ? ` ${known}` : ''}`.replace(
    /(\d) /g,
    '$1\u00a0',
  ); // No line break between a number and its unit.
export const title = ({name}: About) => `3D ${name} | Mesozoic Labs Playground`;
export const description = ({about: {name, place, flightHeight}, swims}: Who) => {
  if (flightHeight)
    return `Watch a ${name} glide above a sandy riverbed in 3D. Turn the view and come closer to see how the wings move.`;
  if (swims) return `Watch a ${name} swim through its sea in 3D. Turn the view and come closer.`;
  const route = place === 'dry_river' ? 'along a dry riverbed' : 'through its landscape';
  return `Watch a ${name} walk ${route} in 3D. Turn the view, come closer, and see the small robot that Mesozoic Labs is building, so far only in simulation.`;
};
/** Keep the profile link specific when the research model differs from the animated animal. */
export const profileLabel = (about: About) => about.study ?? `Animal profile for ${about.name}`;
/** The small robot is an unbuilt design with a scripted gait. It only appears on land. */
export const robotLine = ({facts}: About, alone: boolean) =>
  alone ? '' : `Proposed robot, ${facts.replace(/(\d) /g, '$1\u00a0')} · Scripted walk in simulation.`;
