/** Half width and spacing of the river's three nested nets, in metres. */
export const RIVER = [
  [20, 1],
  [48, 1],
  [130, 5],
];
/** How far from the edge of a bank the rows of the net lie that follow it, from the bed to the plain. Behind the edge there are enough of them for gullies. */
export const BESIDE = [-3.4, -1.6, -0.8, -0.45, -0.2, 0, 0.2, 0.45, 0.8, 1.6, 3.4, 5.8, 8.4, 11, 14, 17];
/**
 * The rows of a net that knows its banks, from its left end to its right one, with a hole this deep. On the bed they lie close enough for pools, on the plain far apart.
 * Beyond 100 m the haze hides everything.
 */
export function rowsBeside(banks: [number, number][]) {
  // The outer net fills only the sides of the middle one. Both need the same rows all the way to the horizon.
  const deep = RIVER[0][0] - 2 * RIVER[1][1],
    end = RIVER.at(-1)![0];
  const evenly = (from: number, to: number, gap: number) => {
    const count = Math.ceil((to - from) / gap);
    return Array.from({length: count + 1}, (_, j) => from + ((to - from) * j) / count);
  };
  const [left, right] = [-1, 1].map(side => {
    const bank = banks.map(ends => ends.map(z => z * side).sort((a, b) => a - b)).find(([near]) => near > 0);
    const beside = bank
      ? [
          ...evenly(deep, bank[0], 1.5),
          ...BESIDE.map(off => (bank[0] + bank[1]) / 2 + off),
          ...evenly(bank[1] + BESIDE.at(-1)!, 100, 12.5),
        ]
      : evenly(deep, 100, 2.25);
    return [...beside, end].map(z => z * side);
  });
  return [...left.reverse(), ...evenly(-deep, deep, 2.25).slice(1, -1), ...right];
}
