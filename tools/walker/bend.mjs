// Changes how a skin follows its bodies where the walk would pull it too long, as between a leg and the belly.
import {posed} from './model.mjs';

/** How often it looks for better shares, after how many times only the four largest ones of each spot stay, and how far it goes each time. */
const ROUNDS = 100,
  FOUR = 60,
  STEP = 0.1;
/**
 * Where neighbours follow different bodies, the walk pulls the skin between them many times as long as it is, and its pictures
 * smear. Up to `reach` metres around such places, this finds shares of the bodies that change the skin as little as they can in all
 * these poses. `spots` says which points lie on the same spot, and spots that are `held` stay as they are. Changes the skin itself,
 * and gives how many times too long its worst side gets before and after.
 */
export function ease(skin, spots, held, poses, reach) {
  const {points, faces, bones, weights, binds} = skin,
    row = new Map(),
    twins = [];
  const own = Uint32Array.from(spots, (spot, i) => {
    if (!row.has(spot)) {
      row.set(spot, twins.length);
      twins.push([]);
    }
    twins[row.get(spot)].push(i);
    return row.get(spot);
  });
  const spot = Float32Array.from(
      {length: 3 * twins.length},
      (_, k) => points[3 * twins[Math.floor(k / 3)][0] + (k % 3)],
    ),
    between = (values, i, j) =>
      Math.hypot(values[i] - values[j], values[i + 1] - values[j + 1], values[i + 2] - values[j + 2]);
  // The sides of the faces, each once.
  const keys = new Set();
  for (let f = 0; f < faces.length; f += 3)
    for (let k = 0; k < 3; k++) {
      const a = own[faces[f + k]],
        b = own[faces[f + ((k + 1) % 3)]];
      if (a !== b) keys.add(Math.min(a, b) * twins.length + Math.max(a, b));
    }
  const sides = Array.from(keys, key => {
    const a = Math.floor(key / twins.length),
      b = key % twins.length;
    return {a, b, long: between(spot, 3 * a, 3 * b) || 1e-6};
  });
  /** How many times as long each side gets at worst. */
  const pulls = () => {
    const now = poses.map(places => posed(skin, places));
    return sides.map(({a, b, long}) =>
      now.reduce((most, values) => Math.max(most, between(values, 3 * twins[a][0], 3 * twins[b][0]) / long), 1),
    );
  };
  const before = pulls(),
    worst = list => list.reduce((most, value) => Math.max(most, value), 1),
    cells = new Map(),
    cellOf = a => [0, 1, 2].map(c => Math.floor(spot[3 * a + c] / reach));
  sides.forEach(({a}, k) => {
    if (before[k] > 2) {
      const key = cellOf(a).join(' ');
      if (!cells.has(key)) cells.set(key, []);
      cells.get(key).push(a);
    }
  });
  const near = a => {
    const [x, y, z] = cellOf(a);
    for (const u of [x - 1, x, x + 1])
      for (const v of [y - 1, y, y + 1])
        for (const w of [z - 1, z, z + 1])
          if (cells.get(`${u} ${v} ${w}`)?.some(b => between(spot, 3 * a, 3 * b) < reach)) return true;
    return false;
  };
  const area = [...twins.keys()].filter(a => !held(spots[twins[a][0]]) && near(a)),
    at = new Map(area.map((a, k) => [a, k])),
    count = area.length;
  if (!count) return [worst(before), worst(before)];
  // The spots around the area take part as well, but they don't change.
  const inside = sides.filter(({a, b}) => at.has(a) || at.has(b)),
    rim = [...new Set(inside.flatMap(({a, b}) => [a, b]).filter(a => !at.has(a)))];
  rim.forEach((a, k) => at.set(a, count + k));
  const all = [...area, ...rim],
    used = [
      ...new Set(
        all
          .flatMap(a => [0, 1, 2, 3].map(k => 4 * twins[a][0] + k))
          .filter(k => weights[k] > 0.02)
          .map(k => bones[k]),
      ),
    ],
    wide = used.length,
    long = 3 * poses.length;
  const shares = new Float32Array(count * wide),
    speed = new Float32Array(count * wide),
    stays = new Uint8Array(count * wide).fill(1),
    now = new Float32Array(all.length * long),
    rigid = new Float32Array(count * wide * long);
  poses.forEach((places, p) => {
    const values = posed(skin, places),
      moves = used.map(bone => places[bone].clone().multiply(binds.get(bone).clone().invert()).elements);
    all.forEach((a, k) => {
      for (let c = 0; c < 3; c++) now[k * long + 3 * p + c] = values[3 * twins[a][0] + c];
    });
    // Where each spot would be if it followed only one body.
    area.forEach((a, k) =>
      moves.forEach((m, b) => {
        for (let c = 0; c < 3; c++)
          rigid[(k * wide + b) * long + 3 * p + c] =
            m[c] * spot[3 * a] + m[4 + c] * spot[3 * a + 1] + m[8 + c] * spot[3 * a + 2] + m[12 + c];
      }),
    );
  });
  area.forEach((a, k) => {
    for (let i = 4 * twins[a][0]; i < 4 * twins[a][0] + 4; i++) {
      const b = used.indexOf(bones[i]);
      if (b >= 0) shares[k * wide + b] += weights[i];
    }
  });
  const ends = Int32Array.from(inside.flatMap(({a, b}) => [at.get(a), at.get(b)])),
    squares = Float32Array.from(inside, side => side.long ** 2),
    force = new Float32Array(all.length * long),
    stiff = new Float32Array(all.length);
  for (let round = 0; round < ROUNDS; round++) {
    force.fill(0);
    stiff.fill(0);
    for (let e = 0; e < squares.length; e++)
      for (let c = 0; c < long; c += 3) {
        const i = ends[2 * e] * long + c,
          j = ends[2 * e + 1] * long + c,
          x = now[i] - now[j],
          y = now[i + 1] - now[j + 1],
          z = now[i + 2] - now[j + 2];
        // A side that is too long pulls its ends together, and one that is too short pushes them apart.
        const pull = 1 - 1.21 / ((x * x + y * y + z * z) / squares[e] + 0.1) ** 2;
        force[i] += pull * x;
        force[i + 1] += pull * y;
        force[i + 2] += pull * z;
        force[j] -= pull * x;
        force[j + 1] -= pull * y;
        force[j + 2] -= pull * z;
        stiff[ends[2 * e]] += Math.abs(pull) + 0.3;
        stiff[ends[2 * e + 1]] += Math.abs(pull) + 0.3;
      }
    for (let k = 0; k < count; k++) {
      const here = k * long;
      let far = 1e-9,
        sum = 0;
      for (let b = 0; b < wide; b++)
        if (stays[k * wide + b]) {
          let square = 0;
          for (let c = 0, r = (k * wide + b) * long; c < long; c++) square += (rigid[r + c] - now[here + c]) ** 2;
          far = Math.max(far, square / poses.length);
        }
      for (let b = k * wide; b < (k + 1) * wide; b++) {
        let against = 0;
        for (let c = 0, r = b * long; c < long; c++) against += force[here + c] * (rigid[r + c] - now[here + c]);
        speed[b] = 0.9 * speed[b] - (STEP * against) / (stiff[k] * far);
        shares[b] = stays[b] ? Math.max(0, shares[b] + speed[b]) : 0;
        if (!shares[b]) speed[b] = 0;
        sum += shares[b];
      }
      now.fill(0, here, here + long);
      for (let b = k * wide; b < (k + 1) * wide; b++) {
        shares[b] /= sum || 1;
        if (shares[b]) for (let c = 0, r = b * long; c < long; c++) now[here + c] += shares[b] * rigid[r + c];
      }
      if (round === FOUR)
        [...used.keys()]
          .sort((a, b) => shares[k * wide + b] - shares[k * wide + a])
          .forEach((b, place) => {
            stays[k * wide + b] = place < 4 ? 1 : 0;
          });
    }
  }
  area.forEach((a, k) => {
    const best = [...used.keys()].sort((a, b) => shares[k * wide + b] - shares[k * wide + a]).slice(0, 4),
      sum = best.reduce((sum, b) => sum + shares[k * wide + b], 0);
    for (const i of twins[a])
      for (let c = 0; c < 4; c++) {
        const share = c < best.length ? shares[k * wide + best[c]] / sum : 0;
        bones[4 * i + c] = share ? used[best[c]] : 0;
        weights[4 * i + c] = share;
      }
  });
  return [worst(before), worst(pulls())];
}
