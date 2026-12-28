/** Where the menu, the front page and the footer lead. An address that will change stands here once. */

/** The playground. It is to get a repository and an address of its own, and then this is that address. */
export const PLAYGROUND = '/play';

export const GITHUB = 'https://github.com/mesozoic-labs';
export const DISCUSSIONS = `${GITHUB}/mesozoic-labs/discussions`;

/** All robots that people can build, and the guide of the one that the front page is about. */
export const BUILDS = '/builds';
export const BUILD_GUIDE = `${BUILDS}/triceratops`;

/** The robot's repository. Its list of open tasks is not on its `main` branch yet, so this link names the commit that is
 *  up to date. When `main` has caught up, write it here. */
const ROBOT = `${GITHUB}/triceratops-robot/blob`;
const DRAFT = '175e4d728f41e978fc22e38a851c23fcc1038401';
export const HELP_WANTED = `${ROBOT}/${DRAFT}/CONTRIBUTING.md#where-hands-are-missing`;
export const ROBOT_LICENSES = `${ROBOT}/main/LICENSE.md`;
