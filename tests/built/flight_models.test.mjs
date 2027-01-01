import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {test} from 'node:test';
import sharp from 'sharp';
import trial from '../../src/data/studies/quetzalcoatlus_northropi/validation.json' with {type: 'json'};

const page = path => readFileSync(new URL(`../../build/${path}.html`, import.meta.url), 'utf8');

test('the flight guide links the study to its fossils and reports the recorded trial', () => {
  const guide = page('docs/flight-models');
  const fossil = 'animals/quetzalcoatlus_northropi/fossils';
  assert.ok(page('animals/quetzalcoatlus_northropi').includes('href="/docs/flight-models#compare-the-descents"'));
  assert.ok(guide.includes(`href="/${fossil}"`));
  assert.ok(page(fossil).includes('href="/docs/flight-models"'));
  assert.ok(trial.passed);
  const saved = trial.vacuum.drop_m - trial.glide.drop_m;
  for (const value of [trial.glide.forward_m, trial.glide.drop_m, trial.vacuum.drop_m, trial.neutral.drop_m, saved]) {
    assert.ok(guide.includes(value.toFixed(2) + ' m'), `Missing measurement ${value} m`);
  }
  // The slider uses one index for both traces and the axes cover 0–100 m over four seconds.
  for (const {samples} of [trial.glide, trial.vacuum]) {
    assert.equal(samples.length, 17);
    samples.forEach(({time_s, altitude_m}, index) => {
      assert.equal(time_s, index / 4);
      assert.ok(altitude_m >= 0 && altitude_m <= 100);
    });
  }
});

test('the flight profile and model page use the same local recordings and poster frames', async () => {
  const profile = page('animals/quetzalcoatlus_northropi');
  const model = 'docs/models/quetzalcoatlus_northropi/anatomical';
  assert.ok(profile.includes(`href="/${model}"`));
  assert.ok(page(model).includes('href="/animals/quetzalcoatlus_northropi"'));
  const [, overview, movements] = profile.split('role="tabpanel"');
  assert.ok(overview.includes('Anatomical model'));
  assert.equal(movements.match(/data-status="scripted">Preview<\/span>/g)?.length, 2);
  assert.doesNotMatch(profile, /data-status="(certified|replicated)"/);
  assert.match(profile, /\(no published policy\)/, 'Mark the site’s standard repository link as unpublished');
  for (const recording of ['reference_glide', 'bank_recovery']) {
    const name = 'quetzalcoatlus_northropi_anatomical_' + recording;
    const video = '/videos/' + name + '.mp4';
    const poster = '/img/posters/' + name + '.jpg';
    for (const html of [movements, page(model)]) {
      const player = html.match(/<video\b[^>]*>/g)?.find(tag => tag.includes(`src="${video}"`));
      assert.ok(player, video);
      assert.match(player, /\scontrols\b/);
      assert.match(player, /\spreload="none"/);
      assert.ok(player.includes(`poster="${poster}"`), poster);
    }
    for (const path of [video, poster]) assert.ok(statSync(new URL('../../build' + path, import.meta.url)).size > 0);
  }
  const image = '/img/animals/quetzalcoatlus_northropi-wings.webp';
  assert.ok(page(model).includes(`src="${image}"`));
  const {width, height} = await sharp(readFileSync(new URL('../../build' + image, import.meta.url))).metadata();
  assert.deepEqual([width, height], [1450, 925], 'the overhead picture must match the force diagram');
});
