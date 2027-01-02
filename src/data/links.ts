/** Where the menu, the front page and the footer lead. An address that will change stands here once. */

import scenes from './scenes.json';

export const PLAYGROUND = scenes.playground;

/** Both the Triceratops profile and its training models share one scene. */
export function playgroundFor(slug: string): string | undefined {
  const scene = scenes.animals.find(animal => animal.id === slug || animal.profile === slug);
  return scene && `${PLAYGROUND}${scene.slug}/`;
}

/** Open this animal directly, or offer the playable collection when it has no scene. */
export function playgroundFrom(pathname: string): string {
  const slug = /^\/animals\/([a-z_]+)(?:\/(?:fossils|simulations))?\/?$/.exec(pathname)?.[1];
  if (!slug) return PLAYGROUND;
  return playgroundFor(slug) ?? '/animals?scenes=1&from=' + slug;
}

export const GITHUB = 'https://github.com/mesozoic-labs';
export const DISCUSSIONS = `${GITHUB}/mesozoic-labs/discussions`;

/** The robot's repository, with its build guide and the list of open tasks. */
const ROBOT = `${GITHUB}/triceratops-robot/blob/main`;
export const LEG_DESIGN = `${ROBOT}/cad/leg/README.md#how-the-leg-got-lighter`;
export const BUILD_GUIDE = `${ROBOT}/docs/guide/README.md`;
export const BUILD_OVERVIEW = `${ROBOT}/hardware/triceratops_build/README.md`;
export const HELP_WANTED = `${ROBOT}/CONTRIBUTING.md#where-hands-are-missing`;
export const ROBOT_LICENSES = `${ROBOT}/LICENSE.md`;
