import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {test} from 'node:test';
import sharp from 'sharp';
import labs from '../../labs-data.json' with {type: 'json'};
import trial from '../../src/data/studies/quetzalcoatlus_northropi/validation.json' with {type: 'json'};

const page = path => readFileSync(new URL(`../../build/${path}.html`, import.meta.url), 'utf8');
const route = 'animals/quetzalcoatlus_northropi';

test('the aerial training guide connects the four tasks to their trainer and the scripted comparison', () => {
  const guide = page('docs/flight-models');
  assert.ok(guide.includes('id="train-aerial-behaviors"'));
  for (const from of [
    'docs/training/recipes',
    'docs/models/quetzalcoatlus_northropi/anatomical',
    route + '/simulations',
  ]) {
    assert.ok(page(from).includes('href="/docs/flight-models#train-aerial-behaviors"'), from);
  }
  const repo = 'https://github.com/mesozoic-labs/mesozoic-labs/blob/main/environments/';
  for (const href of [
    repo + 'shared/motion/train_aerial.py',
    'https://colab.research.google.com/github/mesozoic-labs/mesozoic-labs/blob/main/notebooks/sb3_training.ipynb',
    'https://colab.research.google.com/github/mesozoic-labs/mesozoic-labs/blob/main/notebooks/aerial_training.ipynb',
    'https://github.com/mesozoic-labs/mesozoic-labs/actions/workflows/train.yml',
    'https://github.com/mesozoic-labs/mesozoic-labs/blob/main/deploy/colab/README.md#train-a-glider',
    'https://github.com/mesozoic-labs/mesozoic-labs/actions/workflows/train-aerial.yml',
    'https://github.com/mesozoic-labs/mesozoic-labs/blob/main/deploy/batch/README.md#run-a-glider',
    repo + 'quetzalcoatlus_northropi/README.md#train-the-aerial-behaviors',
    '/docs/training/recipes',
    '/' + route + '/simulations#bank',
  ]) {
    assert.ok(guide.includes(`href="${href}"`), href);
  }
  for (const behavior of ['hold', 'recover', 'locomote', 'follow_direction']) {
    assert.ok(guide.includes(`<code>${behavior}</code>`), behavior);
  }
});

test('the flight guide links the study to its fossils and reports the recorded trial', () => {
  const guide = page('docs/flight-models');
  const fossil = route + '/fossils';
  const simulations = page(route + '/simulations');
  assert.ok(simulations.includes('href="/docs/flight-models#compare-the-descents"'));
  assert.ok(simulations.includes('id="glide"') && simulations.includes('id="bank"'));
  const repo = 'https://github.com/mesozoic-labs/mesozoic-labs';
  const study = `${labs.commit}/environments/quetzalcoatlus_northropi/anatomical`;
  assert.ok(simulations.includes(`href="${repo}/tree/${study}"`));
  assert.ok(simulations.includes(`href="${repo}/blob/${study}/assets/validation.json"`));
  assert.ok(page(route).includes(`href="/${route}/simulations#measurements"`));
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

test('the flight profile, simulations and model notes use the same local recordings and poster frames', async () => {
  const profile = page(route);
  const simulations = page(route + '/simulations');
  const model = 'docs/models/quetzalcoatlus_northropi/anatomical';
  for (const html of [profile, simulations]) {
    assert.ok(html.includes(`href="/${model}"`));
    assert.ok(html.includes('data-simulation="quetzalcoatlus_northropi"'));
    assert.ok(html.includes('href="/licenses/animal-media.txt"'));
  }
  assert.ok(page(model).includes(`href="/${route}"`));
  assert.ok(profile.includes('Anatomical model'));
  assert.doesNotMatch(profile, /id="movements"|data-status=/);
  assert.equal(simulations.match(/data-status="scripted">Preview<\/span>/g)?.length, 2);
  assert.doesNotMatch(simulations, /data-status="(certified|replicated)"/);
  for (const recording of ['reference_glide', 'bank_recovery']) {
    const name = 'quetzalcoatlus_northropi_anatomical_' + recording;
    const video = '/videos/' + name + '.mp4';
    const poster = '/img/posters/' + name + '.jpg';
    const pages = [simulations, page(model)];
    if (recording === 'reference_glide') pages.push(profile);
    for (const html of pages) {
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
