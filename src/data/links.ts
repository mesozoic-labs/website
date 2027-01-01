/** Where the menu, the front page and the footer lead. An address that will change stands here once. */

/** The playground is a site of its own. Its code and the animals' 3D files are in github.com/mesozoic-labs/playground. */
export const PLAYGROUND = 'https://play.mesozoiclabs.com/';

// The playground uses the animal's display name in its address. Only published scenes belong here.
const scenes = new Map([
  ['keuppia_levante', 'keuppia'],
  ['nanaimoteuthis_haggarti', 'nanaimoteuthis'],
  ['triceratops_horridus', 'triceratops'],
  ['tyrannosaurus_rex', 'tyrannosaurus-rex'],
  ['velociraptor_mongoliensis', 'velociraptor'],
]);

/** Both the Triceratops profile and its training models share one scene. */
export function playgroundFor(slug: string): string | undefined {
  const scene = scenes.get(slug === 'triceratops' ? 'triceratops_horridus' : slug);
  return scene && `${PLAYGROUND}${scene}/`;
}

/** Keep the selected animal when leaving a profile through the main menu or footer. */
export function playgroundFrom(pathname: string): string {
  const slug = /^\/animals\/([^/]+)\/?$/.exec(pathname)?.[1];
  return (slug && playgroundFor(slug)) || PLAYGROUND;
}

export const GITHUB = 'https://github.com/mesozoic-labs';
export const DISCUSSIONS = `${GITHUB}/mesozoic-labs/discussions`;

/** The robot's repository, with its build guide and the list of open tasks. */
const ROBOT = `${GITHUB}/triceratops-robot/blob/main`;
export const BUILD_GUIDE = `${ROBOT}/docs/guide/README.md`;
export const BUILD_OVERVIEW = `${ROBOT}/hardware/triceratops_build/README.md`;
export const HELP_WANTED = `${ROBOT}/CONTRIBUTING.md#where-hands-are-missing`;
export const ROBOT_LICENSES = `${ROBOT}/LICENSE.md`;
