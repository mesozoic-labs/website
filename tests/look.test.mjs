// Whether the camera ever gets into an animal, and whether visitors who come close see its head: npm test
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';
import {PerspectiveCamera} from 'three';
import {makeLook} from '../src/look.ts';

globalThis.matchMedia = () => ({matches: false}); // src/look.ts expects a browser.
globalThis.document = {documentElement: {toggleAttribute() {}}};
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const animals = readdirSync('walkers').map(id => ({id, about: read(`walkers/${id}/about.json`), measured: read(`walkers/${id}/measured.json`)})).filter(({about}) => about.kind === 'animal');

for (const {id, about, measured} of animals) for (const [name, shape] of [['wide', 16 / 9], ['tall', .46]]) test(`${id}, ${name} window: the camera stays outside, and near by it looks at the head`, () => {
  const {ground: {water, high: ground}} = read(`places/${about.place}/place.json`), camera = new PerspectiveCamera(30, shape), look = makeLook({addEventListener() {}}, camera, () => {});
  const {back, front, low, high, side} = measured.reach, {ahead, up} = measured.head;
  look.show({about, measured}, water > 0 ? ground : 0);
  for (let pitch = -100; pitch <= 100; pitch += 10) for (let yaw = 0; yaw < 360; yaw += 10) for (let closer = -4; closer <= 12; closer++) {
    look.reset(); look.turn(yaw, pitch); look.zoom(1.2 ** closer); look.aim(0);
    const {x, y, z} = camera.position;
    assert.ok(x < back || x > front || y < low || y > high || Math.abs(z) > side, `turned by ${yaw} and ${pitch} degrees and ${(1.2 ** closer).toFixed(1)} times closer, it stands in the animal`);
  }
  look.reset(); look.zoom(99); look.aim(0);
  assert.ok(Math.hypot(look.spot.x - ahead, look.spot.y - up) < 1e-6, 'near by it looks past the head');
});

test('upright tablets see just as much of the width as the tall picture shows, so nothing moves when the 3D view takes its place', () => {
  const [{about, measured}] = animals, [first, ...others] = [.62, .7, .75, .83].map(shape => {
    const camera = new PerspectiveCamera(30, shape), look = makeLook({addEventListener() {}}, camera, () => {});
    look.show({about, measured}); look.aim(0);
    return [...camera.position, camera.projectionMatrix.elements[0]];
  });
  for (const other of others) for (const [k, value] of other.entries()) assert.ok(Math.abs(value - first[k]) < 1e-6);
});
