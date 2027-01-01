// Finds every place: each has a folder in places/ with its light, its air and its pictures.
import type {Air} from './air';
import type {Light} from './light';

export interface Place {
  /** The words on the page are light where it is dark. */
  dark?: boolean;
  air: Air;
  light: Light;
  /**
   * What the ground is made of: how wide its tile is and how far that reaches from its lowest to its highest spot, the level of the water,
   * the heights that black and white in land.webp stand for, the colors of the soil from its dark to its light spots, and those of the
   * leaves that stand up from it. Without leaves there are none. The land repeats after 160 m, so its tile has to fit in without a rest.
   * Animals walk at height 0. Where the water stands above that, they swim.
   */
  ground: {
    tile: number;
    relief: number;
    water: number;
    low: number;
    high: number;
    dark: string;
    light: string;
    leaves?: string[];
  };
  /** What floats in the water: how many flecks fill a box of this width, and how large they are, in metres. */
  flecks?: {many: number; box: number; size: number};
}
export const isSea = ({ground}: Place) => ground.water > 0;
export interface PlaceEntry {
  id: string;
  place: Place;
  file: (name: string) => string;
}

const places = import.meta.glob<Place>('/places/*/place.json', {eager: true, import: 'default'});
const files = import.meta.glob<string>('/places/*/*.{webp,glb,bin}', {eager: true, query: '?url', import: 'default'});

export function findPlace(id: string): PlaceEntry {
  const place = places[`/places/${id}/place.json`];
  if (!place) throw new Error(`There is no folder places/${id} with a place.json`);
  return {id, place, file: name => files[`/places/${id}/${name}`]};
}
