// The prints that a walker's feet leave in soft ground, worked out from its own model and its own walk:
//   node tools/soles.mjs triceratops_horridus tyrannosaurus_rex      writes walkers/<id>/soles.png and soles.json
// Run it again when model.glb or measured.json is new, or when "sinks" in about.json changes.
//
// The picture shows how deep each foot presses the ground, one foot below the other: ahead is to the right, the walker's right side is down.
// src/walkers.ts says what stands in soles.json, and src/prints.ts puts both together again.
import {readFileSync, statSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {crc32, deflateSync} from 'node:zlib';
import {AnimationMixer, Vector3} from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

/** How many moments of the walk are looked at, and how many dots long the picture of a foot is. */
const MOMENTS = 960,
  DOTS = 256;

// ---------- the walker and its walk ----------
globalThis.self = globalThis; // GLTFLoader expects a browser.
/** The shape of a walker at any moment. Its pictures are left out: a plugin of this name comes before the one that would load them. */
async function load(folder, seconds) {
  const bytes = readFileSync(`${folder}/model.glb`),
    loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  loader.register(() => ({name: 'EXT_texture_webp', loadTexture: async () => null}));
  const {scene, animations} = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  );
  const mixer = new AnimationMixer(scene),
    action = mixer.clipAction(animations[0]).play(),
    parts = [];
  scene.traverse(part => {
    if (part.isMesh) parts.push(part);
  });
  return {
    parts,
    pose(share) {
      action.time = (share % 1) * seconds;
      mixer.update(0);
      scene.updateMatrixWorld(true);
      for (const part of parts) part.skeleton?.update();
    },
  };
}

/** Follows every corner of the model that ever gets below the ground, and keeps the triangles around them. */
function follow({parts, pose}, sinks) {
  const spot = new Vector3(),
    corners = [],
    faces = [];
  const lowest = parts.map(part => new Float32Array(part.geometry.attributes.position.count).fill(Infinity));
  const place = (part, i) => part.getVertexPosition(i, spot).applyMatrix4(part.matrixWorld);
  for (let k = 0; k < 120; k++) {
    pose(k / 120);
    parts.forEach((part, p) => {
      for (let i = 0; i < lowest[p].length; i++) lowest[p][i] = Math.min(lowest[p][i], place(part, i).y);
    });
  }
  parts.forEach((part, p) => {
    const {index, attributes} = part.geometry,
      name = new Map(),
      count = index?.count ?? attributes.position.count;
    const call = i => {
      if (!name.has(i)) {
        name.set(i, corners.length);
        corners.push([part, i]);
      }
      return name.get(i);
    };
    for (let k = 0; k < count; k += 3) {
      const face = [k, k + 1, k + 2].map(q => (index ? index.getX(q) : q));
      if (Math.min(...face.map(i => lowest[p][i])) < sinks) faces.push(face.map(call));
    }
  });
  const path = Array.from({length: MOMENTS}, (_, m) => {
    pose(m / MOMENTS);
    const at = new Float32Array(corners.length * 3);
    corners.forEach(([part, i], c) => place(part, i).toArray(at, c * 3));
    return at;
  });
  return {faces, path, count: corners.length};
}

/** Sorts the corners into feet. Two that stay close together all the time belong to the same foot; different feet get far apart in every walk. */
function findFeet({faces, path, count}) {
  const times = path.filter((_, m) => m % (MOMENTS / 24) === 0),
    some = Array.from({length: Math.min(400, count)}, (_, k, all = Math.min(400, count)) =>
      Math.floor((k * count) / all),
    );
  const apart = (a, b) =>
    Math.max(...times.map(at => Math.hypot(at[a * 3] - at[b * 3], at[a * 3 + 2] - at[b * 3 + 2])));
  const travel = Math.max(
    ...some.map(c => {
      const ahead = times.map(at => at[c * 3]);
      return Math.max(...ahead) - Math.min(...ahead);
    }),
  );
  const chief = some.map((_, k) => k),
    top = k => {
      while (chief[k] !== k) k = chief[k];
      return k;
    };
  some.forEach((a, k) =>
    some.forEach((b, j) => {
      if (j > k && top(j) !== top(k) && apart(a, b) < travel / 4) chief[top(j)] = top(k);
    }),
  );
  const feet = new Map(),
    foot = new Map();
  for (const corner of faces.flat()) {
    if (foot.has(corner)) continue;
    const near = some.map((other, k) => [apart(corner, other), k]).sort((a, b) => a[0] - b[0])[0];
    foot.set(corner, top(near[1]));
  }
  for (const face of faces) {
    const one = foot.get(face[0]);
    if (!feet.has(one)) feet.set(one, []);
    feet.get(one).push(face);
  }
  return [...feet.values()].map(own => ({faces: own, corners: [...new Set(own.flat())]}));
}

// ---------- one foot ----------
/** Every step of a foot within the clip: from when to when it is below the ground, where it stands, and how it is turned. */
function findSteps({corners}, path, length, sinks) {
  const low = path.map(at => Math.min(...corners.map(c => at[c * 3 + 1]))),
    steps = [];
  for (let from = 0; from < MOMENTS; from++) {
    if (low[from] >= sinks || low[(from + MOMENTS - 1) % MOMENTS] < sinks) continue;
    let to = from;
    while (low[to % MOMENTS] < sinks && to < from + MOMENTS) to++;
    steps.push({from, to});
  }
  let sole, model;
  for (const step of steps) {
    // It rests best a little before the middle: later the heel begins to rise.
    const m = Math.round(step.from + (step.to - step.from) * 0.45),
      at = path[m % MOMENTS];
    sole ??= corners.filter(c => at[c * 3 + 1] < sinks / 2);
    const middle = [0, 2].map(axis => sole.reduce((sum, c) => sum + at[c * 3 + axis], 0) / sole.length);
    const shape = sole.map(c => [at[c * 3] - middle[0], at[c * 3 + 2] - middle[1]]);
    model ??= shape;
    let sine = 0,
      cosine = 0;
    shape.forEach(([x, z], k) => {
      const [u, w] = model[k];
      sine += u * z - w * x;
      cosine += u * x + w * z;
    });
    Object.assign(step, {x: middle[0] + (m / MOMENTS) * length, z: middle[1], turn: Math.atan2(sine, cosine)});
  }
  // The picture is not turned more to one side than to the other.
  const mean = steps.reduce((sum, {turn}) => sum + turn, 0) / steps.length;
  for (const step of steps) step.turn -= mean;
  return steps;
}

/** Where the corners are, seen from the middle of this step's print, at a moment that may lie between two. Then come height and depth. */
function lay({corners}, path, length, {x, z, turn}, moment) {
  const m = Math.floor(moment),
    share = moment - m,
    a = path[m % MOMENTS],
    b = path[(m + 1) % MOMENTS],
    c = Math.cos(turn),
    s = Math.sin(turn),
    laid = new Map();
  for (const corner of corners) {
    const [ahead, up, side] = [0, 1, 2].map(axis => a[corner * 3 + axis] * (1 - share) + b[corner * 3 + axis] * share);
    const u = ahead + (moment / MOMENTS) * length - x,
      w = side - z;
    laid.set(corner, [u * c + w * s, w * c - u * s, up]);
  }
  return laid;
}

/** Goes through a step in moves so small that no spot is skipped. Says each time how far the foot slides for each metre that the animal walks. */
function* walk(foot, path, length, sinks, step, cell) {
  let before = lay(foot, path, length, step, step.from),
    rested = 0;
  for (let m = step.from; m < step.to; m++) {
    const next = lay(foot, path, length, step, m + 1);
    let far = 0;
    for (const [corner, [x, z, up]] of next) {
      const [u, w, height] = before.get(corner);
      if (Math.min(up, height) < sinks) far = Math.max(far, Math.hypot(x - u, z - w));
    }
    before = next;
    const moves = Math.max(1, Math.ceil(far / cell - 0.1)),
      slides = (far / length) * MOMENTS;
    if (far < cell / 4 && ++rested % 6) continue;
    for (let k = 1; k <= moves; k++) {
      const moment = m + k / moves;
      yield [moment, slides, lay(foot, path, length, step, moment)];
    }
  }
}

/** Draws a triangle from below and calls `press` with every dot that it covers and its height there. */
function cover([a, b, c], cell, long, wide, press) {
  const [A, B, C] = [a, b, c].map(([x, z, up]) => [x / cell + long / 2, z / cell + wide / 2, up]);
  const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
  if (Math.abs(area) < 1e-9) return;
  const range = (axis, most) => [
    Math.max(0, Math.ceil(Math.min(A[axis], B[axis], C[axis]) - 0.5)),
    Math.min(most - 1, Math.floor(Math.max(A[axis], B[axis], C[axis]) - 0.5)),
  ];
  const [left, right] = range(0, long),
    [first, last] = range(1, wide);
  for (let j = first; j <= last; j++)
    for (let i = left; i <= right; i++) {
      const x = i + 0.5,
        z = j + 0.5,
        u = ((B[0] - x) * (C[1] - z) - (B[1] - z) * (C[0] - x)) / area,
        w = ((C[0] - x) * (A[1] - z) - (C[1] - z) * (A[0] - x)) / area;
      if (u >= 0 && w >= 0 && u + w <= 1) press(j * long + i, u * A[2] + w * B[2] + (1 - u - w) * C[2]);
    }
}

/**
 * How deep one step presses each dot of its picture, and after how many metres of walking half of that is reached.
 * Where the foot slides, on its way in or out, the soft ground closes behind it: only a shallow scrape stays.
 */
function stamp(foot, path, length, sinks, step, cell, long, wide) {
  const deep = new Float32Array(long * wide),
    when = new Float32Array(long * wide),
    history = [];
  for (const [moment, slides, laid] of walk(foot, path, length, sinks, step, cell)) {
    const stands = 1 - Math.min(1, Math.max(0, (slides - 0.15) / 0.6)),
      share = 0.45 + 0.55 * stands,
      lost = 0.2 * sinks * (1 - stands);
    for (const face of foot.faces) {
      const shape = face.map(corner => laid.get(corner));
      if (Math.min(shape[0][2], shape[1][2], shape[2][2]) < sinks)
        cover(shape, cell, long, wide, (dot, up) => {
          deep[dot] = Math.max(deep[dot], (sinks - up) * share - lost);
        });
    }
    if (moment < step.from + (step.to - step.from) * 0.45)
      history.push([((moment - step.from) / MOMENTS) * length, deep.slice()]);
  }
  const landed = history.at(-1)[1];
  landed.forEach((value, dot) => {
    when[dot] = value > sinks / 2 ? history.find(([, then]) => then[dot] > value / 2)[0] : NaN;
  });
  return {deep, when};
}

// ---------- the ground ----------
/** Smooths a field by this many dots. */
function soft(field, long, wide, dots) {
  const reach = Math.ceil(dots * 3),
    weights = Array.from({length: 2 * reach + 1}, (_, k) => Math.exp(-(((k - reach) / dots) ** 2) / 2)),
    all = weights.reduce((sum, w) => sum + w, 0);
  const along = (from, stride, count, other, rows) => {
    const to = new Float32Array(from.length);
    for (let r = 0; r < rows; r++)
      for (let i = 0; i < count; i++) {
        let sum = 0;
        for (let k = -reach; k <= reach; k++) {
          const q = i + k;
          if (q >= 0 && q < count) sum += from[r * other + q * stride] * weights[k + reach];
        }
        to[r * other + i * stride] = sum / all;
      }
    return to;
  };
  return along(along(field, 1, long, long, wide), long, wide, 1, long);
}

/** Lumps about so many dots wide, from -1 to 1. */
function lumps(long, wide, dots, seed) {
  const random = (i, j) => {
      const v = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453;
      return 2 * (v - Math.floor(v)) - 1;
    },
    field = new Float32Array(long * wide);
  const ease = t => t * t * (3 - 2 * t),
    mix = (a, b, t) => a + (b - a) * t;
  for (let j = 0; j < wide; j++)
    for (let i = 0; i < long; i++) {
      const x = i / dots,
        z = j / dots,
        a = Math.floor(x),
        b = Math.floor(z),
        u = ease(x - a),
        w = ease(z - b);
      field[j * long + i] = mix(
        mix(random(a, b), random(a + 1, b), u),
        mix(random(a, b + 1), random(a + 1, b + 1), u),
        w,
      );
    }
  return field;
}

/**
 * What soft ground makes of a pressed shape: what stands out of the sole digs in more, what was under the foot swells up around it,
 * and the edge holds here and slumps there.
 */
function mould(pressed, long, wide, cell, sinks, seed) {
  const blur = (field, share) => soft(field, long, wide, (share * sinks) / cell),
    near = blur(pressed, 0.8),
    around = blur(pressed, 1.4);
  const swells = lumps(long, wide, (3 * sinks) / cell, seed),
    slumps = lumps(long, wide, (4.5 * sinks) / cell, seed + 9);
  const shape = pressed.map((deep, k) => {
    const outside = Math.max(0, 1 - deep / (0.35 * sinks)),
      inside = Math.min(1, Math.max(0, deep / sinks - 0.35) / 0.5);
    return (
      deep +
      inside * 0.5 * (deep - near[k]) -
      0.6 * sinks * Math.tanh((2.6 * around[k]) / sinks) * outside * (1 + 0.5 * swells[k])
    );
  });
  const holds = blur(shape, 0.16),
    gives = blur(shape, 0.5);
  return holds.map((value, k) => {
    const share = Math.min(1, Math.max(0, 0.5 + 1.1 * slumps[k]));
    return value * (1 - share) + gives[k] * share;
  });
}

// ---------- the files ----------
/** A gray picture as a PNG file. Each row is stored as its difference from the one above, which packs smooth pictures well. */
function png(gray, long, wide) {
  const rows = Buffer.alloc((long + 1) * wide);
  for (let j = 0; j < wide; j++) {
    rows[j * (long + 1)] = 2;
    for (let i = 0; i < long; i++)
      rows[j * (long + 1) + i + 1] = gray[j * long + i] - (j ? gray[(j - 1) * long + i] : 0);
  }
  const piece = (name, data) => {
    const body = Buffer.concat([Buffer.from(name), data]),
      size = Buffer.alloc(4),
      check = Buffer.alloc(4);
    size.writeUInt32BE(data.length);
    check.writeUInt32BE(crc32(body));
    return Buffer.concat([size, body, check]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(long, 0);
  head.writeUInt32BE(wide, 4);
  head[8] = 8;
  return Buffer.concat([
    Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'),
    piece('IHDR', head),
    piece('IDAT', deflateSync(rows, {level: 9})),
    piece('IEND', Buffer.alloc(0)),
  ]);
}

async function make(id) {
  const folder = fileURLToPath(new URL(`../walkers/${id}`, import.meta.url)),
    read = name => JSON.parse(readFileSync(`${folder}/${name}.json`));
  const {sinks} = read('about'),
    {length, seconds} = read('measured').walk;
  const model = await load(folder, seconds),
    tracks = follow(model, sinks),
    {path} = tracks,
    feet = findFeet(tracks);
  // A coarse look first: how far each print reaches. All feet then get a picture of the same size.
  for (const foot of feet) {
    foot.steps = findSteps(foot, path, length, sinks);
    const corners = [
      ...lay(
        foot,
        path,
        length,
        foot.steps[0],
        Math.round(foot.steps[0].from + (foot.steps[0].to - foot.steps[0].from) * 0.45),
      ).values(),
    ].filter(([, , up]) => up < sinks);
    const cell = Math.max(...corners.map(([x, z]) => Math.hypot(x, z))) / 32,
      dots = 192,
      {deep} = stamp(foot, path, length, sinks, foot.steps[0], cell, dots, dots);
    foot.reach = [Infinity, -Infinity, Infinity, -Infinity];
    deep.forEach((value, dot) => {
      if (value > 0.03 * sinks)
        [dot % dots, Math.floor(dot / dots)].forEach((at, axis) => {
          foot.reach[axis * 2] = Math.min(foot.reach[axis * 2], (at - dots / 2) * cell);
          foot.reach[axis * 2 + 1] = Math.max(foot.reach[axis * 2 + 1], (at + 1 - dots / 2) * cell);
        });
    });
  }
  const spare = 3.2 * sinks,
    size = axis => Math.max(...feet.map(({reach}) => reach[axis + 1] - reach[axis])) + 2 * spare;
  const cell = size(0) / DOTS,
    long = DOTS,
    wide = Math.ceil(size(2) / cell / 8) * 8;
  for (const [f, foot] of feet.entries()) {
    const {steps, reach} = foot,
      middle = [(reach[0] + reach[1]) / 2, (reach[2] + reach[3]) / 2],
      pressed = new Float32Array(long * wide),
      when = new Float32Array(long * wide);
    for (const step of steps) {
      const c = Math.cos(step.turn),
        s = Math.sin(step.turn);
      step.x += middle[0] * c - middle[1] * s;
      step.z += middle[0] * s + middle[1] * c;
      const one = stamp(foot, path, length, sinks, step, cell, long, wide);
      one.deep.forEach((value, dot) => {
        pressed[dot] += value / steps.length;
        when[dot] += one.when[dot] / steps.length;
      });
    }
    foot.pressed = pressed;
    // A plane through these times: at the middle, and how much later for each metre ahead and to the side.
    const sums = Array.from({length: 3}, () => [0, 0, 0, 0]);
    when.forEach((time, dot) => {
      if (time >= 0) {
        const row = [1, ((dot % long) + 0.5 - long / 2) * cell, (Math.floor(dot / long) + 0.5 - wide / 2) * cell, time];
        for (let r = 0; r < 3; r++) for (let q = 0; q < 4; q++) sums[r][q] += row[r] * row[q];
      }
    });
    for (let r = 0; r < 3; r++)
      for (let q = 0; q < 3; q++)
        if (q !== r) {
          const share = sums[q][r] / sums[r][r];
          for (let k = 0; k < 4; k++) sums[q][k] -= share * sums[r][k];
        }
    foot.settles = sums.map((row, r) => row[3] / row[r]);
    foot.print = mould(pressed, long, wide, cell, sinks, f + 1);
  }
  // The feet that come to a spot first are drawn first: later ones step into their prints.
  const early = ({steps}) => steps.reduce((sum, {x, from}) => sum + x - (from / MOMENTS) * length, 0) / steps.length;
  feet.sort((a, b) => early(b) - early(a));
  const every = feet.flatMap(({print}) => [...print]),
    low = every.reduce((a, b) => Math.min(a, b)),
    high = every.reduce((a, b) => Math.max(a, b));
  const picture = png(
    Uint8Array.from(every, value => Math.round(((value - low) / (high - low)) * 255)),
    long,
    wide * feet.length,
  );
  const round = (value, digits = 4) => Number(value.toFixed(digits)),
    metres = moment => round((moment / MOMENTS) * length);
  const told = {
    made: {model: crc32(readFileSync(`${folder}/model.glb`)), sinks},
    long: round(long * cell),
    wide: round(wide * cell),
    low: round(low, 5),
    high: round(high, 5),
    feet: feet.map(({steps, settles}) => ({
      settles: settles.map(value => round(value)),
      steps: steps.map(({from, to, x, z, turn}) => ({
        lands: metres(from),
        leaves: metres(to),
        ahead: round(x),
        side: round(z),
        turn: round(turn),
      })),
    })),
  };
  writeFileSync(`${folder}/soles.png`, picture);
  writeFileSync(
    `${folder}/soles.json`,
    `${JSON.stringify(told, null, 1)
      .replace(/\{\s+("lands"[^}]+?)\s+\}/g, (_, inner) => `{${inner.replace(/\s+/g, ' ')}}`)
      .replace(/\[\s+([-\d.,\s]+?)\s+\]/g, (_, inner) => `[${inner.replace(/\s+/g, ' ')}]`)}\n`,
  );
  console.log(
    `${id}: ${feet.length} feet, ${feet[0].steps.length} steps each, ${long} x ${wide * feet.length} dots of ${(cell * 1000).toFixed(2)} mm, ${(high * 1000).toFixed(1)} mm deep, rim ${(-low * 1000).toFixed(1)} mm, ${picture.length} + ${statSync(`${folder}/soles.json`).size} bytes`,
  );
}

if (!process.argv[2]) console.log('Which walker? Name a folder in walkers/.');
await MeshoptDecoder.ready;
for (const id of process.argv.slice(2)) await make(id);
