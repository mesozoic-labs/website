// The words about an animal: on the page, in its title and for search engines. The build uses them too.
import type {About, Measured} from './walkers';

/** `swims`: it lives in a place under water. */
type Who = {about: About; measured: Measured; swims: boolean};

/** The last part of its address. */
export const address = ({name}: About) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const facts = ({about: {facts, known}, measured: {walk}, swims}: Who) =>
  `${facts}, shown ${swims ? 'swimming' : 'walking'} at ${((walk.length / walk.seconds) * 3.6).toFixed(1)} km/h.${known ? ` ${known}` : ''}`.replace(
    /(\d) /g,
    '$1\u00a0',
  ); // No line break between a number and its unit.
export const title = ({name}: About) => `${name} in 3D | Mesozoic Labs Playground`;
export const description = ({about: {name}, swims}: Who) =>
  swims
    ? `Watch a ${name} swim through its sea in 3D. Turn the view and come closer.`
    : `Watch a ${name} walk through its landscape in 3D. Turn the view, come closer, and see the small robot that Mesozoic Labs is building, so far only in simulation.`;
/** Keep the profile link specific when the research model differs from the animated animal. */
export const profileLabel = (about: About) => about.study ?? `Animal profile for ${about.name}`;
/** The small robot is an unbuilt design with a scripted gait. It only appears on land. */
export const robotLine = ({facts}: About, swims: boolean) =>
  swims ? '' : `Proposed robot, ${facts.replace(/(\d) /g, '$1\u00a0')} · Scripted walk in simulation.`;
