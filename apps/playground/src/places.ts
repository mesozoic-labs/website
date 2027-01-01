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
    /** Whether green in land.webp goes on where red ends, for one byte is too coarse for soft slopes. Land that reaches over more than 4 m always needs that. */
    fine?: boolean;
    /**
     * More kinds of ground in the same place. covers.webp says where they lie, and without them it isn't loaded.
     * Red is mud, from 0 to 1 at the water: mud.webp shows it dry, with cracks that reach down by `relief`, and it gets the color `wet` where the cracks close.
     * `water` is the color of the water that is full of it.
     */
    mud?: {relief: number; water: string; wet: string; dark: string; light: string};
    /**
     * Green is how thick pebbles lie. strewn.webp and order.webp show them, on a tile that fits so many times into the one of the ground.
     * Where leaves lie, these pictures show the leaves, so a place has either of them.
     */
    pebbles?: number;
    /**
     * Blue is sand without ripples up to its half, and from there on the soil of steep banks, at most one on each side. The net of the ground follows their edges.
     * `between` says where to look for each one along z: from 3.4 m before its nearest place, on the bed, to its farthest one, on the plain.
     */
    banks?: {soil: string; between: [number, number][]};
  };
  /** What floats in the water: how many flecks fill a box of this width, and how large they are, in metres. */
  flecks?: {many: number; box: number; size: number};
  /**
   * Plants in clear air keep their colors and are drawn up to so many metres away. Without this entry the air is misty: trees turn into soft
   * gray shapes there, and from 72 m on nothing is left of them. What grows in a place, and where, is in its plants.bin.
   */
  plants?: {far: number};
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
