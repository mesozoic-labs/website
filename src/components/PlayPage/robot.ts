// A robot that stands on its own and takes pushes, with the physics program MuJoCo. Nothing here draws, so that tests
// can push a robot too. It works with any robot whose motors hold its standing pose. MuJoCo's frame: x forward, y to
// its left, z up; metres, kilograms, newtons and seconds.
import type {MainModule, MjData, MjModel} from '@mujoco/mujoco';

export type Way = 'side' | 'behind' | 'touch';
export interface Push {newtons: number; way: Way}
/** How a push ended, and how far the robot slid over the ground, in metres. */
export interface Outcome extends Push {fell: boolean; slid: number}

/** The pushes to choose from, in newtons. The first, 1.3 times its weight, should tip it over from the side but not from behind. */
export function pushesFor(mass: number) {
  const weight = GRAVITY * mass, step = weight < 50 ? 1 : 10, round = (newtons: number) => Math.round(newtons / step) * step;
  return {first: round(1.3 * weight), least: round(weight / 4), most: round(2 * weight), step};
}

export const GRAVITY = 9.81;
const PUSH_SECONDS = 0.1;
const CHECK = 0.02; // How often it looks whether the robot fell, in seconds.
const DEGREE = Math.PI / 180;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export class Robot {
  readonly model: MjModel;
  readonly data: MjData;
  readonly mass: number;
  /** The body that everything else hangs on. */
  readonly trunk: number;
  /** How far apart its feet stand, from the middle of one to the middle of another. */
  readonly stance: {length: number; width: number};
  /** The push it still has to survive, and how the last one ended. */
  watching: Push | null = null;
  outcome: Outcome | null = null;
  fallen = false;
  time = 0;
  #mj: MainModule;
  #step: number;
  #free: number;
  #steps = 0;
  #floor: number;
  #feet = new Set<number>();
  #height = 0;
  #hold: Float64Array;
  #motors: {gain: Float64Array; bias: Float64Array};
  #neck: ({joint: number; at: number; rest: number; body: number; now: number; goal: number} | null)[];
  #force: {body: number; push: number[]; point: number[] | null; until: number} | null = null;
  #left = 0;
  #down = 0;
  #still = 0;
  #judge = 0;
  #start = [0, 0];
  #ahead = 0;
  #offAt = Infinity;

  constructor(mj: MainModule, xml: string) {
    const model = mj.MjModel.from_xml_string(xml), data = new mj.MjData(model);
    this.#mj = mj; this.model = model; this.data = data; this.#step = model.opt.timestep;
    this.mass = model.body_mass.reduce((sum: number, mass: number) => sum + mass, 0);
    const free = Array.from(model.jnt_type as Int32Array).indexOf(mj.mjtJoint.mjJNT_FREE.value);
    this.#floor = Array.from({length: model.ngeom}, (_, i) => i)
      .findIndex(i => model.geom_bodyid[i] === 0 && model.geom_type[i] === mj.mjtGeom.mjGEOM_PLANE.value);
    if (free < 0 || this.#floor < 0) throw new Error('The model needs a robot that can move freely (a freejoint) and a flat floor (a plane).');
    this.trunk = model.jnt_bodyid[free]; this.#free = model.jnt_qposadr[free];
    this.#motors = {gain: Float64Array.from(model.actuator_gainprm), bias: Float64Array.from(model.actuator_biasprm)};
    this.#neck = ['neck_yaw', 'neck_pitch'].map(name => {
      const joint = Array.from({length: model.njnt}, (_, i) => i).findIndex(i => model.jnt(i).name === name);
      if (joint < 0 || !model.jnt_stiffness[joint]) return null;
      const at = model.jnt_qposadr[joint];
      return {joint, at, rest: model.qpos_spring[at], body: model.jnt_bodyid[joint], now: 0, goal: 0};
    });
    this.#hold = this.#targets();
    this.reset();
    this.#ahead = this.heading;
    // Its feet are whatever touches the floor once it stands.
    this.advance(0.5);
    this.#feet = this.#touching(); this.#height = data.xpos[3 * this.trunk + 2];
    const spread = (axis: number) => {
      const places = [...this.#feet].map(foot => data.geom_xpos[3 * foot + axis]);
      return Math.max(...places) - Math.min(...places);
    };
    this.stance = {length: spread(0), width: spread(1)};
    this.reset();
  }

  /** What the motors aim for: the targets of the standing pose, or the angles of that pose if the file names no targets. */
  #targets() {
    const {model} = this, targets = new Float64Array(model.nu);
    if (!model.nkey) return targets;
    const named = Float64Array.from(model.key_ctrl.subarray(0, model.nu));
    if (named.some(value => value !== 0)) return named;
    const biases = model.actuator_biasprm.length / Math.max(1, model.nu);
    return targets.map((_, i) => (model.actuator_biasprm[i * biases + 1] ? model.key_qpos[model.jnt_qposadr[model.actuator_trnid[2 * i]]] * model.actuator_gear[6 * i] : 0));
  }

  /** Puts it back on its feet: at its start, or where it is now and facing the same way. */
  reset(here = false) {
    const {model, data} = this, at = this.#free, place = this.place, turn = (this.heading - this.#ahead) / 2;
    if (model.nkey) this.#mj.mj_resetDataKeyframe(model, data, 0); else this.#mj.mj_resetData(model, data);
    if (here) {
      const [w, x, y, z] = data.qpos.subarray(at + 3, at + 7), cos = Math.cos(turn), sin = Math.sin(turn);
      data.qpos.set([...place, data.qpos[at + 2], cos * w - sin * z, cos * x - sin * y, cos * y + sin * x, cos * z + sin * w], at);
    }
    for (const joint of this.#neck) if (joint) { model.qpos_spring[joint.at] = joint.rest; joint.now = joint.goal = 0; }
    model.actuator_gainprm.set(this.#motors.gain); model.actuator_biasprm.set(this.#motors.bias);
    data.ctrl.set(this.#hold);
    this.#mj.mj_forward(model, data);
    this.watching = this.outcome = this.#force = null; this.fallen = false;
    this.#left = this.#down = this.#still = 0; this.#offAt = Infinity;
  }

  /** Where it stands, seen from above. */
  get place() { return [this.data.xpos[3 * this.trunk], this.data.xpos[3 * this.trunk + 1]]; }
  get height() { return this.data.xpos[3 * this.trunk + 2]; }
  /** Degrees between the trunk and upright. */
  get tilt() { return Math.acos(clamp(this.data.xmat[9 * this.trunk + 8], -1, 1)) / DEGREE; }
  /** The direction it faces, in radians. */
  get heading() { return Math.atan2(this.data.xmat[9 * this.trunk + 3], this.data.xmat[9 * this.trunk]); }
  /** Whether it has come to rest. Then nothing needs to be calculated or drawn until something happens. */
  get resting() {
    return this.#still > 0.6 && !this.watching && !this.#force && (this.fallen || this.#neck.every(joint => !joint || Math.abs(joint.goal - joint.now) < 0.004));
  }

  /** The direction of the push that acts now, along the floor. */
  get pushing() { return this.#force?.push.slice(0, 2) ?? null; }

  /** A push of a tenth of a second against its trunk, or against the spot that a finger touched. */
  push(newtons: number, way: Way, touch?: {body: number; point: number[]; direction: number[]}) {
    // Every push meets a robot that stands still. Otherwise the page would blame it for a fall that began with the push before.
    if (this.fallen || this.watching || this.tilt > 2) this.reset(!this.fallen);
    const angle = this.heading + (way === 'side' ? Math.PI / 2 : 0);
    const [x, y] = touch?.direction ?? [Math.cos(angle), Math.sin(angle)];
    this.data.xfrc_applied.fill(0);
    this.#force = {body: touch?.body ?? this.trunk, push: [x * newtons, y * newtons, 0], point: touch?.point ?? null, until: this.time + PUSH_SECONDS};
    this.watching = {newtons, way}; this.outcome = null;
    this.#judge = this.time + 2; this.#still = 0; this.#start = this.place;
  }

  /** Turns its head toward a spot, or straight ahead. In this simulation the neck is a spring, so its rest angle moves. */
  face(spot: number[] | null) {
    const [yaw, pitch] = this.#neck;
    if (!yaw || !pitch) return;
    let side = 0, up = 0;
    if (spot && !this.fallen && !this.watching) {
      const [x, y, z] = [0, 1, 2].map(axis => spot[axis] - this.data.xpos[3 * yaw.body + axis]), angle = Math.atan2(y, x) - this.heading;
      side = Math.atan2(Math.sin(angle), Math.cos(angle)); up = Math.atan2(z, Math.hypot(x, y));
      if (Math.abs(side) > 2.4) side = up = 0; // Not at someone right behind it.
    }
    const range = ({joint}: {joint: number}) => Array.from(this.model.jnt_range.subarray(2 * joint, 2 * joint + 2) as Float64Array, value => 0.85 * value);
    const [right, left] = range(yaw), [back, down] = range(pitch);
    yaw.goal = clamp(side, right, left); pitch.goal = clamp(-up, Math.max(back, -0.21), Math.min(down, 0.1));
  }

  /** Moves the simulation on by the given time. */
  advance(seconds: number) {
    const checks = Math.max(1, Math.round(CHECK / this.#step));
    for (this.#left += seconds; this.#left >= this.#step; this.#left -= this.#step) {
      if (this.#force) this.#press();
      this.#mj.mj_step(this.model, this.data);
      this.time += this.#step;
      if (++this.#steps % checks === 0) this.#check();
    }
  }

  #check() {
    const {model, data} = this;
    for (const joint of this.#neck) if (joint) {
      joint.now += (joint.goal - joint.now) * (1 - Math.exp(-4 * CHECK)); model.qpos_spring[joint.at] = joint.rest + joint.now;
    }
    let fastest = 0;
    for (const speed of data.qvel) fastest = Math.max(fastest, Math.abs(speed));
    this.#still = fastest < 0.02 ? this.#still + CHECK : 0;
    if (!this.fallen && this.#fell()) { this.fallen = true; this.#offAt = this.time + 0.25; }
    if (this.time >= this.#offAt) {
      // After a fall the motors go off. Its legs only feel the friction of their gears.
      model.actuator_gainprm.fill(0); model.actuator_biasprm.fill(0); this.#offAt = Infinity;
    }
    if (this.watching && (this.fallen || this.time > this.#judge && (this.tilt < 12 || this.time > this.#judge + 3))) {
      const [x, y] = this.place;
      this.outcome = {...this.watching, fell: this.fallen, slid: Math.hypot(x - this.#start[0], y - this.#start[1])}; this.watching = null;
    }
  }

  #press() {
    const {body, push, point, until} = this.#force!, forces = this.data.xfrc_applied, k = 6 * body;
    if (this.time >= until) { forces.fill(0); this.#force = null; return; }
    forces.set(push, k);
    if (!point) return;
    // Away from the middle of the part, a push turns it too.
    const [x, y, z] = point.map((value, axis) => value - this.data.xipos[3 * body + axis]);
    forces.set([y * push[2] - z * push[1], z * push[0] - x * push[2], x * push[1] - y * push[0]], k + 3);
  }

  /** Down for good: tipped far over, or for over a second too low or lying on more than its feet. */
  #fell() {
    if (!Number.isFinite(this.height) || this.tilt > 60) return true;
    if (!this.#feet.size) return false; // It is still finding its feet.
    const lies = this.height < 0.6 * this.#height || [...this.#touching()].some(part => !this.#feet.has(part));
    this.#down = lies ? this.#down + CHECK : 0;
    return this.#down > 1.2;
  }

  /** The parts that touch the floor now. */
  #touching() {
    const contacts = this.data.contact, parts = new Set<number>();
    for (let i = 0; i < contacts.size(); i++) {
      const contact = contacts.get(i)!, {geom1, geom2} = contact;
      if (geom1 === this.#floor || geom2 === this.#floor) parts.add(geom1 === this.#floor ? geom2 : geom1);
      contact.delete();
    }
    contacts.delete();
    return parts;
  }

  dispose() { this.data.delete(); this.model.delete(); }
}
