// Whether the camera ever gets into an animal, whether visitors who come close see its head, and whether it moves smoothly: npm test
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {PerspectiveCamera} from 'three';
import {makeLook} from '../src/look.ts';

globalThis.matchMedia = () => ({matches: false}); // src/look.ts expects a browser.
globalThis.document = {documentElement: {toggleAttribute() {}}};
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const animals = readdirSync('walkers')
  .map(id => ({id, about: read(`walkers/${id}/about.json`), measured: read(`walkers/${id}/measured.json`)}))
  .filter(({about}) => about.kind === 'animal');

for (const {id, about, measured} of animals)
  for (const [name, shape] of [
    ['wide', 16 / 9],
    ['tall', 0.46],
  ])
    test(`${id}, ${name} window: the camera stays outside, and near by it looks at the head`, () => {
      const {ground} = read(`places/${about.place}/place.json`),
        camera = new PerspectiveCamera(30, shape),
        look = makeLook({addEventListener() {}}, camera, () => {});
      const {back, front, low, high, side} = measured.reach,
        {ahead, up} = measured.head;
      look.show({about, measured}, ground);
      for (let pitch = -100; pitch <= 100; pitch += 10)
        for (let yaw = 0; yaw < 360; yaw += 10)
          for (let closer = -4; closer <= 12; closer++) {
            look.reset();
            look.turn(yaw, pitch);
            look.zoom(1.2 ** closer);
            look.aim(Infinity);
            const {x, y, z} = camera.position;
            assert.ok(
              x < back || x > front || y < low || y > high || Math.abs(z) > side,
              `turned by ${yaw} and ${pitch} degrees and ${(1.2 ** closer).toFixed(1)} times closer, it stands in the animal`,
            );
          }
      look.reset();
      look.zoom(99);
      look.aim(Infinity);
      assert.ok(Math.hypot(look.spot.x - ahead, look.spot.y - up) < 1e-6, 'near by it looks past the head');
    });

test('a glider can be seen from below without going through the ground', () => {
  const glider = animals.find(({about}) => about.flightHeight),
    {ground} = read(`places/${glider.about.place}/place.json`),
    camera = new PerspectiveCamera(30, 16 / 9),
    look = makeLook({addEventListener() {}}, camera, () => {});
  look.show(glider, ground);
  look.turn(0, -90);
  look.aim(Infinity);
  assert.ok(camera.position.y < glider.measured.reach.low - 1);
  look.zoom(0.1);
  look.aim(Infinity);
  assert.ok(camera.position.y > 0);
});

test('a turn goes on smoothly when the window or the sharpness changes', () => {
  const [{about, measured}] = animals,
    camera = new PerspectiveCamera(30, 16 / 9),
    look = makeLook({addEventListener() {}}, camera, () => {});
  look.show({about, measured});
  look.turn(90);
  look.aim(0.05);
  const before = camera.position.clone();
  look.fit();
  look.aim(0);
  assert.ok(camera.position.distanceTo(before) < 1e-6, 'it jumps');
  look.aim(Infinity);
  assert.ok(camera.position.distanceTo(before) > before.length() / 2, 'it stops');
});

test('two fingers on a Mac’s trackpad bring the animal closer in Safari, too, and leave the page as large as it is', () => {
  const [{about, measured}] = animals,
    canvas = new EventTarget(),
    [safari, other] = [canvas, {addEventListener() {}}].map(canvas => {
      const camera = new PerspectiveCamera(30, 16 / 9),
        look = makeLook(canvas, camera, () => {});
      look.show({about, measured});
      return {camera, look};
    });
  for (const [type, scale] of [
    ['gesturestart', 1],
    ['gesturechange', 1.3],
    ['gesturechange', 1.5],
    ['gesturestart', 1],
    ['gesturechange', 1.2],
  ]) {
    const event = Object.assign(new Event(type, {cancelable: true}), {scale});
    canvas.dispatchEvent(event);
    assert.ok(event.defaultPrevented, 'the page grows');
  }
  other.look.zoom(1.5 * 1.2);
  for (const {look} of [safari, other]) look.aim(Infinity);
  assert.ok(safari.camera.position.distanceTo(other.camera.position) < 1e-6);
});

test('upright tablets see just as much of the width as the tall picture shows, so nothing moves when the 3D view takes its place', () => {
  const [{about, measured}] = animals,
    [first, ...others] = [0.62, 0.7, 0.75, 0.83].map(shape => {
      const camera = new PerspectiveCamera(30, shape),
        look = makeLook({addEventListener() {}}, camera, () => {});
      look.show({about, measured});
      look.aim(0);
      return [...camera.position, camera.projectionMatrix.elements[0]];
    });
  for (const other of others) for (const [k, value] of other.entries()) assert.ok(Math.abs(value - first[k]) < 1e-6);
});

test('zooming out on a phone keeps both riverbanks below the view of the feet', () => {
  // A large animal lets the orbit reach beyond both banks.
  const animal = animals.find(({id}) => id === 'tyrannosaurus_rex'),
    {ground} = read('places/dry_river/place.json'),
    camera = new PerspectiveCamera(30, 390 / 844),
    look = makeLook({addEventListener() {}}, camera, () => {});
  look.show(animal, ground);
  look.aim(0);
  const first = camera.position.clone();
  for (const [from, to] of ground.banks.between) {
    const edge = from > 0 ? from : to;
    look.reset();
    look.zoom(0.1);
    look.turn(-Math.sign(edge) * 90 - animal.about.tall.yaw, -90);
    look.aim(Infinity);
    const {y, z} = camera.position;
    assert.ok(z / edge > 1, 'the test orbit must extend beyond this bank');
    assert.ok((y * edge) / z > ground.high, 'the bank obscures the animal');
  }
  look.show(animal, read(`places/${animal.about.place}/place.json`).ground);
  look.aim(0);
  assert.ok(camera.position.distanceTo(first) < 1e-6, 'the river changed the first view');
  look.turn(-120, -8);
  look.zoom(0.1);
  look.aim(Infinity);
  assert.ok(camera.position.y < ground.high, 'the camera still avoids banks after leaving the river');
});
