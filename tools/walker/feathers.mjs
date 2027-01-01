// Turns modelled feathers into cards: a strip of a few faces for each feather that shows, with a picture on it whose
// surroundings are clear. So the edges are as soft as the barbs, and nothing looks cut out of a plate.
import {join} from 'node:path';
import {readArrays} from './model.mjs';
import {eachTexel, fillGaps, readPicture, sampler} from './paint.mjs';

/** How light the finest barbs are, against their mean, and how much the edges fray where they are dark. The page reads both from one picture. */
const TONE = 1.5,
  FRAY = 0.3 * TONE;

/** Up to this length, in millimetres, a feather moves as a whole with the skin at its root. */
const STIFF = 45;
/** Shorter ones are kept as a whole: where they stand out against the sky one can see below them. */
const SMALL = 12;
/** In how many columns and rows the outline of a feather is noted while looking which ones show. */
const GRID = [16, 40];

/**
 * Reads the feathers of some skins. A place on a feather has two numbers: `u` runs from -1 to 1 across and `t` from 0 at
 * the root to 1 at the tip. form.npz in the build folder says where the points of each feather lie on it.
 */
export async function readFeathers(build, skins) {
  const form = readArrays(join(build, 'form.npz')),
    paint = readArrays(join(build, 'skin.npz')),
    feathers = [];
  for (const skin of skins) {
    const {name} = skin,
      get = (key, from = form) => from[`${name}_${key}`]?.values,
      nearest = finder(skin.points),
      color = linear(await readPicture(join(build, 'textures', `${name}_color.jpg`)));
    for (const feather of (get('across') ? soft : stiff)(get, key => get(key, paint), form)) {
      const {v, points} = feather,
        known = points
          .map(([u, t, i]) => [u, t, nearest(v[3 * i] / 1000, v[3 * i + 1] / 1000, v[3 * i + 2] / 1000)])
          .filter(([, , at]) => at >= 0);
      if (!known.length)
        throw new Error(`The feathers of "${name}" in the build folder are not those of the walking model.`);
      feathers.push(Object.assign(feather, {skin, color, number: feathers.length, points: known}));
    }
  }
  // Large feathers borrow the barbs of the largest small ones.
  const large = feathers
    .filter(({close}) => close)
    .sort((a, b) => b.length * b.width - a.length * a.width)
    .slice(0, 40);
  for (const feather of feathers) feather.close ??= large[feather.number % large.length].close;
  return feathers;
}

/** The small feathers of the coat. Smooth functions of place stand for their shape. */
function soft(get, paint, form) {
  const [v, f, owner, across, along] = ['v', 'f', 'owner', 'across', 'along'].map(key => get(key)),
    [uv, n, close, free] = ['uv', 'n', 'barbs', 'free'].map(paint),
    feathers = [];
  // After the feathers follow single barbs and second faces, whose owners start over.
  let end = 1;
  while (end < owner.length && owner[end] >= owner[end - 1]) end++;
  for (let i = 0; i < end; i++) (feathers[owner[i]] ??= {points: [], faces: []}).points.push(i);
  for (let k = 0; k < f.length; k += 3) if (f[k] < end) feathers[owner[f[k]]].faces.push([f[k], f[k + 1], f[k + 2]]);
  // Tufts of single threads are left out: a thread is thinner than a dot of the picture, and all of them together would look like a leaf.
  return feathers
    .map((feather, number) => Object.assign(feather, {number}))
    .filter(({points, faces}) => 3 * faces.length > points.length)
    .map(({points, faces, number}) => {
      const length = form.feather_length.values[number],
        width = form.feather_width.values[number],
        rows = new Set(points.map(i => Math.round(20 * along[i]))).size;
      const shape = rows > 7 && points.length > 18 ? 3 : rows > 3 && points.length > 8 ? 2 : 1,
        fit = (list, size, terms) =>
          fitted(
            points.map(i => terms(across[i], along[i])),
            points.map(i => Array.from({length: size}, (_, c) => list[size * i + c])),
            points.map(i => 0.15 + along[i]),
            terms,
          );
      return {
        v,
        length,
        width,
        free: free[points[0]],
        outline: outlineOf(faces, across, along, width, length),
        place: through(
          fit(v, 3, SHAPES[shape]),
          points.map(i => [across[i], along[i], ...v.subarray(3 * i, 3 * i + 3)]),
        ),
        normal: fit(n, 3, points.length > 8 ? TWISTED : LEANING),
        at: fit(uv, 2, SQUEEZED),
        close: fit(close, 2, SQUEEZED),
        points: points.map(i => [across[i], along[i], i]),
      };
    });
}
/** Bends a smooth function so that it goes through the points it stands for. Else large feathers would cut into each other. */
function through(smooth, points) {
  const rest = points.map(([u, t, ...at]) => {
    const now = smooth(u, t);
    return [u, t, ...at.map((value, c) => value - now[c])];
  });
  return (u, t) => {
    const out = smooth(u, t),
      sum = [0, 0, 0];
    let all = 0;
    for (const [a, b, ...off] of rest) {
      const share = 1 / ((a - u) ** 2 + 9 * (b - t) ** 2 + 1e-4) ** 2;
      all += share;
      for (let c = 0; c < 3; c++) sum[c] += share * off[c];
    }
    return out.map((value, c) => value + sum[c] / all);
  };
}
/** Of most feathers the lower part lies hidden, and in the pictures it is squeezed into a narrow strip. */
const height = t => (t < 0.42 ? (t / 0.42) * 0.08 : 0.08 + ((t - 0.42) / 0.58) * 0.92);
const SQUEEZED = (u, t) => [1, u, height(t)],
  LEANING = (u, t) => [1, u, t],
  TWISTED = (u, t) => [1, u, t, u * t];
const SHAPES = {
  1: (u, t) => [1, t, u, u * t],
  2: (u, t) => [1, t, t * t, u, u * t, u * u],
  3: (u, t) => [1, t, t * t, t * t * t, u, u * t, u * t * t, u * u],
};
/** The smooth function of place that comes closest to some values. */
function fitted(rows, values, weights, terms) {
  const n = rows[0].length,
    size = values[0].length,
    a = Array.from({length: n}, () => new Float64Array(n + size));
  rows.forEach((row, k) => {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) a[i][j] += weights[k] * row[i] * row[j];
      for (let c = 0; c < size; c++) a[i][n + c] += weights[k] * row[i] * values[k][c];
    }
  });
  for (let i = 0; i < n; i++) a[i][i] += 1e-7 * (1 + a[i][i]);
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(a[k][i]) > Math.abs(a[best][i])) best = k;
    [a[i], a[best]] = [a[best], a[i]];
    for (let k = 0; k < n; k++)
      if (k !== i) {
        const share = a[k][i] / a[i][i];
        for (let j = i; j < n + size; j++) a[k][j] -= share * a[i][j];
      }
  }
  const factors = a.map((row, i) => Array.from({length: size}, (_, c) => row[n + c] / row[i]));
  return (u, t) => {
    const out = new Array(size).fill(0);
    terms(u, t).forEach((term, i) => {
      for (let c = 0; c < size; c++) out[c] += term * factors[i][c];
    });
    return out;
  };
}

/** The large feathers of wings and tail: thin plates with rows of points from edge to edge. Each side gets a card. */
function stiff(get, paint) {
  const [v, f, owner, grid] = ['v', 'f', 'owner', 'uv'].map(key => get(key)),
    [corner, n] = ['uv', 'n'].map(paint),
    uv = new Float64Array(2 * owner.length),
    sides = new Map();
  // The upper side fills the left half of the grid, the lower one the right half.
  const lower = i => grid[2 * i] > 0.5;
  for (let k = 0; k < f.length; k += 3)
    if (lower(f[k]) === lower(f[k + 1]) && lower(f[k]) === lower(f[k + 2]))
      for (let c = k; c < k + 3; c++) {
        uv[2 * f[c]] = corner[2 * c];
        uv[2 * f[c] + 1] = corner[2 * c + 1];
      }
  for (let i = 0; i < owner.length; i++) {
    const key = 2 * owner[i] + (lower(i) ? 1 : 0);
    (sides.get(key) ?? sides.set(key, []).get(key)).push([
      (grid[2 * i] - (lower(i) ? 0.75 : 0.25)) / 0.24,
      grid[2 * i + 1],
      i,
    ]);
  }
  return Array.from(sides.values(), points => {
    const steps = [...new Set(points.map(([, t]) => t))].sort((a, b) => a - b),
      rows = steps.map(step => points.filter(([, t]) => t === step).sort((a, b) => a[0] - b[0]));
    /** What a list of values says between the points of the grid. */
    const read = (list, size) => (u, t) => {
      let r = 0,
        c = 0;
      while (r < steps.length - 2 && t > steps[r + 1]) r++;
      while (c < rows[r].length - 2 && u > rows[r][c + 1][0]) c++;
      const down = Math.max(0, Math.min(1, (t - steps[r]) / (steps[r + 1] - steps[r]))),
        right = (u - rows[r][c][0]) / (rows[r][c + 1][0] - rows[r][c][0]),
        out = new Array(size);
      for (let k = 0; k < size; k++) {
        const at = (row, column) => list[size * rows[row][column][2] + k];
        out[k] =
          (at(r, c) * (1 - right) + at(r, c + 1) * right) * (1 - down) +
          (at(r + 1, c) * (1 - right) + at(r + 1, c + 1) * right) * down;
      }
      return out;
    };
    const place = read(v, 3),
      length = steps.slice(1).reduce((sum, t, k) => sum + apart(place(0, t), place(0, steps[k])), 0);
    return {
      v,
      length,
      width: Math.max(...steps.map(t => apart(place(-1, t), place(1, t)))),
      steps,
      place,
      normal: read(n, 3),
      at: read(uv, 2),
      points,
    };
  });
}
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The colors as amounts of light, so that they can be mixed. */
const linear = ({values, most, ...picture}) => ({
  ...picture,
  most: 1,
  values: Float32Array.from(values, value => {
    const c = value / most;
    return c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }),
});
const shown = light => (light < 0.0031308 ? light * 12.92 : 1.055 * light ** (1 / 2.4) - 0.055);

/** Finds the nearest point of a mesh, or -1 if there is none within a millimetre. */
function finder(points) {
  const cells = new Map(),
    cell = 1e-3,
    key = (x, y, z) => (x * 73856093) ^ (y * 19349663) ^ (z * 83492791);
  for (let i = 0; i < points.length / 3; i++) {
    const k = key(...[0, 1, 2].map(c => Math.floor(points[3 * i + c] / cell)));
    (cells.get(k) ?? cells.set(k, []).get(k)).push(i);
  }
  return (x, y, z) => {
    const [a, b, c] = [x, y, z].map(value => Math.floor(value / cell));
    let best = -1,
      near = Infinity;
    for (let i = a - 1; i <= a + 1; i++)
      for (let j = b - 1; j <= b + 1; j++)
        for (let k = c - 1; k <= c + 1; k++)
          for (const p of cells.get(key(i, j, k)) ?? []) {
            const far = (points[3 * p] - x) ** 2 + (points[3 * p + 1] - y) ** 2 + (points[3 * p + 2] - z) ** 2;
            if (far < near) {
              near = far;
              best = p;
            }
          }
    return near < cell * cell ? best : -1;
  };
}

/**
 * What shows of a skin between feathers. For each point that lies under them: their color there, in the shade, and how much
 * it counts. `sheet` holds the cards of the feathers where the skin was made.
 */
export function under({points, normals}, feathers, sheet) {
  const {number, hit, free} = field(feathers, sheet, sheet.points, {reach: 0.02, cell: 0.005}),
    by = new Map(feathers.map(feather => [feather.number, feather])),
    shades = new Map(feathers.map(({color}) => [color, sampler(color)])),
    out = new Float32Array((points.length / 3) * 4),
    rays = 6;
  for (let i = 0; i < points.length / 3; i++) {
    const [x, y, z] = points.subarray(3 * i, 3 * i + 3),
      [nX, nY, nZ] = normals.subarray(3 * i, 3 * i + 3),
      sum = [0, 0, 0],
      long = Math.hypot(nZ, nX) || 1,
      [sX, sZ] = [nZ / long, -nX / long],
      [bX, bY, bZ] = [nY * sZ, nZ * sX - nX * sZ, -nY * sX];
    let hits = 0;
    for (let k = 0; k < rays; k++) {
      const out = 0.6 * Math.sqrt(k / rays),
        up = Math.sqrt(1 - out * out),
        turn = k * Math.PI * (3 - Math.sqrt(5)),
        p = out * Math.cos(turn),
        q = out * Math.sin(turn);
      free(x, y, z, p * sX + q * bX + up * nX, q * bY + up * nY, p * sZ + q * bZ + up * nZ, -1);
      if (hit.face < 0) continue;
      const {at, color} = by.get(number[hit.face]),
        [u, v] = at(...hit.place),
        shade = shades.get(color);
      hits++;
      for (let c = 0; c < 3; c++) sum[c] += shade(u, 1 - v, c);
    }
    const share = Math.min(1, (1.5 * hits) / rays);
    if (hits) out.set([...sum.map(value => share * shown((0.75 * value) / hits)), share], 4 * i);
  }
  return out;
}

/** The edges that belong to one face only, in millimetres. */
function outlineOf(faces, across, along, width, length) {
  const edges = new Map();
  for (const face of faces)
    for (let k = 0; k < 3; k++) {
      const a = face[k],
        b = face[(k + 1) % 3],
        key = a < b ? `${a} ${b}` : `${b} ${a}`;
      edges.set(key, edges.has(key) ? null : [a, b]);
    }
  return [...edges.values()]
    .filter(Boolean)
    .map(([a, b]) => [(across[a] * width) / 2, along[a] * length, (across[b] * width) / 2, along[b] * length]);
}
/** How many millimetres a place lies inside the outline of a feather. Outside it is negative. */
function inside(outline, x, y) {
  let near = Infinity,
    odd = false;
  for (const [ax, ay, bx, by] of outline) {
    const dx = bx - ax,
      dy = by - ay,
      share = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
      far = (ax + share * dx - x) ** 2 + (ay + share * dy - y) ** 2;
    if (far < near) near = far;
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd ? Math.sqrt(near) : -Math.sqrt(near);
}
/**
 * How much a place hides of what lies behind it: one half along the edge, and more or less the farther it is from there.
 * The more a feather frays, the more slowly that changes, and the more the barbs then move its edge.
 */
const cover = ({outline, width, length, free}, u, t) =>
  outline
    ? Math.max(
        0,
        Math.min(
          1,
          0.5 +
            Math.min(0.85, FRAY / free) * (inside(outline, (u * width) / 2, t * length) - 0.4 * free + wider(length)),
        ),
      )
    : 1;
/** Small copies of a picture lose the edges of what is small. So feathers get wider by half a dot, in millimetres. */
const wider = length => 0.5 / detail(length);
/** How many millimetres of a card lie around the feather itself. */
const rimOf = ({steps, free, length}) => (steps ? 0 : 0.4 + 0.35 * free + wider(length)),
  marginOf = (feather, fine) => Math.max(1, rimOf(feather) * fine);
/** Where a feather hides what lies behind it, as a small grid over the whole of it. */
function hides(feather) {
  const [wide, high] = GRID,
    grid = new Uint8Array(wide * high);
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++)
      grid[y * wide + x] = cover(feather, 1.15 * ((2 * (x + 0.5)) / wide - 1), (1.05 * (y + 0.5)) / high) > 0.5 ? 1 : 0;
  return grid;
}
const line = t => Math.max(0, Math.min(GRID[1] - 1, Math.floor((t / 1.05) * GRID[1]))),
  hidden = (grid, u, t) =>
    grid[line(t) * GRID[0] + Math.max(0, Math.min(GRID[0] - 1, Math.floor(((u / 1.15 + 1) / 2) * GRID[0])))];

/** A strip of faces for each feather, from the first place that shows to its tip, at most `off` millimetres beside it. */
export function cards(feathers, off = 0.3) {
  const points = [],
    normals = [],
    local = [],
    barbs = [],
    faces = [],
    owner = [],
    from = [],
    skins = [];
  for (const feather of feathers) {
    const {low = 0.2, width, length, steps, place, normal, close, skin} = feather,
      first = owner.length,
      rim = rimOf(feather),
      edge = 1 + (2 * rim) / width,
      top = 1 + rim / length;
    // As few rows as keep the strip near the feather.
    const astray = (a, b, t) => {
      const share = (t - a) / (b - a);
      return Math.max(
        ...[-1, 0, 1].map(u => {
          const p = place(u, a),
            q = place(u, b);
          return apart(
            place(u, t),
            p.map((value, c) => value + share * (q[c] - value)),
          );
        }),
      );
    };
    let rows = [low];
    if (steps) {
      const all = [low, ...steps.filter(t => t > low + 0.01)];
      for (let at = 0; at < all.length - 1;) {
        let next = at + 1;
        while (next + 1 < all.length && all.slice(at + 1, next + 1).every(t => astray(all[at], all[next + 1], t) < off))
          next++;
        rows.push(all[next]);
        at = next;
      }
    } else {
      let count = 1;
      while (
        count < 6 &&
        Array.from({length: count}, (_, k) => low + ((top - low) * k) / count).some(
          a => astray(a, a + (top - low) / count, a + (top - low) / count / 2) > off,
        )
      )
        count++;
      rows = Array.from({length: count + 1}, (_, k) => low + ((top - low) * k) / count);
    }
    const [left, middle, right] = [-1, 0, 1].map(u => place(u, 0.7)),
      columns =
        apart(
          middle,
          left.map((value, c) => (value + right[c]) / 2),
        ) >
        1.5 * off
          ? 3
          : 2,
      root = nearestOf(feather.points, 0, low);
    for (const t of rows)
      for (let c = 0; c < columns; c++) {
        const u = edge * ((2 * c) / (columns - 1) - 1),
          n = normal(u, t),
          size = Math.hypot(...n);
        points.push(...place(u, t).map(value => value / 1000));
        normals.push(...n.map(value => value / size));
        local.push(u, t);
        barbs.push(...barbsAt(close, u, t));
        owner.push(feather.number);
        from.push(length < STIFF ? root : nearestOf(feather.points, u, t));
        skins.push(skin);
      }
    for (let r = 0; r + 1 < rows.length; r++)
      for (let c = 0; c + 1 < columns; c++) {
        const i = first + r * columns + c,
          corners = [i, i + 1, i + columns + 1, i + columns],
          [a, b, d] = [0, 1, 3].map(k => points.slice(3 * corners[k], 3 * corners[k] + 3)),
          [nx, ny, nz] = normals.slice(3 * i, 3 * i + 3);
        const [ax, ay, az] = b.map((value, k) => value - a[k]),
          [bx, by, bz] = d.map((value, k) => value - a[k]),
          front = (ay * bz - az * by) * nx + (az * bx - ax * bz) * ny + (ax * by - ay * bx) * nz > 0;
        faces.push(...(front ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(k => corners[k]));
      }
  }
  const four = key => from.flatMap((i, k) => [...skins[k][key].subarray(4 * i, 4 * i + 4)]);
  return {
    points: Float32Array.from(points),
    normals: Float32Array.from(normals),
    local: Float32Array.from(local),
    barbs: Float32Array.from(barbs),
    owner: Uint32Array.from(owner),
    faces: Uint32Array.from(faces),
    bones: Uint16Array.from(four('bones')),
    weights: Float32Array.from(four('weights')),
    binds: new Map(skins.filter((skin, k) => skins.indexOf(skin) === k).flatMap(({binds}) => [...binds])),
  };
}
/** Where a place lies in the picture of the barbs. Straight on below the part that is squeezed there, for the faces are straight, too. */
function barbsAt(close, u, t) {
  const [x, y] = close(u, 0.42),
    [, top] = close(u, 1);
  return [x, 1 - y - ((top - y) * (t - 0.42)) / 0.58].map(value => Math.max(0, Math.min(1, value)));
}
const nearestOf = (points, u, t) =>
  points.reduce(
    (best, [a, b, i]) => {
      const far = (a - u) ** 2 + 4 * (b - t) ** 2;
      return far < best[0] ? [far, i] : best;
    },
    [Infinity, 0],
  )[1];

/**
 * Notes for each feather how much of it shows from around (`seen`, in square millimetres) and from where on (`low`).
 * `coat` holds the points of the cards in some poses, and `others` the meshes that stand in the way there.
 */
export function look(feathers, {local, owner, faces}, coat, others, {views = 140, size = 2000} = {}) {
  const high = GRID[1],
    most = feathers.length,
    grids = feathers.map(feather => (feather.grid ??= hides(feather))),
    marks = new Float64Array(most * high),
    top = new Float64Array(most),
    near = new Float32Array(size * size),
    who = new Int32Array(size * size),
    row = new Uint8Array(size * size);
  const reach = coat.reduce((most, points) => points.reduce((most, value) => Math.max(most, Math.abs(value)), most), 0),
    scale = size / 2.1 / reach,
    area = (1000 / scale) ** 2;
  for (let v = 0; v < views; v++) {
    const z = 1 - (2 * v + 1) / views,
      ring = Math.sqrt(1 - z * z),
      spin = v * Math.PI * (3 - Math.sqrt(5)),
      way = [ring * Math.cos(spin), ring * Math.sin(spin), z],
      pose = v % coat.length;
    const flat = Math.hypot(way[0], way[1]) || 1,
      side = [-way[1] / flat, way[0] / flat, 0],
      up = [-way[2] * side[1], way[2] * side[0], way[0] * side[1] - way[1] * side[0]];
    const turned = points => {
      const out = new Float32Array(points.length);
      for (let i = 0; i < points.length; i += 3) {
        const x = points[i],
          y = points[i + 1],
          z = points[i + 2];
        out[i] = (x * side[0] + y * side[1]) * scale + size / 2;
        out[i + 1] = (x * up[0] + y * up[1] + z * up[2]) * scale + size / 2;
        out[i + 2] = x * way[0] + y * way[1] + z * way[2];
      }
      return out;
    };
    near.fill(-Infinity);
    who.fill(-1);
    const draw = (p, faces, feather) => {
      for (let f = 0; f < faces.length; f += 3) {
        const ka = faces[f],
          kb = faces[f + 1],
          kc = faces[f + 2],
          i = 3 * ka,
          j = 3 * kb,
          k = 3 * kc,
          ax = p[i],
          ay = p[i + 1],
          bx = p[j],
          by = p[j + 1],
          cx = p[k],
          cy = p[k + 1],
          whole = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        if (!whole) continue;
        const grid = feather && grids[owner[ka]],
          left = Math.ceil(Math.min(ax, bx, cx)),
          right = Math.max(ax, bx, cx),
          bottom = Math.max(ay, by, cy);
        for (let y = Math.ceil(Math.min(ay, by, cy)); y <= bottom; y++)
          for (let x = left; x <= right; x++) {
            const a = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / whole,
              b = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / whole,
              c = 1 - a - b;
            if (a < 0 || b < 0 || c < 0) continue;
            const depth = a * p[i + 2] + b * p[j + 2] + c * p[k + 2],
              at = y * size + x;
            if (depth <= near[at]) continue;
            if (feather) {
              const t = a * local[2 * ka + 1] + b * local[2 * kb + 1] + c * local[2 * kc + 1];
              if (!hidden(grid, a * local[2 * ka] + b * local[2 * kb] + c * local[2 * kc], t)) continue;
              who[at] = owner[ka];
              row[at] = line(t);
            } else who[at] = -1;
            near[at] = depth;
          }
      }
    };
    for (const {points, faces} of others[pose]) draw(turned(points), faces, false);
    draw(turned(coat[pose]), faces, true);
    const now = new Float64Array(most);
    for (let at = 0; at < who.length; at++)
      if (who[at] >= 0) {
        marks[who[at] * high + row[at]]++;
        now[who[at]]++;
      }
    for (let k = 0; k < most; k++) top[k] = Math.max(top[k], now[k] * area);
  }
  feathers.forEach((feather, k) => {
    const list = marks.subarray(k * high, (k + 1) * high),
      all = list.reduce((sum, value) => sum + value, 0);
    let sum = 0,
      from = 0;
    while (from < high && sum + list[from] <= 0.02 * all) sum += list[from++];
    feather.seen = top[k];
    feather.low = feather.length < SMALL ? 0 : Math.max(0, (from / high) * 1.05 - 0.08);
  });
}

/** Gives every feather a place in one square picture. Those that lie side by side on the animal do so there, too. */
export function arrange(feathers, size) {
  const order = feathers.map(feather => ({feather, ahead: feather.place(0, 0.7)[0]})).sort((a, b) => a.ahead - b.ahead);
  /** Rows of feathers that are equally tall. */
  function put(scale) {
    const heights = new Map(),
      list = order.map(({feather}) => {
        const {width, length, low} = feather,
          fine = scale * detail(length),
          item = {
            feather,
            fine,
            w: Math.ceil(width * fine + 2 * marginOf(feather, fine)),
            h: Math.ceil((1 - low) * length * fine + 2 * marginOf(feather, fine)),
          };
        (heights.get(item.h) ?? heights.set(item.h, []).get(item.h)).push(item);
        return item;
      });
    let x = 0,
      y = 0,
      tall = 0;
    for (const h of [...heights.keys()].sort((a, b) => b - a))
      for (const item of heights.get(h)) {
        if (x + item.w > size) {
          x = 0;
          y += tall;
          tall = 0;
        }
        tall ||= h;
        item.x = x;
        item.y = y;
        x += item.w;
      }
    return y + tall <= size ? list : null;
  }
  let low = 0.1,
    high = 40,
    best;
  for (let round = 0; round < 16; round++) {
    const middle = (low + high) / 2,
      list = put(middle);
    if (list) {
      low = middle;
      best = list;
    } else high = middle;
  }
  for (const {feather, fine, x, y, w, h} of best) Object.assign(feather, {rect: [x, y, w, h], fine});
  return low;
}
/** The small feathers of the face are seen from closest by. Lengths in millimetres, and how fine their pictures are. */
const DETAIL = [
  [0, 1.9],
  [4, 1.9],
  [11, 1.4],
  [26, 1.1],
  [45, 1],
  [Infinity, 1],
];
function detail(length) {
  const k = DETAIL.findIndex(([to]) => length < to),
    [[a, p], [b, q]] = [DETAIL[k - 1], DETAIL[k]];
  return b === Infinity ? q : p + ((q - p) * (length - a)) / (b - a);
}
/** Writes to `place` where the points of the cards lie in the picture. The tips point up. */
export function settle(sheet, feathers, size) {
  const by = new Map(feathers.map(feather => [feather.number, feather]));
  sheet.place = new Float32Array(sheet.local.length);
  sheet.owner.forEach((number, i) => {
    const feather = by.get(number),
      {
        rect: [x, y, w],
        width,
        length,
        fine,
      } = feather;
    sheet.place[2 * i] = (x + w / 2 + ((sheet.local[2 * i] * width) / 2) * fine) / size;
    sheet.place[2 * i + 1] = (y + marginOf(feather, fine) + (1 - sheet.local[2 * i + 1]) * length * fine) / size;
  });
  return sheet;
}

/**
 * How much light gets down between the feathers, for every texel of their picture. Short rays say how much of the sky
 * the feathers around a place take away, on average over some `poses`: where the points of the cards are in them. A place
 * that is covered in all of them is like the places near by, and light farther in: when feathers slide a bit, and one cuts
 * through another, nothing dark shows.
 */
export function nooks(feathers, sheet, poses, size) {
  const sum = new Float32Array(size * size),
    count = new Uint8Array(size * size);
  poses.forEach((points, k) =>
    light(feathers, sheet, points, size, 2.4 * k, (texel, value) => {
      if (value > 0.2) {
        sum[texel] += value;
        count[texel]++;
      }
    }),
  );
  const known = sum.map((value, texel) => (count[texel] ? value / count[texel] : 0)),
    full = known.slice(),
    smooth = new Float32Array(sum.length).fill(1);
  /** The mean of what lies around a texel on the same feather. */
  const around = ({rect: [left, top, w, h]}, x, y, reach, from, weight) => {
    let all = 0,
      shares = 0;
    for (let v = Math.max(top, y - reach); v <= Math.min(top + h - 1, y + reach); v++)
      for (let u = Math.max(left, x - reach); u <= Math.min(left + w - 1, x + reach); u++) {
        const share = weight(u - x, v - y, v * size + u);
        all += share * from[v * size + u];
        shares += share;
      }
    return shares ? all / shares : 0.8;
  };
  const each = work => {
    for (const feather of feathers) {
      const {
        rect: [left, top, w, h],
      } = feather;
      for (let y = top; y < top + h; y++) for (let x = left; x < left + w; x++) work(feather, x, y, y * size + x);
    }
  };
  each((feather, x, y, texel) => {
    if (!count[texel])
      full[texel] = around(feather, x, y, 3, known, (dx, dy, at) => (count[at] ? 1 / (dx * dx + dy * dy) ** 2 : 0));
  });
  // A few rays give a rough picture, so neighbours share what they found.
  each((feather, x, y, texel) => {
    smooth[texel] = around(feather, x, y, 1, full, (dx, dy) => (dx ? 1 : 2) * (dy ? 1 : 2));
  });
  return smooth;
}
/** The cards of some feathers, sorted so that rays quickly find what is in their way. The cards stand at these `points`. */
function field(feathers, {local, owner, faces}, points, {reach = 0.008, cell = 0.004} = {}) {
  const grids = new Map(feathers.map(feather => [feather.number, (feather.grid ??= hides(feather))])),
    count = faces.length / 3,
    all = Float64Array.from({length: 3 * faces.length}, (_, k) => points[3 * faces[(k / 3) | 0] + (k % 3)]),
    at = Float32Array.from({length: 2 * faces.length}, (_, k) => local[2 * faces[k >> 1] + (k % 2)]),
    number = Uint32Array.from({length: count}, (_, t) => owner[faces[3 * t]]);
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < all.length; k++) {
    low[k % 3] = Math.min(low[k % 3], all[k] - 1e-6);
    high[k % 3] = Math.max(high[k % 3], all[k]);
  }
  // Which faces lie in which cell of a grid through space.
  const [nx, ny, nz] = [0, 1, 2].map(c => Math.floor((high[c] - low[c]) / cell) + 1),
    first = new Uint32Array(nx * ny * nz + 1);
  const each = (t, call) => {
    const [x, y, z] = [0, 1, 2].map(c => {
      const a = all[9 * t + c],
        b = all[9 * t + 3 + c],
        d = all[9 * t + 6 + c];
      return [Math.floor((Math.min(a, b, d) - low[c]) / cell), Math.floor((Math.max(a, b, d) - low[c]) / cell)];
    });
    for (let i = x[0]; i <= x[1]; i++)
      for (let j = y[0]; j <= y[1]; j++) for (let k = z[0]; k <= z[1]; k++) call((i * ny + j) * nz + k);
  };
  for (let t = 0; t < count; t++) each(t, k => first[k + 1]++);
  for (let k = 0; k < first.length - 1; k++) first[k + 1] += first[k];
  const held = new Uint32Array(first.at(-1)),
    next = first.slice();
  for (let t = 0; t < count; t++)
    each(t, k => {
      held[next[k]++] = t;
    });

  /** Which card a ray hit last, and where on its feather. */
  const hit = {face: -1, place: [0, 0]};
  /** How far a ray gets before it hits another feather than its `own`. */
  function free(ox, oy, oz, dx, dy, dz, own) {
    hit.face = -1;
    let best = reach,
      x = Math.floor((ox - low[0]) / cell),
      y = Math.floor((oy - low[1]) / cell),
      z = Math.floor((oz - low[2]) / cell);
    const sx = dx > 0 ? 1 : -1,
      sy = dy > 0 ? 1 : -1,
      sz = dz > 0 ? 1 : -1,
      gx = cell / Math.max(1e-9, Math.abs(dx)),
      gy = cell / Math.max(1e-9, Math.abs(dy)),
      gz = cell / Math.max(1e-9, Math.abs(dz));
    let tx = ((dx > 0 ? x + 1 : x) * cell + low[0] - ox) / (dx || 1e-9),
      ty = ((dy > 0 ? y + 1 : y) * cell + low[1] - oy) / (dy || 1e-9),
      tz = ((dz > 0 ? z + 1 : z) * cell + low[2] - oz) / (dz || 1e-9);
    for (;;) {
      if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz) {
        const k = (x * ny + y) * nz + z;
        for (let h = first[k]; h < first[k + 1]; h++) {
          const t = held[h];
          if (number[t] === own) continue;
          const i = 9 * t,
            ax = all[i],
            ay = all[i + 1],
            az = all[i + 2],
            e1x = all[i + 3] - ax,
            e1y = all[i + 4] - ay,
            e1z = all[i + 5] - az,
            e2x = all[i + 6] - ax,
            e2y = all[i + 7] - ay,
            e2z = all[i + 8] - az;
          const px = dy * e2z - dz * e2y,
            py = dz * e2x - dx * e2z,
            pz = dx * e2y - dy * e2x,
            whole = e1x * px + e1y * py + e1z * pz;
          if (Math.abs(whole) < 1e-16) continue;
          const wx = ox - ax,
            wy = oy - ay,
            wz = oz - az,
            b = (wx * px + wy * py + wz * pz) / whole;
          if (b < 0 || b > 1) continue;
          const qx = wy * e1z - wz * e1y,
            qy = wz * e1x - wx * e1z,
            qz = wx * e1y - wy * e1x,
            c = (dx * qx + dy * qy + dz * qz) / whole;
          if (c < 0 || b + c > 1) continue;
          const far = (e2x * qx + e2y * qy + e2z * qz) / whole,
            a = 1 - b - c,
            j = 6 * t;
          if (far <= 0 || far >= best) continue;
          const u = a * at[j] + b * at[j + 2] + c * at[j + 4],
            v = a * at[j + 1] + b * at[j + 3] + c * at[j + 5];
          if (hidden(grids.get(number[t]), u, v)) {
            best = far;
            hit.face = t;
            hit.place[0] = u;
            hit.place[1] = v;
          }
        }
      }
      const step = Math.min(tx, ty, tz);
      if (step >= best) return best;
      if (tx === step) {
        x += sx;
        tx += gx;
      } else if (ty === step) {
        y += sy;
        ty += gy;
      } else {
        z += sz;
        tz += gz;
      }
    }
  }
  return {all, number, hit, free};
}
/** Looks along the rays from every texel in one pose, and calls found(texel, how much of the sky is free). */
function light(feathers, sheet, points, size, spin, found, {reach = 0.008, rays = 10} = {}) {
  const {place, faces} = sheet,
    {all, number, free} = field(feathers, sheet, points, {reach});
  // Directions over the half ball. Many of them are low, because it is the near edges that count.
  const ways = Array.from({length: rays}, (_, k) => {
    const up = (((k * 3) % rays) + 0.5) / rays,
      out = Math.sqrt(1 - up * up),
      turn = spin + k * Math.PI * (3 - Math.sqrt(5));
    return [out * Math.cos(turn), out * Math.sin(turn), up];
  });
  eachTexel(place, faces, size, size, (texel, f, a, b, c) => {
    const [i, j, k] = [(9 * f) / 3, (9 * f) / 3 + 3, (9 * f) / 3 + 6];
    let sX = all[j] - all[i],
      sY = all[j + 1] - all[i + 1],
      sZ = all[j + 2] - all[i + 2];
    const wide = Math.hypot(sX, sY, sZ) || 1;
    sX /= wide;
    sY /= wide;
    sZ /= wide;
    const tX = all[k] - all[i],
      tY = all[k + 1] - all[i + 1],
      tZ = all[k + 2] - all[i + 2];
    let nX = sY * tZ - sZ * tY,
      nY = sZ * tX - sX * tZ,
      nZ = sX * tY - sY * tX;
    const long = Math.hypot(nX, nY, nZ) || 1;
    nX /= long;
    nY /= long;
    nZ /= long;
    const bX = nY * sZ - nZ * sY,
      bY = nZ * sX - nX * sZ,
      bZ = nX * sY - nY * sX,
      at = e => a * all[i + e] + b * all[j + e] + c * all[k + e],
      x = at(0) + 1e-4 * nX,
      y = at(1) + 1e-4 * nY,
      z = at(2) + 1e-4 * nZ;
    let sum = 0;
    for (let w = 0; w < rays; w++) {
      const [p, q, r] = ways[w];
      sum += Math.max(
        0,
        (2 *
          free(x, y, z, p * sX + q * bX + r * nX, p * sY + q * bY + r * nY, p * sZ + q * bZ + r * nZ, number[f / 3])) /
          reach -
          1,
      ); // What is near counts most.
      if (w === 3 && sum < 0.5) return found(texel, 0); // Something lies right on it.
    }
    found(texel, sum / rays);
  });
}

/**
 * Paints one picture for all feathers: their colors, darker where little light gets down to them, and a fourth channel
 * that says how much they hide of what lies behind them. `light` is what `nooks` gave.
 */
export function plumage(feathers, size, light) {
  const picture = {width: size, height: size, channels: 4, values: new Float32Array(4 * size * size)},
    used = new Uint8Array(size * size),
    shades = new Map(feathers.map(({color}) => [color, sampler(color)])),
    N = 3,
    sum = [0, 0, 0];
  for (const feather of feathers) {
    const {
        rect: [left, top, w, h],
        width,
        length,
        fine,
        at,
        color,
        points,
        skin,
      } = feather,
      shade = shades.get(color),
      margin = marginOf(feather, fine),
      deep = Math.min(1, length / 40),
      open = Math.min(1, 1.1 * points.reduce((most, [, , i]) => Math.max(most, skin.open[i]), 0));
    for (let y = top; y < top + h; y++)
      for (let x = left; x < left + w; x++) {
        const texel = y * size + x;
        let hides = 0;
        sum.fill(0);
        for (let k = 0; k < N * N; k++) {
          const u = ((x + ((k % N) + 0.5) / N - left - w / 2) / fine / width) * 2,
            t = 1 - (y + (Math.floor(k / N) + 0.5) / N - top - margin) / fine / length,
            [p, q] = at(Math.max(-1, Math.min(1, u)), Math.max(0, Math.min(1, t)));
          for (let c = 0; c < 3; c++) sum[c] += shade(p, 1 - q, c) / N / N;
          hides += cover(feather, u, t) / N / N;
        }
        // Large feathers stand out farther and throw deeper shadows. Pale ones pass light on to each other, so the gaps between them don't get black.
        const there =
          DARK +
          (1 - DARK) * Math.max(0, Math.min(1, (light[texel] - 0.3 - 0.25 * deep) / (0.55 - 0.15 * deep))) * open;
        for (let c = 0; c < 3; c++)
          picture.values[4 * texel + c] = shown((sum[c] * there) / (1 - 0.7 * Math.min(1, sum[c]) * (1 - there)));
        picture.values[4 * texel + 3] = hides;
        used[texel] = 1;
      }
  }
  fillGaps(picture, used);
  // The color has to stay where nothing shows, or small copies turn dark at the edges. So nothing is all clear.
  for (let k = 0; k < used.length; k++)
    picture.values[4 * k + 3] = used[k] ? Math.max(1 / 255, picture.values[4 * k + 3]) : 1 / 255;
  return picture;
}
/** The light that gets everywhere. */
const DARK = 0.25;

/** The finest barbs, which all feathers share: how light they are. Four fifths stand for the mean. */
export async function barbs(build) {
  const {width, height, values} = await readPicture(join(build, 'textures', 'barbs.png')),
    out = {width, height, channels: 1, values: new Float32Array(width * height)};
  for (let k = 0; k < out.values.length; k++)
    out.values[k] =
      0.8 + 0.8 * TONE * ((0.79 + (0.42 * values[3 * k]) / 255) * (1 - (0.24 * values[3 * k + 2]) / 255) - 1);
  return out;
}
