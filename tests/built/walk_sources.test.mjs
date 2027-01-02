// The archived lab commits include website/static/videos and the original
// species catalog. Keep each film, controller and trial report together.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const lab = 'https://github.com/mesozoic-labs/mesozoic-labs/blob/';
const page = path => readFileSync(new URL('../../build/' + path + '.html', import.meta.url), 'utf8');

for (const [slug, revision, commit, report] of [
  [
    'allosaurus_fragilis',
    'r1',
    '3ee59cc6811420d42233446563850d02db87fcbf',
    'docs/reviews/ALLOSAURUS_ANATOMICAL_REFERENCE.md',
  ],
  [
    'brachiosaurus_altithorax',
    'r6',
    'fb42a60c1949a2d4a925b0e45096fa4280d07de8',
    'environments/brachiosaurus_altithorax/README.md',
  ],
]) {
  test(slug + ' separates the archived walk from the current controller', () => {
    const simulation = page('animals/' + slug + '/simulations');
    const controller = '/environments/' + slug + '/scripts/reference_walk.py';
    assert.ok(simulation.includes('Physics ' + revision));
    assert.ok(simulation.includes('href="' + lab + commit + '/' + report + '#'));
    for (const html of [simulation, page('docs/models/' + slug + '/anatomical')]) {
      assert.ok(html.includes('href="' + lab + commit + controller + '"'), 'archived controller');
      assert.ok(html.includes('href="' + lab + 'main' + controller + '"'), 'current controller');
    }
    assert.ok(simulation.includes('href="' + lab + 'main' + controller + '">Current controller</a>'));
    assert.ok(
      simulation.includes('href="' + lab + commit + controller + '">View code on GitHub · ' + revision + '</a>'),
    );
  });
}
