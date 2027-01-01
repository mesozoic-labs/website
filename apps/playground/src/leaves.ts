// Fallen leaves that stand up from the mud a little. From the side one sees each as a short dash with its shadow,
// where the flat ones in the picture of the ground are too thin to be seen.
import {
  BufferAttribute,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshLambertMaterial,
  Vector2,
  Vector3,
  type IUniform,
} from 'three';
import {inAir} from './air';

/** They lie in a square of so many cells along each side. In each cell, as wide as the gaps of the finest net, lie so many. */
const CELLS = 32,
  EACH = 3;
/** How far ahead of the camera the middle of the square is at most, in metres. */
const AHEAD = 13;

/** `browns` are the colors of the leaves, `shared` declares what the ground's own program knows: its numbers, pictures and prints. */
export function makeLeaves(browns: string[], cell: number, uniforms: Record<string, IUniform>, shared: string) {
  // One leaf: along, across, and 1 for the points of its shadow, which is drawn first. Its two halves meet at its rib. Both are a little
  // larger than what shows of them, for the program below gives them their round outlines.
  const points = [
    -0.1, 0, 1, 0.42, 1.25, 1, 1.1, 0, 1, 0.42, -1.25, 1, 0, 0, 0, 0.16, 0.8, 0, 0.66, 0.88, 0, 1, 0, 0, 0.66, -0.88, 0,
    0.16, -0.8, 0, 0.5, 0, 0,
  ];
  const faces = [0, 1, 2, 0, 2, 3, 4, 5, 10, 5, 6, 10, 6, 7, 10, 7, 8, 10, 8, 9, 10, 9, 4, 10];
  const shape = new InstancedBufferGeometry(),
    count = CELLS * CELLS * EACH;
  shape.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  shape.setIndex(faces);
  shape.setAttribute(
    'own',
    new InstancedBufferAttribute(
      Float32Array.from({length: 3 * count}, (_, k) => {
        const n = Math.floor(k / 3);
        return [n % CELLS, Math.floor(n / CELLS) % CELLS, Math.floor(n / CELLS / CELLS)][k % 3];
      }),
      3,
    ),
  );
  shape.instanceCount = count;

  const first = {value: new Vector2()},
    middle = {value: new Vector2()};
  const material = inAir(
    new MeshLambertMaterial({side: DoubleSide, flatShading: true, transparent: true, forceSinglePass: true}),
    shader => {
      Object.assign(shader.uniforms, uniforms, {first, middle, browns: {value: browns.map(brown => new Color(brown))}});
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
${shared}
const float CELL = ${cell.toFixed(4)}, HALF = ${((CELLS * cell) / 2).toFixed(4)};
attribute vec3 own;
uniform vec2 first, middle; uniform vec3 browns[${browns.length}], airSun;
varying vec4 vLeaf; varying vec2 vPlace; varying float vOpen;
vec4 chance(vec3 at) {
  vec4 p = fract(at.xyzx * vec4(.1031, .103, .0973, .1099));
  p += dot(p, p.wzxy + 33.33);
  return fract((p.xxyz + p.yzzw) * p.zywx);
}
float high(vec2 corner) { return max(WATER, mix(LOW, HIGH, textureLod(land, corner * CELL / WORLD + .5, 0.).r)); }`,
        )
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
        .replace(
          '#include <begin_vertex>',
          `
vec2 corner = first + own.xy, name = mod(corner, WORLD / CELL);
vec4 a = chance(vec3(name, own.z)), b = chance(vec3(name, own.z + 11.)), c = chance(vec3(name, own.z + 23.));
vec2 at = (corner + a.xy) * CELL;
vec4 lie = textureLod(land, at / WORLD + .5, 0.);
at.x -= walked;
vec2 off = abs(at - middle);
float size = step(a.z, lie.a * 1.3) * mix(.6, 1., smoothstep(a.z, a.z + .08, lie.a * 1.3)) * (1. - smoothstep(.8 * HALF, HALF, max(off.x, off.y)));
bool floats = mix(LOW, HIGH, lie.r) < WATER;
if (floats && b.w > .2) size = 0.;
vec3 transformed = vec3(0., -9., 0.);
vLeaf = vec4(0.); vPlace = vec2(0.); vOpen = 1.;
if (size > 0.) {
  float along = position.x - .5, across = position.y, turn = PI2 * a.w, reach = mix(.036, .094, b.x * b.x) * size * (1. - smoothstep(.002, .012, dented(at))), wide = reach * mix(.34, .56, b.y) * .5;
  // It is folded along its rib, curled along its length and leans to one side, but no part of it goes into the ground.
  float up = (floats ? .15 : 1.)
    * max(0., mix(-.2, .8, b.z) * abs(across) * wide + reach * (mix(-.1, .9, c.x * c.x) * along * along + (c.y - .5) * .3 * along) + (c.z - .5) * .7 * across * wide + .003);
  vec2 way = vec2(cos(turn), sin(turn)), to = way * along * reach + vec2(-way.y, way.x) * (across + (c.w - .5) * 1.6 * (.25 - along * along)) * wide;
  float shade = position.z;
  to -= shade * airSun.xz / max(airSun.y, .2) * (up + .002);
  // The surface of the finest net, exactly: a leaf must neither float nor sink.
  vec2 part = a.xy + to / CELL;
  vec3 plane = a.x + a.y < 1. ? vec3(high(corner), high(corner + vec2(1., 0.)), high(corner + vec2(0., 1.))) : vec3(high(corner + 1.), high(corner + vec2(0., 1.)), high(corner + vec2(1., 0.)));
  if (a.x + a.y >= 1.) part = 1. - part;
  transformed = vec3(at.x + to.x, plane.x + dot(part, plane.yz - plane.x) + .0015 + (1. - shade) * (up + .0015), at.y + to.y);
  vLeaf = vec4(browns[int(c.w * ${browns.length}.) % ${browns.length}] * mix(.55, 1.35, b.w), shade);
  vPlace = vec2(position.x, across);
  vOpen = open(transformed);
}
transformed -= modelMatrix[3].xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec4 vLeaf; varying vec2 vPlace; varying float vOpen;`,
        )
        .replace(
          '#include <map_fragment>',
          `
diffuseColor.rgb = vLeaf.a > .5 ? vec3(1.) : vLeaf.rgb * (1. + .35 * exp(-90. * vPlace.y * vPlace.y) - .25 * vPlace.y * vPlace.y);
// How far inside its outline this pixel lies. A leaf has a sharp edge with a tip, its shadow a soft one.
float at = pow(clamp(vPlace.x, 0., 1.), .8), within = .82 * pow(4. * at * (1. - at), .9) - abs(vPlace.y);
float covers = vLeaf.a > .5 ? smoothstep(0., .5, min((vPlace.x + .1) / .52, (1.1 - vPlace.x) / .68) - abs(vPlace.y) / 1.25) : clamp(within / fwidth(within) + .5, 0., 1.);
if (covers < .01) discard;`,
        )
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vOpen;')
        .replace(
          '#include <fog_fragment>',
          `
float hidden = airHides(vAir);
// Far away they are smaller than a pixel. There they fade a little, or they would sparkle as they pass.
float clear = 1. - .55 * smoothstep(8., 20., length(vAir));
if (vLeaf.a > .5) { // In the shade of the animal their own shadows are weak.
  float sunny = dot(reflectedLight.directDiffuse, vec3(1.)) / max(1e-4, dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(1.)));
  gl_FragColor = vec4(.07, .03, 0., covers * clear * (.16 + .95 * sunny) * (1. - hidden));
} else gl_FragColor = vec4(mix(gl_FragColor.rgb, airColor(normalize(vAir)), hidden), covers * clear);`,
        );
    },
  );

  const mesh = new Mesh(shape, material),
    ahead = new Vector3();
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.renderOrder = -1; // Before everything else that one sees through.
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    camera.getWorldDirection(ahead);
    const level = Math.hypot(ahead.x, ahead.z) || 1,
      far = Math.min(AHEAD, (camera.position.y * level) / Math.max(0.001, -ahead.y)) / level;
    middle.value.set(camera.position.x + ahead.x * far, camera.position.z + ahead.z * far);
    first.value
      .set(Math.floor((middle.value.x + uniforms.walked.value) / cell), Math.floor(middle.value.y / cell))
      .subScalar(CELLS / 2);
  };
  return {
    mesh,
    dispose() {
      shape.dispose();
      material.dispose();
    },
  };
}
