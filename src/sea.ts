// The sea: its floor, and the flecks that float in every water. Slow swimming shows because both pass by.
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Points,
  PointsMaterial,
  RepeatWrapping,
  TextureLoader,
  type WebGLRenderer,
} from 'three';
import {inAir, net} from './air';
import type {Around} from './around';
import {makeGround} from './ground';
import type {PlaceEntry} from './places';
import type {Prints} from './prints';

/** Flecks that sink slowly. They fill a box around the animal, and whatever leaves it on one side comes back on the other. */
function makeFlecks({many, box, size}: {many: number; box: number; size: number}) {
  const places = new Float32Array(3 * many),
    shape = new BufferGeometry();
  // The same numbers on every visit: each step of this rule leads to a place as far as possible from the ones before.
  for (let k = 0; k < many; k++)
    for (let n = 0; n < 3; n++) places[3 * k + n] = (0.5 + (k + 1) * [0.8191725134, 0.6710436067, 0.5497004779][n]) % 1;
  shape.setAttribute('position', new BufferAttribute(places, 3));
  const moving = {walked: {value: 0}, seconds: {value: 0}},
    material = inAir(
      new PointsMaterial({size, transparent: true, depthWrite: false, color: '#b9d2d6', opacity: 0.75}),
      shader => {
        Object.assign(shader.uniforms, moving);
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float walked, seconds; varying float vFaint;')
          .replace(
            '#include <begin_vertex>',
            `
const float BOX = ${box.toFixed(3)};
float own = fract(position.x * 71.3 + position.y * 37.7);
vec3 drift = vec3(-walked, -seconds * BOX * .0011 * (.5 + own), 0.) + BOX * .004 * sin(seconds * .21 * vec3(1., .8, 1.1) + own * 40.);
vec3 transformed = (fract(position + drift / BOX) - .5) * BOX;
vFaint = (1. - smoothstep(.38, .5, max(max(abs(transformed.x), abs(transformed.y)), abs(transformed.z)) / BOX)) * (.25 + .75 * own * own);`,
          )
          // three.js forgets how narrow the view is.
          .replace('gl_PointSize = size;', 'gl_PointSize = size * (.4 + own * own) * projectionMatrix[1][1];')
          // What is smaller than a pixel gets fainter instead, or it would flicker.
          .replace(
            '#include <fog_vertex>',
            '#include <fog_vertex>\nvFaint *= min(1., gl_PointSize * gl_PointSize / 6.); gl_PointSize = clamp(gl_PointSize, 2.4, 40.);',
          );
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying float vFaint;')
          .replace(
            '#include <map_particle_fragment>',
            'diffuseColor.a *= vFaint * (1. - smoothstep(.25, 1., length(gl_PointCoord - .5) * 2.));',
          );
      },
    );
  const points = new Points(shape, material);
  points.frustumCulled = false;
  return {points, moving};
}

export async function makeSea(renderer: WebGLRenderer, entry: PlaceEntry, prints: Prints): Promise<Around> {
  // Its floor is ground like any other, only that no puddles stand on it.
  const {place} = entry,
    bright = place.light.net ?? 0;
  const [floor, picture] = await Promise.all([
    makeGround(renderer, {...entry, place: {...place, ground: {...place.ground, water: -1e4}}}, prints),
    bright ? new TextureLoader().loadAsync(entry.file('net.webp')) : null,
  ]);
  if (picture) picture.wrapS = picture.wrapT = RepeatWrapping;
  const flecks = makeFlecks(place.flecks ?? {many: 0, box: 1, size: 0});
  return {
    group: new Group().add(floor.group, flecks.points),
    at(metres, balls) {
      flecks.moving.walked.value = metres;
      floor.at(metres, balls);
    },
    seen(_camera, _spot, seconds) {
      flecks.moving.seconds.value = seconds;
      net.picture.value = picture;
      net.bright.value = bright;
      net.at.value.set(flecks.moving.walked.value, 0, seconds);
    },
    dispose() {
      net.bright.value = 0;
      net.picture.value = null;
      picture?.dispose();
      floor.dispose();
      flecks.points.geometry.dispose();
      flecks.points.material.dispose();
    },
  };
}
