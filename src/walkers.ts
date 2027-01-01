// Finds every animal and robot: each has a folder in walkers/. A new one needs nothing but its folder.
export interface Sight {
  /** From where to look, in degrees. 0 is ahead of the animal, 90 to its left, 180 behind it. */
  yaw: number;
  pitch: number;
  /** How far away the camera stands, and what it looks at: metres above the ground and ahead of the middle. */
  far: number;
  up: number;
  ahead: number;
}
/** What a person wrote about it. */
export interface About {
  name: string;
  /** How narrow windows call it, if its name is long. */
  short?: string;
  /** Its scientific name. */
  species?: string;
  /** Visitors choose among the animals. The one robot walks along. */
  kind: 'animal' | 'robot';
  /** Its place in the list. The animal with the lowest number is on the first page. */
  order: number;
  /** The folder in places/ that it walks through. */
  place: string;
  /** Its size, and what else is worth one line. For the robot, only its height: "60 cm tall". */
  facts: string;
  /** One sentence for animals of which very little was found. */
  known?: string;
  /** What one sees, for people who can't see it. */
  picture: string;
  /** The animal's profile on mesozoiclabs.com, if published. */
  profile?: string;
  /** A particular study to explore on the profile, e.g. the Keuppia arm. */
  study?: string;
  /** The guide that says where everything about it comes from. */
  sources: string;
  /** The release that the 3D file was made from. */
  madeFrom: string;
  /** How deep its feet sink in, in metres. */
  sinks: number;
  /** The first look at it, in a wide window and in a tall one, and how near the camera may come to its head. */
  view: Sight;
  tall: Sight;
  nearest: number;
}
/** What the export tool measured. */
export interface Measured {
  size: {back: number; front: number; height: number; side: number};
  /** Only of animals: the box that they need while they move, and where their head is then. Swimmers hang at height 0. */
  reach: {back: number; front: number; low: number; high: number; side: number};
  head: {ahead: number; up: number};
  walk: {length: number; seconds: number};
  bodies: {name: string; mass: number; centre: [number, number, number]}[];
}
/** What tools/soles.mjs worked out about its feet. Metres everywhere, on its own way: 0 is where the clip begins. */
export interface Soles {
  /** What it was worked out from: a check number of model.glb, and "sinks" in about.json. npm test compares them. */
  made: {model: number; sinks: number};
  /** The picture shows each foot in a part of this length and width, one below the other. Black and white stand for these two heights. */
  long: number;
  wide: number;
  low: number;
  high: number;
  feet: {
    /** The steps of the clip: when the foot touches the ground and when it leaves it, where the middle of its print lies, and how it is turned. */
    steps: {lands: number; leaves: number; ahead: number; side: number; turn: number}[];
    /** How much later the middle of the print is pressed, and how much more for each metre ahead and to the side: a heel lands before its toes. */
    settles: [number, number, number];
  }[];
}
export interface Entry {
  id: string;
  about: About;
  measured: Measured;
  model: string;
  soles?: Soles & {picture: string};
}

const abouts = import.meta.glob<About>('/walkers/*/about.json', {eager: true, import: 'default'});
const measures = import.meta.glob<Measured>('/walkers/*/measured.json', {eager: true, import: 'default'});
const models = import.meta.glob<string>('/walkers/*/model.glb', {eager: true, query: '?url', import: 'default'});
const soles = import.meta.glob<Soles>('/walkers/*/soles.json', {eager: true, import: 'default'});
const prints = import.meta.glob<string>('/walkers/*/soles.png', {eager: true, query: '?url', import: 'default'});

const all = Object.entries(abouts)
  .map(([path, about]): Entry => {
    const folder = path.slice(0, path.lastIndexOf('/')),
      id = folder.slice(folder.lastIndexOf('/') + 1);
    const feet = soles[`${folder}/soles.json`],
      picture = prints[`${folder}/soles.png`];
    return {
      id,
      about,
      measured: measures[`${folder}/measured.json`],
      model: models[`${folder}/model.glb`],
      soles: feet && picture ? {...feet, picture} : undefined,
    };
  })
  .sort((a, b) => a.about.order - b.about.order);

export const animals = all.filter(entry => entry.about.kind === 'animal');
/** The one that is being built. */
export const robot = all.find(entry => entry.about.kind === 'robot');
