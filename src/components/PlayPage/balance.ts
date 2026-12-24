// Where an animal's balance point is, and how it falls when that point is not above its feet. Nothing here draws,
// so that tests can weigh an animal too. Metres, kilograms and seconds; x is forward and y is up.
import {Quaternion, Vector3, type Object3D} from 'three';
import type {Build, Result} from './types';

/** What body.json says about an animal. scripts/export-exhibit.mjs writes it from the animal's MuJoCo model. */
export interface BodyFacts {
  size: {back: number; front: number; height: number; side: number};
  /** The ground that its feet cover, from the heels to the tips of the toes and to one side. */
  feet: {back: number; front: number; side: number};
  /** The first body of each leg, of the tail and of the head. Everything that hangs on them belongs to them. */
  legs: string[];
  tail: string;
  head: string;
  bodies: {name: string; mass: number; centre: number[]}[];
  /** The spots that stick out, seen from the side. One of them meets the ground when the animal falls. */
  edge: {body: string; at: number[]}[];
  /** How far and how long one stride of its walk is, if model.glb holds a walk. */
  walk?: {length: number; seconds: number};
}

const WHOLE: Build = {tail: 1, head: 1, tilt: 0};
const GRAVITY = 9.81;
const LEFT = new Vector3(0, 1, 0); // In MuJoCo's frame, which the parts of the model keep.

export class Animal {
  readonly root: Object3D;
  readonly facts: BodyFacts;
  /** The balance point as it is drawn now. */
  readonly middle = new Vector3();
  /** How far it has fallen over, in radians: positive forward. */
  fallen = 0;
  /** Whether it lies on the ground. */
  down = false;
  #speed = 0;
  #now = {...WHOLE};
  #goal = {...WHOLE};
  #parts = new Map<string, Object3D>();
  #tail = new Set<string>();
  #head = new Set<string>();
  #standing = new Map<Object3D, {position: Vector3; turn: Quaternion}>();
  #along: number;

  constructor(root: Object3D, facts: BodyFacts) {
    this.root = root; this.facts = facts;
    root.traverse(part => this.#parts.set(part.userData.name ?? part.name, part));
    for (const name of [...facts.bodies.map(body => body.name), facts.tail, facts.head, ...facts.legs]) {
      if (!this.#parts.has(name)) throw new Error(`body.json names "${name}", but model.glb has no such part. Export both again.`);
    }
    this.#part(facts.tail).traverse(part => this.#tail.add(part.userData.name ?? part.name));
    this.#part(facts.head).traverse(part => this.#head.add(part.userData.name ?? part.name));
    for (const part of [this.#trunk, ...facts.legs.map(name => this.#part(name))]) {
      this.#standing.set(part, {position: part.position.clone(), turn: part.quaternion.clone()});
    }
    // The tail gets shorter along whichever of its own directions points forward.
    root.updateMatrixWorld(true);
    const forward = [0, 1, 2].map(k => Math.abs(new Vector3().setFromMatrixColumn(this.#part(facts.tail).matrixWorld, k).x));
    this.#along = forward.indexOf(Math.max(...forward));
  }

  #part(name: string) { return this.#parts.get(name)!; }
  get #trunk() { return this.#part(this.facts.bodies[0].name); }
  /** Only an animal on two legs can stand up straighter without lifting its front feet. */
  get canTilt() { return this.facts.legs.length === 2; }
  /** How far forward it reaches as it is drawn now. */
  get reach() {
    const spot = new Vector3();
    return Math.max(...this.facts.edge.map(({body, at}) => spot.fromArray(at).applyMatrix4(this.#part(body).matrixWorld).x));
  }

  #pose({tail, head, tilt}: Build) {
    this.#part(this.facts.tail).scale.set(1, 1, 1).setComponent(this.#along, Math.max(0.02, tail));
    this.#part(this.facts.head).scale.setScalar(head);
    // The body turns up around its hips. The legs turn back by as much, so the feet stay where they are.
    const trunk = this.#trunk, {position, turn} = this.#standing.get(trunk)!, legs = this.facts.legs.map(name => this.#part(name));
    const up = new Quaternion().setFromAxisAngle(LEFT, -tilt * Math.PI / 180), hips = new Vector3();
    for (const leg of legs) hips.addScaledVector(this.#standing.get(leg)!.position, 1 / legs.length);
    hips.applyQuaternion(turn);
    trunk.quaternion.copy(up).multiply(turn);
    trunk.position.copy(position).add(hips).sub(hips.clone().applyQuaternion(up));
    const back = turn.clone().invert().multiply(up.invert()).multiply(turn);
    for (const leg of legs) leg.quaternion.copy(back).multiply(this.#standing.get(leg)!.turn);
  }

  /** Finds the middle of all the weight, and how hard it is to turn the animal around the given spot on the ground. */
  #weigh({tail, head}: Build, pivot = 0) {
    this.root.updateMatrixWorld(true);
    const spot = new Vector3(), middle = this.middle.set(0, 0, 0);
    let mass = 0, inertia = 0;
    for (const {name, mass: own, centre} of this.facts.bodies) {
      // A longer tail weighs more in one direction, a bigger head in all three.
      const share = own * (this.#tail.has(name) ? tail : this.#head.has(name) ? head ** 3 : 1);
      spot.fromArray(centre).applyMatrix4(this.#part(name).matrixWorld);
      middle.addScaledVector(spot, share); mass += share; inertia += share * ((spot.x - pivot) ** 2 + spot.y ** 2);
    }
    middle.divideScalar(mass);
    return {mass, inertia};
  }

  #upright() { this.root.rotation.z = 0; this.root.position.set(0, 0, 0); }

  /** Says what a change does. The animal itself follows over the next moments, with advance. */
  set(build: Build): Result {
    const goal = this.#goal = {...build};
    this.#upright(); this.#pose(goal);
    // It can tilt up only until its tail touches the ground.
    while (goal.tilt > 0 && this.#tailIsUnderground()) { goal.tilt--; this.#pose(goal); }
    this.#weigh(goal);
    const behindToes = this.facts.feet.front - this.middle.x, aheadOfHeels = this.middle.x - this.facts.feet.back;
    this.#pose(this.#now); this.#topple(0);
    return {falls: behindToes < 0 ? 1 : aheadOfHeels < 0 ? -1 : 0, behindToes, aheadOfHeels, leans: goal.tilt < build.tilt};
  }

  #tailIsUnderground() {
    this.root.updateMatrixWorld(true);
    return this.facts.edge.some(({body, at}) => this.#tail.has(body) && new Vector3().fromArray(at).applyMatrix4(this.#part(body).matrixWorld).y < 0);
  }

  /** Moves the animal on. Answers whether it still moves. */
  advance(seconds: number): boolean {
    let changes = false;
    for (const key of ['tail', 'head', 'tilt'] as const) {
      const gap = this.#goal[key] - this.#now[key];
      if (!gap) continue;
      changes = true;
      this.#now[key] = Math.abs(gap) < 0.002 * Math.max(1, this.#goal[key]) ? this.#goal[key] : this.#now[key] + gap * (1 - Math.exp(-9 * seconds));
    }
    this.#pose(this.#now);
    return this.#topple(seconds) || changes;
  }

  /** Jumps to the end of all movement, for visitors who asked for less of it. */
  finish() {
    this.#now = {...this.#goal};
    for (let i = 0; i < 1200 && this.advance(1 / 60); i++);
  }

  /** Turns the whole animal, as stiff as a statue, over its toes or its heels. */
  #topple(seconds: number): boolean {
    const {back, front} = this.facts.feet, before = this.fallen;
    this.#upright();
    let {mass} = this.#weigh(this.#now);
    const falls = this.middle.x > front ? 1 : this.middle.x < back ? -1 : 0, way = Math.sign(this.fallen) || falls;
    const pivot = way > 0 ? front : back;
    let moving = false;
    if (falls && way === falls) {
      let inertia;
      ({mass, inertia} = this.#weigh(this.#now, pivot));
      const ahead = this.middle.x - pivot, lever = ahead * Math.cos(before) + this.middle.y * Math.sin(before);
      this.#speed += (GRAVITY * mass * lever / inertia) * seconds;
      this.fallen += this.#speed * seconds;
      // It stops when the first spot that sticks out meets the ground.
      let lowest = Math.PI;
      const spot = new Vector3();
      for (const {body, at} of this.facts.edge) {
        spot.fromArray(at).applyMatrix4(this.#part(body).matrixWorld);
        const reach = (spot.x - pivot) * falls;
        if (reach > 0) lowest = Math.min(lowest, Math.atan2(Math.max(0, spot.y), reach));
      }
      if (Math.abs(this.fallen) >= lowest) {
        this.fallen = lowest * falls; this.#speed *= this.down ? 0 : -0.18; this.down = true; // One small bounce.
      }
      moving = this.#speed !== 0 || this.fallen !== before;
    } else {
      // Its weight is above its feet again, so it stands up.
      this.#speed = 0; this.down = false;
      this.fallen = Math.abs(before) < 0.002 ? 0 : before * Math.exp(-3.2 * seconds);
      moving = this.fallen !== before;
    }
    this.root.rotation.z = -this.fallen;
    this.root.position.set(pivot - pivot * Math.cos(this.fallen), pivot * Math.sin(this.fallen), 0);
    this.#weigh(this.#now);
    return moving;
  }
}
