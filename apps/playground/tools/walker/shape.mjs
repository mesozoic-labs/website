// Works on the shape of the skins: their normals, meshes with fewer faces, and where their pieces lie in a picture.
import {use} from './use.mjs';

const {MeshoptSimplifier: simplifier} = await use('meshoptimizer');
await simplifier.ready;

/** Numbers the spots where points lie. Points of different skins or pieces of a picture can share a spot. */
export function spotsOf(skins) {
  const spots = new Map();
  return skins.map(({points}) =>
    Uint32Array.from({length: points.length / 3}, (_, i) => {
      const key = `${points[3 * i].toFixed(5)} ${points[3 * i + 1].toFixed(5)} ${points[3 * i + 2].toFixed(5)}`;
      if (!spots.has(key)) spots.set(key, spots.size);
      return spots.get(key);
    }),
  );
}

/** The normals of skins. Points on the same spot share one, also between two skins, so that no seam shows. */
export function normalsOf(skins, spotOf) {
  const sums = new Float64Array(
    3 * (1 + spotOf.reduce((most, list) => list.reduce((most, spot) => Math.max(most, spot), most), 0)),
  );
  skins.forEach(({points, faces}, s) => {
    for (let f = 0; f < faces.length; f += 3) {
      const [i, j, k] = [3 * faces[f], 3 * faces[f + 1], 3 * faces[f + 2]];
      const [ax, ay, az] = [points[j] - points[i], points[j + 1] - points[i + 1], points[j + 2] - points[i + 2]],
        [bx, by, bz] = [points[k] - points[i], points[k + 1] - points[i + 1], points[k + 2] - points[i + 2]];
      for (let c = f; c < f + 3; c++) {
        const to = 3 * spotOf[s][faces[c]];
        sums[to] += ay * bz - az * by;
        sums[to + 1] += az * bx - ax * bz;
        sums[to + 2] += ax * by - ay * bx;
      }
    }
  });
  return skins.map(({points}, s) => {
    const normals = new Float32Array(points.length);
    spotOf[s].forEach((spot, i) => {
      const x = sums[3 * spot],
        y = sums[3 * spot + 1],
        z = sums[3 * spot + 2],
        size = Math.hypot(x, y, z) || 1;
      normals[3 * i] = x / size;
      normals[3 * i + 1] = y / size;
      normals[3 * i + 2] = z / size;
    });
    return normals;
  });
}

/** What each point of a skin brings along, and how many numbers that is. */
const CARRIED = {points: 3, normals: 3, uv: 2, place: 2, bones: 4, weights: 4};
/** The same skin with fewer faces. Points that are `held` stay where they are. */
export function thinned(skin, triangles, held) {
  const {faces, points, uv, normals} = skin,
    goal = 3 * Math.min(triangles, faces.length / 3);
  const [kept, error] = simplifier.simplifyWithAttributes(
      faces,
      points,
      3,
      normals,
      3,
      [0.05, 0.05, 0.05],
      held,
      goal,
      1,
    ),
    folds = unfold(kept, uv, sidesOf(skin));
  const [order, count] = simplifier.compactMesh(kept),
    thin = {...skin, faces: kept, off: error * simplifier.getScale(points, 3), folds};
  for (const [name, size] of Object.entries(CARRIED))
    if (skin[name]) {
      thin[name] = new skin[name].constructor(size * count);
      order.forEach((to, from) => {
        if (to < count) for (let k = 0; k < size; k++) thin[name][size * to + k] = skin[name][size * from + k];
      });
    }
  return thin;
}
/** Several skins as one. */
export function joined(skins) {
  const out = {binds: new Map(skins.flatMap(({binds}) => [...binds]))};
  for (const name of Object.keys(CARRIED))
    if (skins[0][name]) {
      out[name] = new skins[0][name].constructor(skins.reduce((sum, skin) => sum + skin[name].length, 0));
      skins.reduce((at, skin) => {
        out[name].set(skin[name], at);
        return at + skin[name].length;
      }, 0);
    }
  let first = 0;
  out.faces = Uint32Array.from(
    skins.flatMap(({faces, points}) => {
      const from = first;
      first += points.length / 3;
      return Array.from(faces, i => i + from);
    }),
  );
  return out;
}

/** Twice the size of a face in the picture. The sign says which way round it lies there. */
export function turn(uv, i, j, k) {
  return (
    (uv[2 * j] - uv[2 * i]) * (uv[2 * k + 1] - uv[2 * i + 1]) -
    (uv[2 * k] - uv[2 * i]) * (uv[2 * j + 1] - uv[2 * i + 1])
  );
}
/** Which way round the picture lies at each point. */
function sidesOf({points, uv, faces}) {
  const sides = new Int8Array(points.length / 3);
  for (let f = 0; f < faces.length; f += 3)
    for (let k = f; k < f + 3; k++) sides[faces[k]] ||= Math.sign(turn(uv, faces[f], faces[f + 1], faces[f + 2]));
  return sides;
}
/**
 * Thin faces can fold over in the picture and would then show a piece that belongs to their neighbours. One corner of
 * such a face lies on the wrong side of the opposite edge: that edge has to run the other way through the two faces.
 * Gives the number of folds that are left.
 */
function unfold(faces, uv, sides) {
  const folded = f => Math.sign(turn(uv, faces[f], faces[f + 1], faces[f + 2])) !== sides[faces[f]],
    all = Array.from({length: faces.length / 3}, (_, f) => 3 * f);
  for (let round = 0; round < 6; round++) {
    const wrong = all.filter(folded),
      beside = new Map();
    if (!wrong.length) return 0;
    for (const f of all) for (let k = 0; k < 3; k++) beside.set(`${faces[f + k]} ${faces[f + ((k + 1) % 3)]}`, f);
    const touched = new Set();
    for (const f of wrong)
      for (let k = 0; k < 3; k++) {
        const [a, b, c] = [faces[f + k], faces[f + ((k + 1) % 3)], faces[f + ((k + 2) % 3)]],
          g = beside.get(`${b} ${a}`);
        if (g === undefined || touched.has(f) || touched.has(g)) continue;
        const d = faces[g] + faces[g + 1] + faces[g + 2] - a - b;
        if (
          beside.has(`${c} ${d}`) ||
          beside.has(`${d} ${c}`) ||
          Math.sign(turn(uv, a, d, c)) !== sides[a] ||
          Math.sign(turn(uv, d, b, c)) !== sides[a]
        )
          continue;
        faces.set([a, d, c], f);
        faces.set([d, b, c], g);
        touched.add(f).add(g);
      }
  }
  return all.filter(folded).length;
}

/** How many metres of a skin would lie side by side in its picture. */
export function acrossOf({points, place, faces}) {
  let real = 0,
    laid = 0;
  for (let f = 0; f < faces.length; f += 3) {
    const [i, j, k] = faces.subarray(f, f + 3),
      side = (a, b) => [0, 1, 2].map(c => points[3 * b + c] - points[3 * a + c]),
      [p, q] = [side(i, j), side(i, k)];
    real += Math.hypot(p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]);
    laid += Math.abs(turn(place, i, j, k));
  }
  return Math.sqrt(real / laid);
}

/** The pieces of a skin that lie apart in its picture: for each point the number of its piece. */
function piecesOf({points, faces}) {
  const parent = Uint32Array.from({length: points.length / 3}, (_, i) => i),
    top = i => {
      while (parent[i] !== i) i = parent[i] = parent[parent[i]];
      return i;
    };
  for (let f = 0; f < faces.length; f += 3) {
    parent[top(faces[f + 1])] = top(faces[f]);
    parent[top(faces[f + 2])] = top(faces[f]);
  }
  const used = new Uint8Array(parent.length),
    numbers = new Map();
  for (const i of faces) used[i] = 1;
  return Int32Array.from(parent, (_, i) => {
    if (!used[i]) return -1;
    const root = top(i);
    if (!numbers.has(root)) numbers.set(root, numbers.size);
    return numbers.get(root);
  });
}

const CELL = 12,
  TURNS = Array.from({length: 16}, (_, k) => [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)]);
/**
 * Lays the pieces of several pictures into one square picture, as large as they fit, and writes to `place` where each
 * point lies there. A skin says how `wide` and `high` its own picture is, and `finer(points of a piece)` how much more
 * detail than there a piece deserves. Gives how many texels of the new picture one texel of the old ones gets.
 */
export function lay(skins, size) {
  const pieces = skins
    .flatMap(skin => {
      const numbers = piecesOf(skin),
        lists = [],
        faces = [];
      numbers.forEach((n, i) => {
        if (n >= 0) (lists[n] ??= []).push(i);
      });
      for (let f = 0; f < skin.faces.length; f += 3) (faces[numbers[skin.faces[f]]] ??= []).push(f);
      skin.place = new Float32Array(skin.uv.length);
      return lists.map((points, n) => {
        const more = skin.finer?.(points) ?? 1,
          at = i => [skin.uv[2 * i] * skin.wide * more, skin.uv[2 * i + 1] * skin.high * more];
        return {skin, points, at, ways: TURNS.map(turn => outline(skin, faces[n], at, turn))};
      });
    })
    .sort((a, b) => b.ways[0].cells.length - a.ways[0].cells.length);
  /** Puts the largest pieces first, each the way round and in the free spot where it ends up lowest. */
  function fit(side) {
    const wide = Math.floor(side / CELL),
      taken = new Uint8Array(wide * wide),
      rooms = new Map();
    for (const piece of pieces) {
      let best = null;
      for (const way of piece.ways) {
        const cells = Int32Array.from(way.cells, ([x, y]) => y * wide + x),
          size = `${way.columns} ${way.rows}`;
        // What is taken stays taken: a piece looks from the row where the last one of its size found room.
        let y = rooms.get(size) ?? 0;
        search: for (; y + way.rows < (best ? best.y + best.way.rows : wide); y++)
          for (let x = 0; x + way.columns < wide; x++) {
            const from = y * wide + x;
            let k = 0;
            while (k < cells.length && !taken[from + cells[k]]) k++;
            if (k === cells.length) {
              best = {way, x, y};
              break search;
            }
          }
        rooms.set(size, y);
      }
      if (!best) return false;
      piece.put = best;
      // One cell around it stays free.
      for (const [x, y] of best.way.cells)
        for (let v = Math.max(0, best.y + y - 1); v <= best.y + y + 1; v++)
          for (let u = Math.max(0, best.x + x - 1); u <= best.x + x + 1; u++) taken[v * wide + u] = 1;
    }
    return true;
  }
  let small = 0,
    side = CELL * Math.sqrt(pieces.reduce((sum, {ways}) => sum + ways[0].cells.length, 0)) * 1.1;
  while (!fit(side)) {
    small = side;
    side *= 1.1;
  }
  for (let round = 0; round < 7; round++) {
    const middle = (small + side) / 2;
    if (fit(middle)) side = middle;
    else small = middle;
  }
  fit(side);
  for (const {
    skin,
    points,
    at,
    put: {way, x, y},
  } of pieces)
    for (const i of points) {
      const [u, v] = at(i),
        [cos, sin] = way.turn;
      skin.place[2 * i] = (u * cos - v * sin - way.left + x * CELL) / side;
      skin.place[2 * i + 1] = (u * sin + v * cos - way.upper + y * CELL) / side;
    }
  return size / side;
}
/** The cells that a piece covers when it is turned, in a mixed order: a spot that is taken then shows at once. */
function outline({faces}, list, at, turn) {
  const [cos, sin] = turn,
    corners = list.map(f =>
      [0, 1, 2].map(k => {
        const [u, v] = at(faces[f + k]);
        return [u * cos - v * sin, u * sin + v * cos];
      }),
    );
  let left = Infinity,
    upper = Infinity,
    right = -Infinity,
    lower = -Infinity;
  for (const face of corners)
    for (const [x, y] of face) {
      left = Math.min(left, x);
      right = Math.max(right, x);
      upper = Math.min(upper, y);
      lower = Math.max(lower, y);
    }
  const columns = Math.ceil((right - left) / CELL) + 1,
    rows = Math.ceil((lower - upper) / CELL) + 1,
    covered = new Uint8Array(columns * rows);
  for (const face of corners) {
    // Every cell that the face touches: its corners, and points on its sides and inside that lie closer together than a cell.
    const [a, b, c] = face,
      steps =
        Math.ceil(
          (2 *
            Math.max(
              Math.hypot(a[0] - b[0], a[1] - b[1]),
              Math.hypot(b[0] - c[0], b[1] - c[1]),
              Math.hypot(c[0] - a[0], c[1] - a[1]),
            )) /
            CELL,
        ) || 1;
    for (let i = 0; i <= steps; i++)
      for (let j = 0; j <= steps - i; j++) {
        const k = steps - i - j,
          x = (a[0] * i + b[0] * j + c[0] * k) / steps - left,
          y = (a[1] * i + b[1] * j + c[1] * k) / steps - upper;
        covered[Math.floor(y / CELL) * columns + Math.floor(x / CELL)] = 1;
      }
  }
  const cells = [];
  covered.forEach((on, k) => {
    if (on) cells.push([k % columns, Math.floor(k / columns)]);
  });
  for (let k = cells.length - 1; k > 0; k--) {
    const other = (k * 7919) % (k + 1);
    [cells[k], cells[other]] = [cells[other], cells[k]];
  }
  return {turn, left, upper, columns, rows, cells};
}
