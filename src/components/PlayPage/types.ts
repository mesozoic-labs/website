/** One page under /play. Its folder in static/exhibits holds the texts (exhibit.json) and the models. */
export interface Exhibit {
  /** The name of the folder, which is also the last part of the page's address. */
  id: string;
  /** What visitors can do: take the tail off an animal, or push a robot over. */
  toy: 'balance' | 'push';
  /** Short, for the row of links above the page. */
  name: string;
  /** Its place in that row. The first one also opens at /play and stands on the home page. Without a number, it comes last. */
  order?: number;
  /** The heading. It also stands as a link on other pages, so it has to make sense there. */
  question: string;
  /** What the picture shows, for people who cannot see it. */
  picture: string;
  /** For search engines and shared links: what visitors can do on this page. */
  summary: string;
  /** What to say about the model once a visitor has tried it. */
  about?: string;
  /** A sentence that leads on to the next question. */
  after?: string;
  /** The animal's own page on this site. */
  page?: string;
  /** "How sure are we?" Each entry can name the source it relies on. */
  sure: {text: string; source?: string; link?: string}[];
  credits: {text: string; source: string; link: string}[];
  /** Shown on the picture of a robot, for example that nobody has built it yet. */
  label?: string;
  /** For a robot: its file in mesozoic-labs, where new designs come from. */
  source?: string;
  /** Found by plugins/play-pages.cjs: the sizes of the files in bytes, and a robot's designs, the newest first. */
  sizes: Record<string, number>;
  designs: Design[];
}

export interface Design {
  file: string;
  /** The day it was made, as in 2026-12-11. */
  date: string;
  name: string;
}

/** What every page of the site knows about each exhibit, so that links to it appear by themselves. */
export type Question = Pick<Exhibit, 'id' | 'name' | 'question' | 'page'>;

/** How a visitor changed an animal. 1 is its own tail or head, and the tilt is in degrees. */
export interface Build {tail: number; head: number; tilt: number}

export interface Result {
  /** 1 falls forward, -1 falls backward, 0 stays up. */
  falls: -1 | 0 | 1;
  /** How far the balance point is behind the tips of the toes and in front of the heels. Negative: beyond them. */
  behindToes: number;
  aheadOfHeels: number;
  /** Its tail touches the ground, so it can't tilt up as far as asked. */
  leans: boolean;
}

/** What the 3D view needs from an exhibit. */
export interface Toy {
  /** Moves everything on. Answers whether something still moves, so that the page can rest when nothing does. */
  advance(seconds: number): boolean;
  dispose(): void;
}
