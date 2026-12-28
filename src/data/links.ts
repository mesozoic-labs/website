/** Where the menu, the front page and the footer lead. An address that will change stands here once. */

/** The playground is a site of its own. Its code and the animals' 3D files are in github.com/mesozoic-labs/playground. */
export const PLAYGROUND = 'https://play.mesozoiclabs.com/';

export const GITHUB = 'https://github.com/mesozoic-labs';
export const DISCUSSIONS = `${GITHUB}/mesozoic-labs/discussions`;

/** The robot's repository. Its guide and its list of open tasks are not on its `main` branch yet, and the overview there
 *  still has the old plan, so these links name the commit that is up to date. When `main` has caught up, write it here. */
const ROBOT = `${GITHUB}/triceratops-robot/blob`;
const DRAFT = 'aaa69efb4123a088c8ae3badfc6b119dae91aeaf';
export const BUILD_GUIDE = `${ROBOT}/${DRAFT}/docs/guide/README.md`;
export const BUILD_OVERVIEW = `${ROBOT}/${DRAFT}/hardware/triceratops_build/README.md`;
export const HELP_WANTED = `${ROBOT}/${DRAFT}/CONTRIBUTING.md#where-hands-are-missing`;
export const ROBOT_LICENSES = `${ROBOT}/main/LICENSE.md`;
