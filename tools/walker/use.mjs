// Finds packages in this project or, with NODE_PATH, in the folder of another one.
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const {resolve} = createRequire(import.meta.url);
export const use = name => import(pathToFileURL(resolve(name)).href);
