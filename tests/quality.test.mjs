// Whether every device ends with a view that it can draw smoothly, and none with less than it could: npm test
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Quality} from '../src/quality.ts';

/** A device that needs `fixed` seconds for each picture and `points` more for all points at a sharpness of 1. It shows a picture only at each tick of its screen. */
function visit({screen, fixed, points, tick = 1 / 60, halt = 0, minutes = 1}) {
  const quality = new Quality(screen);
  let seconds = 0,
    count = 0,
    last = 0;
  while (seconds < minutes * 60) {
    let needed = fixed + points * quality.ratio ** 2 * (quality.plain ? 0.75 : 1);
    if (halt && ++count % 50 === 0) needed += halt;
    const took = tick * Math.ceil(needed / tick - 1e-6);
    seconds += took;
    if (quality.watch(took)) last = seconds;
  }
  return {ratio: quality.ratio, plain: quality.plain, last};
}

test('a fast device keeps the sharpest view', () => {
  assert.deepEqual(visit({screen: 3, fixed: 0.004, points: 0.002}), {ratio: 2, plain: false, last: 0});
  assert.deepEqual(visit({screen: 1, fixed: 0.004, points: 0.002}), {ratio: 1, plain: false, last: 0});
});

test('short halts change nothing', () => {
  assert.deepEqual(visit({screen: 2, fixed: 0.004, points: 0.002, halt: 0.3}), {ratio: 2, plain: false, last: 0});
});

test('one long halt changes nothing, whenever it comes', () => {
  // As when the computer has something else to do. The last one of these devices first finds out that it draws only 30 pictures a second.
  for (const [screen, tick] of [
    [2, 1 / 60],
    [1, 1 / 60],
    [2, 1 / 30],
  ])
    for (let before = 0; before < 60; before++) {
      const quality = new Quality(screen),
        go = pictures => {
          for (let k = 0; k < pictures; k++) quality.watch(tick);
        };
      go(600 + before);
      quality.watch(1);
      go(60);
      assert.deepEqual(
        [quality.ratio, quality.plain],
        [screen, false],
        `${Math.round(1 / tick)} pictures a second, after ${before}`,
      );
    }
});

test('a phone or a laptop that spares its battery draws 30 pictures a second and stays sharp', () => {
  for (const screen of [3, 1]) {
    const {ratio, plain, last} = visit({screen, fixed: 0.004, points: 0.002, tick: 1 / 30});
    assert.deepEqual([ratio, plain], [Math.min(2, screen), false]);
    assert.ok(last < 10, `${last.toFixed(0)} s`);
  }
});

test('if such a phone also has a slow chip, it draws as much as that one can', () => {
  const [fixed, points] = [0.004, 0.02],
    {ratio, plain, last} = visit({screen: 3, fixed, points, tick: 1 / 30});
  assert.ok(fixed + points * ratio ** 2 * (plain ? 0.75 : 1) <= 1 / 30, `ratio ${ratio}, plain ${plain}`);
  assert.ok(last < 15, `${last.toFixed(0)} s`);
});

test('a laptop that draws only 40 pictures a second gives up some sharpness for a smooth walk', () => {
  const [fixed, points] = [0.006, 0.014],
    {ratio, plain} = visit({screen: 1, fixed, points, tick: 0.001});
  assert.ok(fixed + points * ratio ** 2 * (plain ? 0.75 : 1) < 1 / 42 && ratio > 0.7, `ratio ${ratio}, plain ${plain}`);
});

test('a slow device gets smooth within ten seconds', () => {
  for (const [fixed, points] of [
    [0.004, 0.012],
    [0.01, 0.02],
    [0.006, 0.05],
  ]) {
    const {ratio, plain, last} = visit({screen: 3, fixed, points}),
      needs = fixed + points * ratio ** 2 * (plain ? 0.75 : 1);
    assert.ok(needs < 1 / 26, `${(needs * 1000).toFixed(0)} ms for each picture`);
    assert.ok(last < 10, `${last.toFixed(0)} s`);
  }
});

test('one that is much too slow goes down to the least at once, and then rests', () => {
  const {ratio, plain, last} = visit({screen: 2, fixed: 0.3, points: 0.5});
  assert.deepEqual([ratio, plain], [0.6, true]);
  assert.ok(last < 25, `${last.toFixed(0)} s`);
});
