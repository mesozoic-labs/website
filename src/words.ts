// The words about an animal: on the page, in its title and for search engines. The build uses them too.
import type {About, Measured} from './walkers';

/** `swims`: it lives in a place under water. */
type Who = {about: About; measured: Measured; swims: boolean};

/** The last part of its address. */
export const address = ({name}: About) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const facts = ({about: {facts, known}, measured: {walk}, swims}: Who) =>
  `${facts}, ${swims ? 'swimming' : 'walking'} at ${(walk.length / walk.seconds * 3.6).toFixed(1)} km/h.${known ? ` ${known}` : ''}`
    .replace(/(\d) /g, '$1\u00a0'); // No line break between a number and its unit.
export const title = ({name}: About) => `${name} in 3D | Mesozoic Labs Playground`;
export const description = ({about: {name}, swims}: Who) => swims
  ? `Watch a life-size ${name} swim through its sea in 3D. Turn the view and come closer.`
  : `Watch a life-size ${name} walk through its landscape in 3D. Turn the view, come closer, and see the small robot that Mesozoic Labs is building walk along.`;
/** What the page says about the robot. It walks along on land only. */
export const robotLine = (swims: boolean) => swims
  ? 'No robot down here: the one we’re building walks on land.'
  : 'The small robot is the one we’re building: 60\u00a0cm tall, shown in simulation.';
