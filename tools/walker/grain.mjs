// Draws scales that are too fine for the pictures of a large animal: one small picture of them repeats all over its skin.
import {usedTexels} from './paint.mjs';

/**
 * Scales like pebbles, `count` along each side of a picture that repeats without a seam. Red and green say how they
 * lean, half meaning not at all, and blue how bright they are, half being the color of the skin.
 */
export function pebbles(size, count) {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    wrap = (k, most) => ((k % most) + most) % most;
  // One scale lies somewhere in each cell of a grid. Every other row is shifted by half a cell.
  const spots = Array.from({length: count * count}, (_, k) => ({
    x: (k % count) + 0.5 * (Math.floor(k / count) % 2) + 0.76 * random(),
    y: Math.floor(k / count) + 0.76 * random(),
    bright: 0.9 + 0.2 * random(),
    high: 0.6 + 0.4 * random(),
  }));
  const high = new Float32Array(size * size),
    values = new Float32Array(3 * size * size);
  for (let v = 0; v < size; v++)
    for (let u = 0; u < size; u++) {
      const x = ((u + 0.5) * count) / size,
        y = ((v + 0.5) * count) / size,
        near = [];
      for (let j = Math.floor(y) - 2; j <= y + 2; j++)
        for (let i = Math.floor(x) - 3; i <= x + 2; i++) {
          const spot = spots[wrap(j, count) * count + wrap(i, count)];
          near.push({spot, x: spot.x + i - wrap(i, count) - x, y: spot.y + j - wrap(j, count) - y});
        }
      const [own, ...others] = near.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
      // How far it is to the groove between this scale and the next.
      const far = Math.min(
        ...others
          .slice(0, 9)
          .map(
            other =>
              (other.x ** 2 + other.y ** 2 - own.x ** 2 - own.y ** 2) /
              2 /
              Math.hypot(other.x - own.x, other.y - own.y),
          ),
      );
      const up = Math.min(1, far / 0.32),
        dome = up * (2 - up);
      high[v * size + u] = dome * own.spot.high;
      values[3 * (v * size + u) + 2] = 0.5 * (0.78 + 0.34 * dome) * own.spot.bright;
    }
  const at = (u, v) => high[wrap(v, size) * size + wrap(u, size)],
    steep = (0.085 * size) / count / 2; // Twelve times as wide as high.
  for (let v = 0; v < size; v++)
    for (let u = 0; u < size; u++) {
      const to = 3 * (v * size + u);
      values[to] = 0.5 - 0.5 * steep * (at(u + 1, v) - at(u - 1, v));
      values[to + 1] = 0.5 + 0.5 * steep * (at(u, v + 1) - at(u, v - 1));
    }
  return {width: size, height: size, channels: 3, values};
}

/** Texels around a point, evenly spread as far as large scales reach. */
const AROUND = Array.from({length: 40}, (_, k) =>
  [20 * Math.sqrt((k + 0.5) / 40) * Math.cos(2.4 * k), 20 * Math.sqrt((k + 0.5) / 40) * Math.sin(2.4 * k)].map(
    Math.round,
  ),
);
/** How much room the relief leaves for finer scales at each point of a skin, from 0 to 1. Where it draws large scales or folds itself, there is none. */
export function roomIn({uv, faces, relief: {width, height, values, most}, depth}) {
  const used = usedTexels(uv, faces, width, height);
  return Float32Array.from({length: uv.length / 2}, (_, i) => {
    let count = 0,
      sum = 0,
      squares = 0;
    for (const [dx, dy] of AROUND) {
      const x = Math.floor(uv[2 * i] * width) + dx,
        y = Math.floor(uv[2 * i + 1] * height) + dy;
      // The finest scales of the relief are as wide as two texels. On average over five they vanish.
      let inside = 0,
        high = 0;
      for (let v = Math.max(0, y - 2); v <= y + 2 && v < height; v++)
        for (let u = Math.max(0, x - 2); u <= x + 2 && u < width; u++)
          if (used[v * width + u]) {
            inside++;
            high += values[v * width + u];
          }
      if (inside > 12) {
        high *= depth / most / inside;
        count++;
        sum += high;
        squares += high * high;
      }
    }
    const spread = Math.sqrt(Math.max(0, squares / count - (sum / count) ** 2)) || 0;
    return Math.max(0, Math.min(1, (0.00022 - spread) / 0.00012));
  });
}
