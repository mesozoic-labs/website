/** package.json holds the site's version number, and CHANGELOG.md says what is new in it. */

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const {version} = JSON.parse(read('package.json'));

test('package-lock.json has the same version number', () => {
  const lock = JSON.parse(read('package-lock.json'));
  assert.deepEqual(
    [lock.version, lock.packages[''].version],
    [version, version],
    '`npm install` copies the number from package.json',
  );
});

test('the newest version in the changelog is this one, with a date and its changes', () => {
  const newest = read('CHANGELOG.md')
    .split(/^## /m)
    .slice(1)
    .find(section => !section.startsWith('[Unreleased]'));
  const [heading, ...changes] = newest.split('\n');
  assert.ok(
    heading.startsWith(`[${version}] - `),
    `package.json says ${version}, but the newest version in CHANGELOG.md is "## ${heading}" and not "## [${version}] - <date>"`,
  );
  assert.match(heading, /\] - \d{4}-\d{2}-\d{2}/);
  assert.notEqual(changes.join('').trim(), '', `say in CHANGELOG.md what is new in ${version}`);
});
