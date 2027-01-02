import * as training from '../src/data/training.ts';
import {load, readSource} from './load-typescript.mjs';

export const CATALOG = JSON.parse(readSource('data/species.generated.json'));
export const adaptCatalog = catalog =>
  load('data/species.ts', {'./species.generated.json': {default: catalog}, './training.ts': training});
export const {ALL_MODELS, requireModel} = adaptCatalog(CATALOG);
