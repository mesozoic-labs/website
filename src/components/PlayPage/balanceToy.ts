// An animal that walks in, loses its tail and falls, if its balance point says so.
import * as THREE from 'three';
import {Animal, type BodyFacts} from './balance';
import {castShadows, fetchBytes, readModel, type Stage} from './stage';
import type {Build, Exhibit, Result, Toy} from './types';

/** Movement that starts by itself has to end within five seconds, or visitors would need a button to stop it. */
const ARRIVAL = 4.2, STOPPING = 0.9;
const GOOD = '#2f9e67', BAD = '#d4532b';

export interface BalanceToy extends Toy {
  readonly canTilt: boolean;
  /** Changes the animal. The first time, the answer comes once the animal has shown it. */
  set(build: Build): Promise<Result>;
}

export async function createBalanceToy(stage: Stage, exhibit: Exhibit, folder: string, signal: AbortSignal, tell: (part: number) => void): Promise<BalanceToy> {
  const [bytes, facts] = await Promise.all([
    fetchBytes(folder + 'model.glb', exhibit.sizes['model.glb'], signal, tell),
    fetch(folder + 'body.json', {signal}).then(answer => { if (!answer.ok) throw new Error(`body.json returned ${answer.status}`); return answer.json() as Promise<BodyFacts>; }),
  ]);
  const {scene: model, animations} = await readModel(bytes);
  signal.throwIfAborted();
  castShadows(model);
  const root = new THREE.Group(), animal = new Animal(root.add(model), facts), {size, feet, walk} = facts;
  stage.scene.add(root);

  // The person stands beside the tail, out of the way of a fall: in front of it, or behind it if they would hide it.
  const length = size.front - size.back, {person, ground} = stage;
  const place = feet.back - 0.28 * length;
  person.position.set(place, 0, (size.height < 1.7 ? -1 : 1) * (size.side + 0.6));

  // The dot is the balance point. Below it, a line leads down to the ground that the feet cover.
  const paint = () => new THREE.MeshBasicMaterial({color: GOOD, depthTest: false, transparent: true}), {height} = size;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.044 * height, 24, 18), paint());
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * height, 0.008 * height, 1, 10), paint());
  const spot = new THREE.Mesh(new THREE.CircleGeometry(0.042 * height, 28).rotateX(-Math.PI / 2), paint());
  const base = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({transparent: true, opacity: 0.55, depthWrite: false}));
  const marks = new THREE.Group().add(base, line, spot, ball);
  marks.children.forEach((mark, i) => { mark.renderOrder = 5 + i; });
  base.position.set((feet.back + feet.front) / 2, 0.005 * height, 0);
  base.scale.set(feet.front - feet.back, 1, 2 * feet.side);
  marks.visible = false;
  stage.scene.add(marks);
  function mark() {
    const {x, y, z} = animal.middle, inside = !animal.fallen && x <= feet.front && x >= feet.back;
    ball.position.set(x, y, z); line.position.set(x, y / 2, z); line.scale.y = Math.max(0.01, y); spot.position.set(x, 0.008 * height, z);
    for (const part of [ball, line, spot, base]) part.material.color.set(inside ? GOOD : BAD);
  }

  // It walks on the spot, and the world moves past it: the ground, and the person it stops beside.
  const mixer = new THREE.AnimationMixer(model), clip = animations.find(({name}) => name === 'walk');
  const action = clip && walk && !stage.calm.matches ? mixer.clipAction(clip).play() : null;
  let time = 0;
  const speed = walk ? walk.length / walk.seconds : 0;
  function arrive(seconds: number) {
    time = Math.min(ARRIVAL, time + seconds);
    const rest = ARRIVAL - time, slow = Math.min(1, rest / STOPPING);
    action!.setEffectiveWeight(slow);
    // Its speed fades with its steps, so the way it still has to go is the area under that fading line.
    const ahead = speed * (rest > STOPPING ? rest - STOPPING / 2 : rest * rest / (2 * STOPPING));
    person.position.x = place + ahead;
    ground.position.x = ahead % 4;
    if (rest) mixer.update(seconds); else mixer.stopAllAction();
    return rest > 0;
  }

  let begin: (() => void) | null = null, shown: (() => void) | null = null;
  function change(build: Build) {
    marks.visible = true;
    const result = animal.set(build);
    if (stage.calm.matches) animal.finish();
    return result;
  }
  // There is a little more room in front, for the fall.
  const centre = (size.front + size.back) / 2 + 0.05 * length, width = 1.2 * length;
  const toy: BalanceToy = {
    canTilt: animal.canTilt,
    set(build) {
      stage.wake();
      if (marks.visible) return Promise.resolve(change(build));
      // The tail comes off once the animal has stopped. While it walks, its balance point moves a little with every step.
      return new Promise(done => { begin = () => { const result = change(build); shown = () => done(result); }; });
    },
    advance(seconds) {
      // It hurries once a visitor waits for the answer.
      if (action && time < ARRIVAL && arrive(begin ? 3 * seconds : seconds)) return true;
      begin?.();
      begin = null;
      const moves = marks.visible && animal.advance(seconds);
      mark();
      // With a bigger head or its body tilted up, it falls farther forward than the view reaches. So the view moves along.
      stage.follow(Math.max(0, animal.reach - centre - 0.45 * width), 0);
      if (shown && (animal.down || !moves)) { shown(); shown = null; }
      return moves;
    },
    dispose() { mixer.stopAllAction(); },
  };
  // Beside a small animal, the person has to fit in as well, from head to foot, and the feet stay clear of the buttons at the
  // bottom.
  const [y, tall] = height < 1.7 ? [0.58, 2.32] : [0.48 * height, 1.3 * height];
  stage.show(toy, {yaw: 0, pitch: 4, x: centre, y, z: 0, width, height: tall, below: 0, middle: 0.48 * height});
  return toy;
}
