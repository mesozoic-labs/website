import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {BESIDE, RIVER, rowsBeside} from '../src/terrain.ts';

const {ground} = JSON.parse(readFileSync('places/dry_river/place.json', 'utf8'));

test('the middle and outer river nets reach both ends without doubling back', () => {
  const rows = rowsBeside(ground.banks.between),
    end = RIVER.at(-1)[0],
    hole = RIVER[0][0] - 2 * RIVER[1][1];
  assert.equal(rows[0], -end);
  assert.equal(rows.at(-1), end);
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i] > rows[i - 1], `reversed strip at ${rows[i]} m`);
  for (const side of [-1, 1]) {
    assert.ok(rows.includes(side * hole), 'missing edge of the finer net');
    assert.ok(
      rows.some(z => side * z > hole && side * z < RIVER[0][0]),
      'no overlap at the join',
    );
  }
});

test('both riverbanks have a row for every offset followed by the shader', () => {
  const rows = rowsBeside(ground.banks.between);
  for (const [from, to] of ground.banks.between) {
    const middle = (from + to) / 2;
    for (const offset of BESIDE) assert.ok(rows.includes(middle + Math.sign(middle) * offset));
  }
});
