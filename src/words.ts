// The words about an animal: on the page, in its title and for search engines. The build uses them too.
import type {About, Measured} from './walkers';

/** `swims`: it lives in a place under water. */
type Who = {about: About; measured: Measured; swims: boolean};

/** The last part of its address. */
export const address = ({name}: About) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const facts = ({about: {facts, known}, measured: {walk}, swims}: Who) =>
  `${facts}, shown ${swims ? 'swimming' : 'walking'} at ${(walk.length / walk.seconds * 3.6).toFixed(1)} km/h.${known ? ` ${known}` : ''}`
    .replace(/(\d) /g, '$1\u00a0'); // No line break between a number and its unit.
export const title = ({name}: About) => `${name} in 3D | Mesozoic Labs Playground`;
export const description = ({about: {name}, swims}: Who) => swims
  ? `Watch a ${name} swim through its sea in 3D. Turn the view and come closer.`
  : `Watch a ${name} walk through its landscape in 3D. Turn the view, come closer, and see the small robot that Mesozoic Labs is building, so far only in simulation.`;
/** What the page says about the robot. It walks along on land only. As long as it hasn't been built, both lines have to make that clear. */
export const robotLine = ({facts}: About, swims: boolean) => swims
  ? 'No robot down here: the one we’re building will walk on land.'
  : `The small robot is the one we’re building: ${facts.replace(/(\d) /g, '$1\u00a0')}, so far only in simulation.`;
