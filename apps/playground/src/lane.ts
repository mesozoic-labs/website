// Where the small robot walks: beside the animal, at its own pace, so the animal slowly leaves it behind. Then it is put ahead of the
// animal again, but only while nobody can see the place that it leaves and the place that it comes to.
import type {Air} from './air';
import type {Place} from './places';
import type {Measured} from './walkers';

type Size = Measured['size'];
interface Spot {
  x: number;
  y: number;
  z: number;
}
/** What belongs to the robot in a picture, seen from the place where it stands. */
export interface Box {
  low: Spot;
  high: Spot;
}
/** A part of its lane, seen from the animal, which walks at 0. Nothing is left of it if `from` is greater than `to`. */
export interface Stretch {
  from: number;
  to: number;
}
/** Where one sees something of it, be it only its shadow. Farther back than `gone`, one sees nothing else. */
export interface Seen extends Stretch {
  gone: number;
}

/** For so many seconds it must have been out of sight before it is moved. Who only glances aside finds it where it was. */
const WAIT = 1;
/** How much faster it falls back in each second while only its shadow is left in the picture, and how fast at most. */
const HURRY = 2;

/** The robot with its shadow and, where the water reaches the ground, its reflection across the waterline. */
export function outline({back, front, height, side}: Size, sun: Spot, {water, low}: Place['ground']): Box {
  const x = (-sun.x / sun.y) * height,
    z = (-sun.z / sun.y) * height,
    bottom = water > low && water <= 0 ? 2 * water - height : 0,
    spare = 0.1; // At x and z lies the tip of its shadow.
  return {
    low: {x: back + Math.min(0, x) - spare, y: bottom - spare, z: -side + Math.min(0, z) - spare},
    high: {x: front + Math.max(0, x) + spare, y: height + spare, z: side + Math.max(0, z) + spare},
  };
}

/** How far away something of this height is when the mist hides 97 % of its top. It is the formula of src/air.ts, the other way round. */
export function sight({clear, thick, top, curve = 2}: Air, eye: Spot, height: number) {
  const rise = (height - eye.y) / top,
    thinner = Math.abs(rise) < 0.001 ? 1 : rise / (1 - Math.exp(-rise));
  // The terrain fades out completely at 118 m even in clear air.
  return Math.min(118, (clear + thick * (-Math.log(0.03)) ** (1 / curve)) * Math.exp(eye.y / top) * thinner);
}

/** Where on the lane at `z` one sees something of the box. `picture` is what the camera does with every place: its projection times its view. */
export function visible(picture: ArrayLike<number>, eye: Spot, far: number, {low, high}: Box, z: number): Stretch {
  const least = [low.x, low.y, z + low.z],
    most = [high.x, high.y, z + high.z];
  const above = Math.max(0, eye.y - most[1]),
    aside = Math.max(0, least[2] - eye.z, eye.z - most[2]),
    reach = Math.sqrt(Math.max(0, far ** 2 - above ** 2 - aside ** 2));
  let from = eye.x - reach - high.x,
    to = eye.x + reach - low.x;
  for (const row of [0, 1, 2])
    for (const sign of [1, -1]) {
      // One edge of the picture: how far inside of it the innermost corner is while the box stands at 0, and how much farther for each metre ahead.
      const edge = [0, 4, 8, 12].map(k => picture[k + 3] + sign * picture[k + row]),
        grows = edge[0] || 1e-12;
      const inside =
        edge[3] + [0, 1, 2].reduce((sum, axis) => sum + Math.max(edge[axis] * least[axis], edge[axis] * most[axis]), 0);
      if (grows > 0) from = Math.max(from, -inside / grows);
      else to = Math.min(to, -inside / grows);
    }
  return {from, to};
}

/** Where the robot is, seen from the animal. */
export class Lane {
  x = 0;
  z = 0;
  /** How far it had come on its own way when it was put here. Its prints begin there. */
  since = -Infinity;
  /** It starts a little ahead of the animal's head. */
  private start = 0;
  private unseen = 0;
  private hurry = 0;
  private height = 0;
  private box!: Box;
  private bare!: Box;
  private air!: Air;
  /** The corners of its front end, and where the animal ends. */
  private tips: Spot[] = [];
  private back = 0;

  /**
   * Another animal walks. The taller it is, the more room the robot leaves, for a tall one swings wider with its feet and its tail.
   * It walks on the left, where visitors look from at first. But there it would hide an animal of its own size, so it walks behind that.
   */
  begin(animal: Size, robot: Size, {air, ground}: Place, sun: Spot) {
    const room = 0.3 * (animal.height - robot.height),
      behind = animal.height < 2 * robot.height;
    this.x = this.start = animal.front + room;
    this.z = (animal.side + robot.side + 0.7 + room) * (behind ? 1 : -1);
    this.since = -Infinity;
    this.unseen = this.hurry = 0;
    this.back = animal.back;
    this.height = robot.height;
    this.box = outline(robot, sun, ground);
    this.bare = outline(robot, {x: 0, y: 1, z: 0}, ground);
    this.air = air;
    this.tips = [0, robot.height].flatMap(y => [-robot.side, robot.side].map(z => ({x: robot.front + 0.1, y, z})));
  }
  /** Where it is when the scene begins: farther back where the edge of the picture would cut it. */
  enter(picture: ArrayLike<number>, eye: Spot) {
    const far = sight(this.air, eye, this.height),
      whole = Math.min(...this.tips.map(tip => visible(picture, eye, far, {low: tip, high: tip}, this.z).to));
    this.x = Math.max(this.back, Math.min(this.start, whole));
  }
  /** Where on its lane one would see something of it now. */
  seen(picture: ArrayLike<number>, eye: Spot): Seen {
    const far = sight(this.air, eye, this.height),
      bare = visible(picture, eye, far, this.bare, this.z);
    return {...visible(picture, eye, far, this.box, this.z), gone: bare.from > bare.to ? -Infinity : bare.from};
  }
  /** In this time it gets ahead by so many metres, or falls behind if they are below 0. `walked` is how far the animal has come. */
  go(by: number, seconds: number, walked: number, {from, to, gone}: Seen) {
    // A low sun throws long shadows. Without this, one would wait long for the last tip of it, and for the robot to come back.
    this.hurry = this.x > from && this.x < gone ? Math.min(HURRY, this.hurry + HURRY * seconds) : 0;
    this.x += by - this.hurry * seconds;
    const none = from > to,
      goal = none ? this.start : Math.max(this.start, to);
    // Behind the picture, or far ahead of it, after somebody has looked from behind. Its prints must be out of the picture as well.
    const lost = this.x < from || this.since - walked > goal + 3;
    this.unseen = lost ? this.unseen + seconds : 0;
    if (this.unseen < WAIT) return;
    this.x = goal;
    this.unseen = 0;
    this.since = none ? -Infinity : walked + goal;
  }
}
