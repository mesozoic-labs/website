// Compare the hand-written pages with the generated catalog. A model that joins the catalog, leaves it or
// changes its name fails here until its pages follow.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {CATALOG} from './catalog.mjs';
import {load} from './load-typescript.mjs';

const SITE = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, SITE), 'utf8');
const curricula = CATALOG.models.filter(model => model.workflow === 'curriculum');
const models = curricula.map(({species, embodiment}) => `${species}/${embodiment}`);
const speciesIds = [...new Set(curricula.map(model => model.species))];
const pascal = id =>
  id
    .split('_')
    .map(word => word[0].toUpperCase() + word.slice(1))
    .join('');

for (const {species, embodiment, display_name: name} of curricula) {
  test(`the ${species} ${embodiment} page shows its catalog entry`, () => {
    const page = read(`docs/models/${species}/${embodiment}.mdx`);
    assert.ok(page.includes("import SpeciesCatalog from '@site/src/components/SpeciesCatalog';"));
    assert.ok(page.includes(`requireModel('${species}', '${embodiment}')`));
    assert.ok(page.includes('<SpeciesCatalog species={'));
    const frontMatter = page.split('---', 2)[1];
    // The README and the catalog page of mesozoic-labs link to /docs/models/<species>/<embodiment>.
    assert.doesNotMatch(frontMatter, /slug:/);
    // Without these, browser tabs, search results and the previous/next links say only "anatomical" or "robot".
    assert.ok(frontMatter.includes(`\ntitle: ${name}\n`), `title: ${name}`);
    assert.ok(frontMatter.includes(`\npagination_label: ${name}\n`), `pagination_label: ${name}`);
  });
}

test('all staged models follow the checkpoint sequence described in the training guides', () => {
  const order = ['hold', 'recover', 'locomote', 'follow_direction'];
  for (const {species, embodiment, stages} of curricula) {
    assert.deepEqual(
      stages.map(stage => [stage.id, stage.warm_start_from]),
      order.map((id, i) => [id, order[i - 1] ?? null]),
      `Review the Quick Start, Behavior Recipes and model guide for ${species}/${embodiment}.`,
    );
  }
});

test('the pages name the weight of the newest robot', () => {
  const {model} = CATALOG.models.find(
    ({species, embodiment}) => species === 'triceratops_horridus' && embodiment === 'robot',
  );
  for (const path of ['src/data/triceratops.ts', 'docs/models/triceratops_horridus/robot.mdx']) {
    assert.ok(
      read(path).includes(`${model.dynamic_mass_kg} kg`),
      `${path} doesn't name its weight, ${model.dynamic_mass_kg} kg.`,
    );
  }
});

test('Git tracks every model page', t => {
  // An ignore rule once hid new pages: they built here and were missing from the checkout that publishes the site.
  const {status, stdout} = spawnSync('git', ['ls-files', 'docs/models'], {cwd: fileURLToPath(SITE), encoding: 'utf8'});
  if (status !== 0) return t.skip('this is not a Git checkout');
  const tracked = new Set(stdout.split('\n'));
  for (const model of models) assert.ok(tracked.has(`docs/models/${model}.mdx`), `git add docs/models/${model}.mdx`);
});

test('each species folder has the name, position and pages of its catalog entries', () => {
  // The catalog lists the species in display order.
  for (const [index, species] of speciesIds.entries()) {
    const entries = CATALOG.models.filter(model => model.species === species);
    const {label, position} = JSON.parse(read(`docs/models/${species}/_category_.json`));
    assert.deepEqual({label, position}, {label: entries[0].species_display_name, position: index + 1}, species);
    const pages = readdirSync(new URL(`docs/models/${species}/`, SITE)).filter(name => name.endsWith('.mdx'));
    assert.deepEqual(pages.sort(), entries.map(model => model.embodiment + '.mdx').sort(), species);
  }
});

test('the introduction links exactly the model pages', () => {
  const linked = [...read('docs/intro.md').matchAll(/\(\/docs\/models\/([a-z_]+\/[a-z_]+)\)/g)].map(match => match[1]);
  assert.deepEqual([...new Set(linked)].sort(), [...models].sort());
});

test('the API overview lists exactly the Gymnasium IDs, in catalog order', () => {
  const listed = [...read('docs/api/overview.md').matchAll(/^- `(MesozoicLabs\/[^`]+)` - /gm)].map(match => match[1]);
  assert.deepEqual(
    listed,
    CATALOG.models.map(({species, embodiment}) => `MesozoicLabs/${pascal(species)}-${pascal(embodiment)}-v0`),
  );
});

test('the docs and blog name only notebooks of the catalog', () => {
  const known = new Set(CATALOG.notebooks.map(notebook => notebook.path));
  const named = new Set();
  for (const folder of ['docs/', 'blog/']) {
    for (const path of readdirSync(new URL(folder, SITE), {recursive: true})) {
      if (!/\.mdx?$/.test(path)) continue;
      for (const [notebook] of read(folder + path).matchAll(/notebooks\/[\w./-]+\.ipynb/g)) {
        named.add(notebook);
        assert.ok(known.has(notebook), `${folder}${path} names ${notebook}, which the catalog doesn't list`);
      }
    }
  }
  assert.ok(named.size, 'no page names a notebook');
});

test('the recipes page links the guide to the Drive folders on GitHub', () => {
  assert.ok(
    read('docs/training/recipes.md').includes(
      '](https://github.com/mesozoic-labs/mesozoic-labs/blob/main/docs/DRIVE_LAYOUT.md)',
    ),
  );
});

test('every video of the catalog is here with its poster', () => {
  const videos = CATALOG.models
    .flatMap(model => model.stages)
    .flatMap(stage => (stage.video ? [stage.video.path] : []));
  assert.ok(videos.length);
  for (const path of videos) {
    for (const file of [path, path.replace('/videos/', '/img/posters/').replace('.mp4', '.jpg')]) {
      assert.ok(existsSync(new URL('static' + file, SITE)), `static${file} is missing: run scripts/pull-labs-data.mjs`);
    }
  }
});

test('each work-in-progress replay matches one model, stage and local recording', () => {
  const {replayPreviews} = load('data/replayPreviews.ts');
  const registered = new Set();
  for (const {species, embodiment, stage, path, description, plant} of replayPreviews) {
    const key = [species, embodiment, stage].join('/');
    const model = CATALOG.models.find(m => m.species === species && m.embodiment === embodiment);
    assert.ok(
      model?.stages.some(row => row.id === stage),
      'Unknown preview behavior ' + key,
    );
    assert.ok(!registered.has(key), 'Duplicate preview for ' + key);
    registered.add(key);
    assert.match(description, /\S/, key);
    if (plant) {
      for (const revision of [
        plant.physics_revision,
        plant.policy_interface_revision ?? 1,
        plant.visual_revision ?? 1,
      ]) {
        assert.ok(Number.isInteger(revision) && revision > 0, 'Invalid plant revision for ' + key);
      }
    }
    assert.match(path, /^\/videos\/preview-[\w-]+\.mp4$/, key);
    assert.ok(existsSync(new URL('static' + path, SITE)), 'Missing preview file ' + path);
  }
});
