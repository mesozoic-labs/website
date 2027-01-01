// Paints the pictures that lie on a skin: its colors, how it leans at every texel, how rough it is and how much sky it sees.
import {use} from './use.mjs';

const {default: sharp} = await use('sharp');

/** Reads a picture row by row from the top. Reliefs hold one channel, often of 16 bits. `most` is the number for white. */
export async function readPicture(file, channels = 3) {
  const deep = channels === 1 && (await sharp(file).metadata()).depth === 'ushort';
  const {data, info} = await sharp(file)
    .toColourspace(channels > 1 ? 'srgb' : deep ? 'grey16' : 'b-w')
    .removeAlpha()
    .raw({depth: deep ? 'ushort' : 'uchar'})
    .toBuffer({resolveWithObject: true});
  if (info.channels !== channels) throw new Error(`${file} has ${info.channels} channels instead of ${channels}.`);
  return {
    width: info.width,
    height: info.height,
    channels,
    values: deep ? new Uint16Array(data.buffer, data.byteOffset, data.length / 2) : data,
    most: deep ? 65535 : 255,
  };
}
const blank = (size, channels) => ({
  width: size,
  height: size,
  channels,
  values: new Float32Array(size * size * channels),
});

/** Packs a painted picture, with numbers from 0 to 1, as WebP. */
export function webp({width, height, channels, values}, {size = width, ...options}) {
  const bytes = Buffer.alloc(values.length);
  for (let k = 0; k < values.length; k++) bytes[k] = Math.max(0, Math.min(255, Math.round(255 * values[k])));
  let image = sharp(bytes, {raw: {width, height, channels}});
  if (size !== width) image = image.resize(size, Math.round((size * height) / width), {kernel: 'mitchell'});
  return image.webp({effort: 6, smartSubsample: true, ...options}).toBuffer();
}

/** Calls paint(texel, face, a, b, c) for every texel whose middle lies on a face. a, b and c are the shares of its corners. */
export function eachTexel(uv, faces, width, height, paint) {
  for (let f = 0; f < faces.length; f += 3) {
    const i = 2 * faces[f],
      j = 2 * faces[f + 1],
      k = 2 * faces[f + 2];
    const ax = uv[i] * width - 0.5,
      ay = uv[i + 1] * height - 0.5,
      bx = uv[j] * width - 0.5,
      by = uv[j + 1] * height - 0.5,
      cx = uv[k] * width - 0.5,
      cy = uv[k + 1] * height - 0.5;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (!area) continue;
    const top = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 1e-6)),
      bottom = Math.min(height - 1, Math.floor(Math.max(ay, by, cy) + 1e-6));
    const left = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-6)),
      right = Math.min(width - 1, Math.floor(Math.max(ax, bx, cx) + 1e-6));
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const a = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area,
          b = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area,
          c = 1 - a - b;
        if (a >= -1e-5 && b >= -1e-5 && c >= -1e-5) paint(y * width + x, f, a, b, c);
      }
  }
}

/** Gives texels that no face uses the colors around them, so that small copies of the picture stay clean at the seams. */
export function fillGaps({width, height, channels, values}, used) {
  if (width < 2 || height < 2) return;
  const w = width >> 1,
    h = height >> 1,
    small = {width: w, height: h, channels, values: new Float32Array(w * h * channels)},
    filled = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let count = 0;
      const to = (y * w + x) * channels;
      for (const at of [
        2 * y * width + 2 * x,
        2 * y * width + 2 * x + 1,
        (2 * y + 1) * width + 2 * x,
        (2 * y + 1) * width + 2 * x + 1,
      ])
        if (used[at]) {
          count++;
          for (let c = 0; c < channels; c++) small.values[to + c] += values[at * channels + c];
        }
      if (count) {
        filled[y * w + x] = 1;
        for (let c = 0; c < channels; c++) small.values[to + c] /= count;
      }
    }
  fillGaps(small, filled);
  // Between the middles of the small copy's texels, the colors run into each other.
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const at = y * width + x;
      if (used[at]) continue;
      const u = Math.max(0, Math.min(w - 1, (x - 0.5) / 2)),
        v = Math.max(0, Math.min(h - 1, (y - 0.5) / 2)),
        left = Math.floor(u),
        top = Math.floor(v),
        right = Math.min(w - 1, left + 1),
        bottom = Math.min(h - 1, top + 1);
      for (let c = 0; c < channels; c++) {
        const p = small.values,
          upper =
            p[(top * w + left) * channels + c] * (1 - u + left) + p[(top * w + right) * channels + c] * (u - left),
          lower =
            p[(bottom * w + left) * channels + c] * (1 - u + left) +
            p[(bottom * w + right) * channels + c] * (u - left);
        values[at * channels + c] = upper * (1 - v + top) + lower * (v - top);
      }
    }
}

/** What a picture shows between the middles of its texels. u and v run from 0 to 1. */
export function sampler({width, height, channels, values, most}) {
  return (u, v, c = 0) => {
    const x = Math.max(0, Math.min(width - 1, u * width - 0.5)),
      y = Math.max(0, Math.min(height - 1, v * height - 0.5)),
      left = Math.floor(x),
      top = Math.floor(y),
      right = Math.min(width - 1, left + 1),
      bottom = Math.min(height - 1, top + 1),
      a = x - left,
      b = y - top;
    return (
      ((values[(top * width + left) * channels + c] * (1 - a) + values[(top * width + right) * channels + c] * a) *
        (1 - b) +
        (values[(bottom * width + left) * channels + c] * (1 - a) +
          values[(bottom * width + right) * channels + c] * a) *
          b) /
      most
    );
  };
}

/** How a face lies in its picture: how the surface runs along u and along v, in metres for the whole width and height. */
function sides(points, uv, faces, f) {
  const i = faces[f],
    j = faces[f + 1],
    k = faces[f + 2],
    u1 = uv[2 * j] - uv[2 * i],
    v1 = uv[2 * j + 1] - uv[2 * i + 1],
    u2 = uv[2 * k] - uv[2 * i],
    v2 = uv[2 * k + 1] - uv[2 * i + 1];
  const size = u1 * v2 - u2 * v1 || 1e-12,
    along = [0, 0, 0],
    down = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const p = points[3 * j + c] - points[3 * i + c],
      q = points[3 * k + c] - points[3 * i + c];
    along[c] = (p * v2 - q * v1) / size;
    down[c] = (q * u1 - p * u2) / size;
  }
  return [along, down];
}
/** The directions in which u and v grow, square to a normal, and how large the picture is there. three.js works out the same for every pixel. */
function rising([ax, ay, az], [dx, dy, dz], [x, y, z]) {
  const size = (ay * dz - az * dy) * x + (az * dx - ax * dz) * y + (ax * dy - ay * dx) * z,
    way = Math.sign(size) || 1;
  return [
    way * (dy * z - dz * y),
    way * (dz * x - dx * z),
    way * (dx * y - dy * x),
    way * (y * az - z * ay),
    way * (z * ax - x * az),
    way * (x * ay - y * ax),
    Math.abs(size) || 1e-12,
  ];
}
/** The normal between the three corners of a face. */
function between(normals, faces, f, a, b, c) {
  const i = 3 * faces[f],
    j = 3 * faces[f + 1],
    k = 3 * faces[f + 2];
  const x = a * normals[i] + b * normals[j] + c * normals[k],
    y = a * normals[i + 1] + b * normals[j + 1] + c * normals[k + 1],
    z = a * normals[i + 2] + b * normals[j + 2] + c * normals[k + 2],
    size = Math.hypot(x, y, z) || 1;
  return [x / size, y / size, z / size];
}

const AROUND = Array.from({length: 6}, (_, k) => [
  Math.cos((k * Math.PI) / 3 + 0.3),
  Math.sin((k * Math.PI) / 3 + 0.3),
]);
/**
 * Paints the pictures that several skins share. Each skin brings its own: `color`, `relief` with the `depth` in metres
 * that white stands for, and `rough`, or the `roughness` of its hollows and its tops. `tint` is another color for some points, and how much it counts. `lit` darkens its pits, and `contrast` above 1
 * makes dark colors darker and light ones lighter. `fine` says how much of the finest scales shows. Its points lie at `uv` there and at
 * `place` in the new ones. `thin` is the same skin with fewer faces: it will lean like the full one.
 */
export function painted(skins, size) {
  const color = blank(size, 3),
    real = blank(size, 3),
    feel = blank(size, 3),
    count = new Uint8Array(size * size),
    hollow = new Float32Array(size * size).fill(1);
  for (const skin of skins) {
    const {
        points,
        normals,
        faces,
        uv,
        place,
        open,
        lit,
        relief,
        depth,
        tint,
        contrast = 1,
        fine,
        roughness: [low, top],
      } = skin,
      shade = sampler(skin.color),
      height = relief && sampler(relief),
      rough = skin.rough && sampler(skin.rough);
    const inside = relief && usedTexels(uv, faces, relief.width, relief.height),
      on = (u, v) => {
        const x = Math.floor(u * relief.width),
          y = Math.floor(v * relief.height);
        return x >= 0 && y >= 0 && x < relief.width && y < relief.height && inside[y * relief.width + x];
      };
    /** How much the relief rises while u or v grows. Nothing outside the skin counts. */
    const rise = (u, v, du, dv) => {
      const after = on(u + du, v + dv) ? 1 : 0,
        before = on(u - du, v - dv) ? 1 : 0;
      return after + before
        ? (depth * (height(u + after * du, v + after * dv) - height(u - before * du, v - before * dv))) /
            ((after + before) * (du + dv))
        : 0;
    };
    /** How much of the sky the relief leaves free here: its neighbours rise around it, seen in some directions and from near to far. */
    const hollows = (u, v) => {
      const here = height(u, v),
        wide = Math.hypot(...along),
        high = Math.hypot(...down);
      let free = 0;
      for (let d = 0; d < AROUND.length; d++) {
        let steep = 0;
        for (const far of [0.6, 1.6, 4]) {
          const reach = (far * wide) / relief.width,
            x = u + (AROUND[d][0] * reach) / wide,
            y = v + (AROUND[d][1] * reach) / high;
          if (on(x, y)) steep = Math.max(steep, (depth * (height(x, y) - here)) / reach);
        }
        free += 1 / (1 + steep * steep);
      }
      return free / AROUND.length;
    };
    let last = -1,
      along,
      down;
    // Four samples for each texel.
    eachTexel(place, faces, 2 * size, 2 * size, (sample, f, a, b, c) => {
      const x = sample % (2 * size),
        texel = (((sample - x) / (4 * size)) | 0) * size + (x >> 1),
        [i, j, k] = [faces[f], faces[f + 1], faces[f + 2]];
      const u = a * uv[2 * i] + b * uv[2 * j] + c * uv[2 * k],
        v = a * uv[2 * i + 1] + b * uv[2 * j + 1] + c * uv[2 * k + 1],
        n = between(normals, faces, f, a, b, c);
      if (relief) {
        if (f !== last) {
          [along, down] = sides(points, uv, faces, f);
          last = f;
        }
        const right = rise(u, v, 1 / relief.width, 0),
          lower = rise(u, v, 0, 1 / relief.height),
          frame = rising(along, down, n);
        for (let e = 0; e < 3; e++) n[e] -= (right * frame[e] + lower * frame[3 + e]) / frame[6];
        const long = Math.hypot(...n);
        for (let e = 0; e < 3; e++) n[e] /= long;
      }
      const mixed = e => a * tint[4 * i + e] + b * tint[4 * j + e] + c * tint[4 * k + e],
        other = tint ? mixed(3) : 0,
        own = [shade(u, v, 0), shade(u, v, 1), shade(u, v, 2)];
      const light =
        (a * lit[i] + b * lit[j] + c * lit[k]) *
        ((0.21 * own[0] + 0.72 * own[1] + 0.07 * own[2]) / 0.55) ** (contrast - 1);
      for (let e = 0; e < 3; e++) {
        color.values[3 * texel + e] += light * (other ? own[e] * (1 - other) + mixed(e) : own[e]);
        real.values[3 * texel + e] += n[e];
      }
      if (!count[texel] && relief) hollow[texel] = hollows(u, v);
      feel.values[3 * texel] += (a * open[i] * lit[i] + b * open[j] * lit[j] + c * open[k] * lit[k]) * hollow[texel];
      feel.values[3 * texel + 1] += Math.max(
        other,
        rough ? rough(u, v) : relief ? low + (top - low) * height(u, v) : top,
      );
      if (fine) feel.values[3 * texel + 2] += a * fine[i] + b * fine[j] + c * fine[k];
      count[texel]++;
    });
  }
  for (const {values} of [color, real, feel])
    for (let k = 0; k < values.length; k++) values[k] /= count[Math.floor(k / 3)] || 1;
  const lean = leaning(
    skins.map(({thin}) => thin),
    real,
    count,
  );
  for (const picture of [color, feel]) fillGaps(picture, count);
  return {color, lean, feel};
}
/** Marks the texels whose middle lies on a face. */
export function usedTexels(uv, faces, width, height) {
  const used = new Uint8Array(width * height);
  eachTexel(uv, faces, width, height, texel => {
    used[texel] = 1;
  });
  return used;
}
/** A normal map: how `real` directions look from the smooth surface of meshes with fewer faces. */
function leaning(meshes, real, known) {
  const {width, height} = real,
    out = blank(width, 3),
    used = new Uint8Array(width * height);
  for (const {points, normals, faces, place, plain} of meshes) {
    let last = -1,
      along,
      down;
    eachTexel(place, faces, width, height, (texel, f, a, b, c) => {
      if (!known[texel]) return;
      if (plain) {
        out.values.set([0.5, 0.5, 1], 3 * texel);
        used[texel] = 1;
        return;
      }
      if (f !== last) {
        [along, down] = sides(points, place, faces, f);
        last = f;
      }
      const n = between(normals, faces, f, a, b, c),
        [tx, ty, tz, bx, by, bz] = rising(along, down, n),
        x = real.values[3 * texel],
        y = real.values[3 * texel + 1],
        z = real.values[3 * texel + 2];
      const tt = tx * tx + ty * ty + tz * tz,
        bb = bx * bx + by * by + bz * bz,
        tb = tx * bx + ty * by + tz * bz,
        longer = Math.sqrt(Math.max(tt, bb)),
        share = tt * bb - tb * tb || 1e-30;
      const t = x * tx + y * ty + z * tz,
        u = x * bx + y * by + z * bz;
      // Green points to the top of the picture, as the 3D file format wants it.
      const right = (longer * (bb * t - tb * u)) / share,
        up = (-longer * (tt * u - tb * t)) / share,
        away = Math.max(0.08, x * n[0] + y * n[1] + z * n[2]),
        size = Math.hypot(right, up, away);
      out.values[3 * texel] = 0.5 + (0.5 * right) / size;
      out.values[3 * texel + 1] = 0.5 + (0.5 * up) / size;
      out.values[3 * texel + 2] = 0.5 + (0.5 * away) / size;
      used[texel] = 1;
    });
  }
  fillGaps(out, used);
  return out;
}

/**
 * How much of the sky each point sees past the other parts, from 0 to 1, on average over some poses. The sky is looked
 * at from many sides: for each, a picture of how near the nearest faces are says which points are hidden.
 */
export function openness(meshes, poses, views = 240, size = 800) {
  const seen = meshes.map(({points}) => new Float32Array(points.length / 3)),
    whole = seen.map(list => new Float32Array(list.length)),
    near = new Float32Array(size * size);
  let reach = 0;
  for (const pose of poses)
    for (const {points} of pose) for (const value of points) reach = Math.max(reach, Math.abs(value));
  const scale = size / 2.04 / reach;
  for (let v = 0; v < views; v++) {
    // Evenly spread directions, along a spiral around the ball. The poses take turns.
    const z = 1 - (2 * v + 1) / views,
      ring = Math.sqrt(1 - z * z),
      turn = v * Math.PI * (3 - Math.sqrt(5)),
      way = [ring * Math.cos(turn), ring * Math.sin(turn), z];
    const flat = Math.hypot(way[0], way[1]) || 1,
      side = [-way[1] / flat, way[0] / flat, 0],
      up = [-way[2] * side[1], way[2] * side[0], way[0] * side[1] - way[1] * side[0]];
    const pose = poses[v % poses.length],
      shown = pose.map(({points}) => {
        const out = new Float32Array(points.length);
        for (let i = 0; i < points.length; i += 3) {
          const x = points[i],
            y = points[i + 1],
            z = points[i + 2];
          out[i] = (x * side[0] + y * side[1] + z * side[2]) * scale + size / 2;
          out[i + 1] = (x * up[0] + y * up[1] + z * up[2]) * scale + size / 2;
          out[i + 2] = x * way[0] + y * way[1] + z * way[2];
        }
        return out;
      });
    near.fill(-Infinity);
    meshes.forEach(({faces}, m) => {
      const p = shown[m];
      for (let f = 0; f < faces.length; f += 3) {
        const i = 3 * faces[f],
          j = 3 * faces[f + 1],
          k = 3 * faces[f + 2],
          ax = p[i],
          ay = p[i + 1],
          bx = p[j],
          by = p[j + 1],
          cx = p[k],
          cy = p[k + 1],
          area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        if (!area) continue;
        const left = Math.ceil(Math.min(ax, bx, cx)),
          right = Math.max(ax, bx, cx),
          bottom = Math.max(ay, by, cy);
        for (let y = Math.ceil(Math.min(ay, by, cy)); y <= bottom; y++)
          for (let x = left; x <= right; x++) {
            const a = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area,
              b = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area;
            if (a < 0 || b < 0 || a + b > 1) continue;
            const depth = a * p[i + 2] + b * p[j + 2] + (1 - a - b) * p[k + 2];
            if (depth > near[y * size + x]) near[y * size + x] = depth;
          }
      }
    });
    meshes.forEach((_, m) => {
      const p = shown[m],
        {normals} = pose[m];
      for (let i = 0; i < p.length; i += 3) {
        const facing = normals[i] * way[0] + normals[i + 1] * way[1] + normals[i + 2] * way[2];
        if (facing <= 0) continue;
        // Where the surface leans away, one texel of the picture reaches deeper.
        const slack = (1 + 1.5 * Math.min(4, Math.sqrt(1 - Math.min(1, facing * facing)) / facing)) / scale;
        whole[m][i / 3] += facing;
        if (p[i + 2] > near[Math.round(p[i + 1]) * size + Math.round(p[i])] - slack) seen[m][i / 3] += facing;
      }
    });
  }
  return seen.map((list, m) => list.map((value, i) => (whole[m][i] ? value / whole[m][i] : 1)));
}
