// Whether the robot ever appears or vanishes in sight, and how much of the time one sees it: npm test
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {Matrix4, PerspectiveCamera, Vector3} from 'three';
import {Lane} from '../src/lane.ts';
import {toSun} from '../src/light.ts';
import {makeLook} from '../src/look.ts';

let low = false; // Whether the window is as low as a phone held sideways. Then the animal walks to the right of the middle.
globalThis.matchMedia = words => ({matches: low && words.includes('height')}); // src/look.ts expects a browser.
globalThis.document = {documentElement: {toggleAttribute() {}}};
const read = path => JSON.parse(readFileSync(path, 'utf8')),
  speed = ({walk}) => walk.length / walk.seconds;
const walkers = readdirSync('walkers').map(id => ({
  id,
  about: read(`walkers/${id}/about.json`),
  measured: read(`walkers/${id}/measured.json`),
}));
const robot = walkers.find(({about}) => about.kind === 'robot').measured;
const animals = walkers
  .filter(({about}) => about.kind === 'animal')
  .map(animal => ({...animal, place: read(`places/${animal.about.place}/place.json`)}))
  .filter(({place, about}) => place.ground.water <= 0 && !about.flightHeight);

const MINUTES = 8,
  WIDE = 16 / 9,
  PHONE = 0.46;
/** What visitors do: the shape of their window, what they do once at the beginning, and what they do again and again after so many seconds. */
const visitors = {
  'the first view': {shape: WIDE},
  'the first view on a phone': {shape: PHONE},
  'the first view on a phone held sideways': {shape: 2.16, sideways: true},
  'from its right': {shape: WIDE, once: look => look.turn(-94)},
  'from behind': {shape: WIDE, once: look => look.turn(133)},
  'from ahead': {shape: PHONE, once: look => look.turn(-30)},
  'from above': {shape: WIDE, once: look => look.turn(20, 60)},
  'from close by': {shape: 1, once: look => look.zoom(9)},
  'from far away': {shape: WIDE, once: look => look.zoom(0.1)},
  'turning on and on': {shape: WIDE, each: 0.1, does: look => look.turn(1.2)},
  'to and fro': {shape: WIDE, each: 5, does: (look, count) => look.turn(count % 2 ? 160 : -160)},
  'closer and away': {shape: 1, each: 4, does: (look, count) => look.zoom(count % 2 ? 5 : 0.2)},
  'looking behind it now and then': {shape: WIDE, each: 47, does: (look, count) => look.turn(count % 2 ? 140 : -140)},
  'as they like': {
    shape: WIDE,
    each: 1.7,
    does: (look, count, random) => {
      const what = Math.floor(5 * random());
      if (what === 0) look.turn(240 * random() - 120, 60 * random() - 30);
      else if (what === 1) look.zoom(4 ** (2 * random() - 1));
      else if (what === 2) look.reset();
      return what === 3; // Pause, or go on.
    },
  },
};
/** Numbers by chance, but the same ones in every run. */
const chance = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

/** What the camera does with every place. */
const seen = camera => new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;

/** Plays the walk as src/view.ts does, and gives every picture: where the robot and its first print are, and where the camera stands. */
function* play({about, measured, place}, {shape, sideways = false, once, each = Infinity, does}) {
  low = sideways;
  const camera = new PerspectiveCamera(30, shape, 0.1, 420),
    look = makeLook({addEventListener() {}}, camera, () => {}),
    lane = new Lane(),
    random = chance(7),
    sun = toSun(place.light);
  look.show({about, measured}, place.ground);
  look.aim(0);
  lane.begin(measured.size, robot.size, place, sun);
  lane.enter(seen(camera), camera.position);
  once?.(look);
  let walked = 0,
    count = 0,
    paused = false;
  for (let time = 0, past; time < 60 * MINUTES; time += past) {
    past = 1 / 60 + 0.08 * random() ** 6; // Some pictures take longer.
    if (time > each * (count + 1) && does(look, ++count, random)) paused = !paused;
    look.aim(past);
    const picture = new Matrix4().fromArray(seen(camera)),
      eye = camera.position.clone();
    if (!paused) {
      walked += past * speed(measured);
      lane.go(past * (speed(robot) - speed(measured)), past, walked, lane.seen(picture.elements, eye));
    }
    yield {x: lane.x, z: lane.z, first: lane.since - walked, past, picture, eye, place, sun};
  }
}

const spot = new Vector3();
/** Whether one sees this place: it lies in the picture, and the mist hides less than 97 % of it. This is worked out like in src/air.ts, not like in src/lane.ts. */
function shows(x, y, z, {picture, eye, place: {air}}) {
  const rise = (y - eye.y) / air.top,
    distance = spot.set(x, y, z).distanceTo(eye),
    far = distance * Math.exp(-eye.y / air.top) * (Math.abs(rise) < 0.001 ? 1 : (1 - Math.exp(-rise)) / rise);
  const {x: u, y: v, z: w} = spot.applyMatrix4(picture),
    mist = Math.max(0, far - air.clear) / air.thick;
  const t = Math.max(0, Math.min(1, (distance - 90) / 28)),
    clear = Math.min(1 - t * t * (3 - 2 * t), Math.exp(-(mist ** (air.curve ?? 2))));
  return Math.abs(u) < 1 && Math.abs(v) < 1 && Math.abs(w) < 1 && clear > 0.03;
}
/** Points all over the box around the robot. */
const {back, front, height, side} = robot.size,
  body = [];
for (let i = 0; i <= 8; i++)
  for (let j = 0; j <= 4; j++)
    for (const k of [-1, 0, 1]) body.push([back + (i / 8) * (front - back), (j / 4) * height, k * side]);
/** Whether one sees anything of the robot at x: itself, its mirror image in a puddle, or its shadow. */
const showsRobot = (x, now) =>
  body.some(
    ([ahead, up, right]) =>
      shows(x + ahead, up, now.z + right, now) ||
      (now.place.ground.water > now.place.ground.low &&
        shows(x + ahead, 2 * now.place.ground.water - up, now.z + right, now)) ||
      shows(x + ahead - (now.sun.x / now.sun.y) * up, 0, now.z + right - (now.sun.z / now.sun.y) * up, now),
  );
/** Whether one sees any of the prints between two places on its lane. */
function showsPrints(from, to, now) {
  for (let x = to; x > Math.max(from, -200); x -= 0.3)
    if (shows(x, 0, now.z - 0.15, now) || shows(x, 0, now.z + 0.15, now)) return true;
  return false;
}

for (const animal of animals)
  for (const [name, visitor] of Object.entries(visitors))
    test(`${animal.id}, ${name}: the robot never appears or vanishes in sight`, t => {
      let last = null,
        moved = 0,
        all = 0,
        inView = 0;
      for (const now of play(animal, visitor)) {
        all += now.past;
        if (shows(now.x, 0.6 * height, now.z, now)) inView += now.past; // The middle of its trunk.
        if (last && Math.abs(now.x - last.x) > 0.35) {
          moved++;
          const gone = {...now, x: last.x};
          for (const picture of [last, gone]) {
            assert.ok(!showsRobot(last.x, picture), `it vanishes in sight at ${last.x.toFixed(1)} m`);
            assert.ok(!showsPrints(last.first, last.x, picture), 'its prints vanish in sight');
          }
          assert.ok(!showsRobot(now.x, now), `it appears in sight at ${now.x.toFixed(1)} m`);
          assert.ok(!showsPrints(now.first, now.x, now), 'prints appear in sight');
        }
        last = now;
      }
      t.diagnostic(
        `In view ${Math.round((100 * inView) / all)} % of the time, set ahead ${moved} times in ${MINUTES} minutes`,
      );
      if (name === 'the first view') assert.ok(inView > 0.5 * all, 'one does not see it most of the time');
    });

for (const {id, about, measured, place} of animals)
  test(`${id}: the whole robot is in the picture at first, in every window`, () => {
    for (const shape of [0.42, 0.46, 0.56, 0.62, 0.75, 1, 1.33, 1.55, 16 / 9, 2.16, 2.4]) {
      low = shape > 2; // A phone held sideways.
      const camera = new PerspectiveCamera(30, shape, 0.1, 420),
        look = makeLook({addEventListener() {}}, camera, () => {}),
        lane = new Lane();
      look.show({about, measured}, place.ground);
      look.aim(0);
      lane.begin(measured.size, robot.size, place, toSun(place.light));
      lane.enter(seen(camera), camera.position);
      const now = {picture: new Matrix4().fromArray(seen(camera)), eye: camera.position.clone(), place};
      for (const [ahead, up, right] of body)
        assert.ok(shows(lane.x + ahead, up, lane.z + right, now), `cut off in a window ${shape} times as wide as high`);
    }
  });
