// Check that the site's code reads every field of the generated catalog and shows the stages and results with
// the right names. The catalog may hold no published result, so fixtures/published_results.json has two that
// mesozoic-labs built in its own tests: a complete run and one with a failed stage.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as react from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import ts from 'typescript';
import {adaptCatalog, CATALOG} from './catalog.mjs';
import {load, readSource} from './load-typescript.mjs';

const {createElement} = react;
const jsx = createRequire(import.meta.url)('react/jsx-runtime');
const RESULTS = JSON.parse(readFileSync(new URL('fixtures/published_results.json', import.meta.url), 'utf8'));
const ADAPTER = readSource('data/species.ts');
const PAGE = readSource('components/AnimalPage/index.tsx');

/** The adapter over a copy of the catalog that `edit` has changed. */
function adapt(edit = () => {}) {
  const catalog = structuredClone(CATALOG);
  edit(catalog, (species, embodiment = 'anatomical') =>
    catalog.models.find(model => model.species === species && model.embodiment === embodiment),
  );
  return adaptCatalog(catalog);
}

const catalogTables = data =>
  load('components/SpeciesCatalog/index.tsx', {
    react,
    'react/jsx-runtime': jsx,
    '@site/src/data/species': data,
    '../../data/certification': load('data/certification.ts'),
    '@docusaurus/Link': {default: ({to, children}) => createElement('a', {href: to}, children)},
  });

function animalPage(data, slug, previews = []) {
  const styles = {default: new Proxy({}, {get: (_, name) => name})};
  const tag = name => ({default: ({to, children}) => createElement(name, {href: to}, children)});
  const shared = {
    react,
    'react/jsx-runtime': jsx,
    '@docusaurus/Link': tag('a'),
    './styles.module.css': styles,
    '../../data/certification': load('data/certification.ts'),
    './movement.module.css': styles,
  };
  const nothing = {default: () => null};
  const previewData = load('data/replayPreviews.ts');
  previewData.replayPreviews.splice(0, previewData.replayPreviews.length, ...previews);
  const Page = load('components/AnimalPage/index.tsx', {
    ...shared,
    '@docusaurus/router': {useLocation: () => ({search: ''})},
    '@docusaurus/useBrokenLinks': {default: () => ({collectAnchor() {}})},
    '@docusaurus/useIsBrowser': {default: () => false},
    '@theme/Layout': tag('div'),
    '@site/src/components/SharePreview': nothing,
    '@site/src/components/SpeciesVideoSection/descriptions': load('components/SpeciesVideoSection/descriptions.ts'),
    '@site/src/data/animals': load('data/animals.ts', {'./species.ts': data}),
    '@site/src/data/siteRepository': load('data/siteRepository.ts'),
    '@site/src/data/species': data,
    '@site/src/data/replayPreviews': previewData,
    './metadata': load('components/AnimalPage/metadata.ts', {
      '@site/src/data/profileSkins': load('data/profileSkins.ts', {
        './fossil-cards.json': {default: JSON.parse(readSource('data/fossil-cards.json'))},
      }),
    }),
    './BehaviorStatus': load('components/AnimalPage/BehaviorStatus.tsx', shared),
    './PublishedReplay': {
      usePublishedReplay: () => null,
      PublishedReplay: () => assert.fail('Static profiles must not request published media'),
    },
    './AnimalHeader': {AnimalHeader: ({children, behaviors}) => createElement('div', null, children, behaviors)},
    './ReplayChoice': load('components/AnimalPage/ReplayChoice.tsx', {...shared, './replays.module.css': styles}),
    './BrachiosaurusEvidence': nothing,
    './interpretation': load('components/AnimalPage/interpretation.ts'),
    './MovementStudy': load('components/AnimalPage/MovementStudy.tsx', {
      ...shared,
      '@docusaurus/useBaseUrl': {default: path => path},
    }),
  }).default;
  return renderToStaticMarkup(createElement(Page, {slug}));
}

test('the adapter refuses a catalog of another schema version', () => {
  assert.throws(
    () =>
      adapt(catalog => {
        catalog.schema_version += 1;
      }),
    /schema_version must be/,
  );
  assert.throws(
    () =>
      adapt(catalog => {
        catalog.schema_version -= 1;
      }),
    /schema_version must be/,
  );
});

test('independent tasks are a subset of the full model catalog and require valid budgets', () => {
  const {ALL_MODELS, SCREEN_MODELS} = adapt();
  assert.deepEqual(
    ALL_MODELS.map(model => model.species),
    CATALOG.models.map(model => model.species),
  );
  assert.deepEqual(
    SCREEN_MODELS.map(model => ({...model.screenBudgets})),
    CATALOG.models.filter(model => model.workflow !== 'curriculum').map(model => model.screen_budgets),
  );
  for (const budgets of [{}, {glide: 0}, {glide: 2.5}, {glide: null}]) {
    assert.throws(
      () =>
        adapt((_, find) => {
          find('quetzalcoatlus_northropi').screen_budgets = budgets;
        }),
      /Invalid training configuration/,
    );
  }
});

test('each Raw type of the adapter declares exactly the fields the catalog has', () => {
  const file = ts.createSourceFile('species.ts', ADAPTER, ts.ScriptTarget.ES2022, true);
  const fields = members => Object.fromEntries(members.map(member => [member.name.text, member.type]));
  const types = Object.fromEntries(
    file.statements
      .filter(ts.isInterfaceDeclaration)
      .map(declaration => [declaration.name.text, fields(declaration.members)]),
  );
  // The type written inside another one, such as the video of a stage, which is an object or null.
  const inner = type => fields((ts.isUnionTypeNode(type) ? type.types.find(ts.isTypeLiteralNode) : type).members);

  const {models} = CATALOG;
  const stages = models.flatMap(model => model.stages);
  const results = [...RESULTS, ...models.flatMap(model => model.historical_results)];
  const deliverables = results.flatMap(result => result.deliverables);
  const videos = stages.map(stage => stage.video).filter(Boolean);
  assert.ok(videos.length, 'at least one published video is needed to check the video fields');
  for (const [name, declared, rows] of [
    ['RawCatalog', types.RawCatalog, [CATALOG]],
    ['RawSpecies', types.RawSpecies, models],
    ['RawStage', types.RawStage, stages],
    ['RawStage.video', inner(types.RawStage.video), videos],
    ['RawResult', types.RawResult, results],
    ['RawResult.provenance', inner(types.RawResult.provenance), results.map(result => result.provenance)],
    ['RawResultStage', types.RawResultStage, results.flatMap(result => result.stages)],
    ['RawResultDeliverable', types.RawResultDeliverable, deliverables],
    ['RawHeadlineMetric', types.RawHeadlineMetric, deliverables.flatMap(row => row.headline)],
    ['RawSuccessMetric', types.RawSuccessMetric, models.flatMap(model => model.success_metrics)],
    ['RawDeliverableMetric', types.RawDeliverableMetric, models.flatMap(model => model.deliverable_metrics)],
  ]) {
    assert.deepEqual(Object.keys(declared).sort(), [...new Set(rows.flatMap(Object.keys))].sort(), name);
  }
});

test('a model page shows the pass criteria of its stages as the catalog words them', () => {
  const data = adapt((_, find) => {
    Object.assign(find('triceratops_horridus', 'robot').stages[0], {
      label: '1',
      title: 'Hold',
      pass_criteria: 'Published gate description',
    });
  });
  const {SpeciesStages} = catalogTables(data);
  const html = renderToStaticMarkup(
    createElement(SpeciesStages, {species: data.requireModel('triceratops_horridus', 'robot')}),
  );
  assert.ok(html.includes('<strong>1 — Hold:</strong> Published gate description</li>'));
  // The adapter refuses a catalog with an empty criterion.
  assert.throws(
    () =>
      adapt(catalog => {
        catalog.models[0].stages[0].pass_criteria = ' ';
      }),
    /missing pass criteria/,
  );
});

test('the Runs column counts runs and seeds in the words of the mesozoic-labs catalog', () => {
  // _format_replication in environments/shared/species_catalog.py gives the same four strings.
  for (const [runs, seeds, provisional, text] of [
    [1, 1, false, '1 run of 1 seed'],
    [2, 2, false, '2 runs of 2 seeds'],
    [1, 2, true, '1 run of 2 seeds; provisional'],
    [2, 3, true, '2 runs of 3 seeds; provisional'],
  ]) {
    const data = adapt((_, find) => {
      const result = structuredClone(RESULTS[1]);
      Object.assign(result.deliverables[0], {replication_count: runs, certification_seeds: seeds, provisional});
      find('tyrannosaurus_rex').historical_results = [result];
    });
    const {PublishedResults} = catalogTables(data);
    const html = renderToStaticMarkup(
      createElement(PublishedResults, {species: data.requireModel('tyrannosaurus_rex', 'anatomical')}),
    );
    assert.ok(html.includes(`<td>${text}</td>`), text);
  }
});

test('an animal page names stages and results by the catalog’s own identity', () => {
  const data = adapt((_, find) => {
    const rex = find('tyrannosaurus_rex');
    // Made-up names and recordings, because the catalog's own ones can change with every data update.
    const recording = {
      path: '/videos/made-up.mp4',
      algorithm: 'PPO',
      backend: 'stable-baselines3',
      backend_version: null,
      repository_commit: null,
      model_hash: null,
      config_hash: null,
    };
    Object.assign(
      rex.stages.find(stage => stage.id === 'hold'),
      {
        label: '1',
        title: 'Hold',
        video: {...recording, model_revision_status: 'historical', verification_status: 'unverified'},
      },
    );
    // Recover has an ID and a label but no stage number.
    Object.assign(
      rex.stages.find(stage => stage.id === 'recover'),
      {
        number: null,
        label: 'recover',
        title: 'Recover',
        video: {...recording, model_revision_status: 'current', verification_status: 'verified'},
      },
    );
    // The primary deliverable is the second one, so a page that takes the first is caught.
    const result = structuredClone(RESULTS[1]);
    result.deliverables.reverse();
    result.deliverables[1].headline[0].value = 0.9;
    Object.assign(result.provenance, {model_revision_status: 'current', verification_status: 'verified'});
    rex.historical_results = [result];
  });
  const html = animalPage(data, 'tyrannosaurus_rex');
  const name = 'Tyrannosaurus rex (Anatomical)';
  for (const behavior of ['Standing', 'Regaining balance']) {
    const context = '<span class="sr-only"> for ' + behavior + ' · ' + name + '</span>';
    assert.ok(html.includes('Watch replay' + context));
    assert.ok(html.includes('Training settings' + context));
  }
  assert.ok(html.includes(`aria-label="${name} simulation, stage recover: Recover (silent video)"`));
  assert.ok(html.includes(`aria-label="${name} simulation, stage 1: Hold (silent video)"`));
  assert.ok(html.includes('Trained behavior · PPO simulation · current model · verified recording'));
  assert.ok(html.includes('Trained behavior · PPO simulation · historical model · unverified recording'));
  assert.ok(html.includes('<p class="label">Recover</p>'));
  assert.ok(html.includes('PPO · 2026-03-15 · current model · verified</p>'));
  assert.ok(html.includes('<strong>0.90 (provisional, 1 of 2 seeds)</strong> Seeds clean at all six headings LCB95'));
  assert.ok(html.includes('/blob/main/' + RESULTS[1].summary_path));
  const unpublished = adapt((_, find) => {
    find('tyrannosaurus_rex').historical_results = [];
  });
  assert.ok(!animalPage(unpublished, 'tyrannosaurus_rex').includes('Published run'));
  // The rows are keyed by the stage ID, and nothing on the page uses the old numbers or the old headline.
  assert.match(PAGE, /key=\{stage\.id\}/);
  assert.doesNotMatch(PAGE, /stage\.number/);
  assert.doesNotMatch(ADAPTER, /maxAverageForwardVelocity/);
});

test('the Behaviors tab separates certified, provisional and unsuccessful results by stage', () => {
  function render(records) {
    const data = adapt((_, find) => {
      find('tyrannosaurus_rex').historical_results = records;
    });
    const html = animalPage(data, 'tyrannosaurus_rex');
    assert.equal(
      (html.match(/>Ready<\/span>/g) ?? []).length,
      (html.match(/data-status="(certified|replicated)"/g) ?? []).length,
    );
    return [...html.matchAll(/<article[^>]*><div><p class="label">([^<]+)<\/p>.*?data-status="([^"]+)"/g)].map(
      match => [match[1], match[2]],
    );
  }
  const current = structuredClone(RESULTS[1]);
  Object.assign(current.provenance, {model_revision_status: 'current', verification_status: 'verified'});
  const statuses = records => Object.fromEntries(render(records));
  assert.equal(statuses([]).Hold, 'missing');
  assert.equal(statuses([current]).Hold, 'provisional');
  assert.equal(statuses([current]).Locomote, 'uncertified');
  assert.equal(statuses([current]).Recover, 'missing');
  assert.equal(statuses([current, current]).Hold, 'provisional', 'never pool seeds across bundles');

  const complete = structuredClone(current);
  Object.assign(
    complete.deliverables.find(row => row.id === 'hold'),
    {
      replication_count: 2,
      certification_status: 'replicated',
      replicated: true,
      provisional: false,
    },
  );
  Object.assign(
    complete.deliverables.find(row => row.id === 'locomote'),
    {
      certification_status: 'certified',
      certified: true,
      panel_passed: true,
      provisional: false,
    },
  );
  complete.stages.find(row => row.id === 'locomote').stage_passed = true;
  assert.equal(statuses([current, complete]).Hold, 'replicated');
  assert.equal(statuses([current, complete]).Locomote, 'certified');
  complete.provenance.verification_status = 'unverified';
  assert.equal(statuses([complete]).Hold, 'unverified');
  complete.provenance.model_revision_status = 'historical';
  assert.equal(statuses([complete]).Hold, 'historical');
  const retired = structuredClone(RESULTS[0]);
  retired.provenance = current.provenance;
  assert.equal(statuses([retired]).Locomote, 'historical');
});

test('the published group takes precedence over catalog history and must fit the current behavior', () => {
  const complete = structuredClone(RESULTS[1]);
  Object.assign(complete.provenance, {model_revision_status: 'current', verification_status: 'verified'});
  Object.assign(
    complete.deliverables.find(row => row.id === 'hold'),
    {
      replication_count: 2,
      certification_status: 'replicated',
      replicated: true,
      provisional: false,
    },
  );
  const data = adapt((_, find) => {
    find('tyrannosaurus_rex').historical_results = [complete];
  });
  const model = data.requireModel('tyrannosaurus_rex', 'anatomical');
  const stage = model.stages.find(row => row.id === 'hold');
  const {physics, policyInterface, visual} = model.model.plantContract;
  const plant = {
    physics_revision: physics.revision,
    policy_interface_revision: policyInterface.revision,
    visual_revision: visual.revision,
  };
  const {BehaviorStatus} = load('components/AnimalPage/BehaviorStatus.tsx', {
    'react/jsx-runtime': jsx,
    '../../data/certification': load('data/certification.ts'),
    './movement.module.css': {default: {}},
  });
  const badge = release => renderToStaticMarkup(createElement(BehaviorStatus, {model, stage, release}));
  const verified = {verdict: {status: 'replicated', passingSeeds: 2}, plant};
  assert.match(badge(null), />Ready</, 'missing replay falls back to verified catalog evidence');
  assert.doesNotMatch(badge(undefined), />Ready</, 'do not flash a stale badge during loading');
  for (const status of ['preview', 'unverified']) {
    assert.match(badge({verdict: {status}, plant}), />Preview</);
  }
  assert.match(badge({...verified, plant: {...plant, visual_revision: visual.revision + 1}}), />Ready</);
  for (const key of ['physics_revision', 'policy_interface_revision']) {
    assert.match(badge({...verified, plant: {...plant, [key]: plant[key] + 1}}), /data-status="historical">Preview</);
  }
  const single = {verdict: {status: 'certified', passingSeeds: 1}, plant};
  assert.match(badge(single), /data-status="provisional">Preview<.*1 of 2 training seeds/);
  assert.match(
    renderToStaticMarkup(
      createElement(BehaviorStatus, {
        model,
        stage: {...stage, certificationSeeds: 1},
        release: single,
      }),
    ),
    /data-status="certified">Ready</,
  );
});

test('preview recordings are opt-in, marked before playback and independent of certification', () => {
  const data = adapt((_, find) => {
    find('tyrannosaurus_rex').historical_results = [];
  });
  const preview = {
    species: 'tyrannosaurus_rex',
    embodiment: 'anatomical',
    stage: 'locomote',
    path: '/videos/preview-trial.mp4',
    description: 'The animal takes three steps.',
  };
  const html = animalPage(data, preview.species, [preview]);
  const choice = [...html.matchAll(/<details\b[^>]*>(.*?)<\/details>/g)].find(([row]) => row.includes(preview.path));
  assert.match(choice[1], /<summary>.*?Preview · Not ready yet.*?<\/summary>/);
  assert.ok(choice[1].includes(preview.description));
  assert.match(choice[1], /Plant revision unknown/);
  assert.match(html, /data-status="missing">Preview<\/span>/);
  assert.ok(choice[1].includes('src="' + preview.path + '"'));
  // The scripted clip lives above the training results in the full page.
  // This isolated training panel links back to it without embedding it twice.
  assert.ok(html.includes('href="#simulation">See the scripted walk'));
  assert.doesNotMatch(choice[1], /reference_walk/);
  assert.doesNotMatch(choice[1], /Trained behavior/);
  assert.doesNotMatch(html, /data-status="(certified|replicated)"/);
  for (const variant of [{species: 'other'}, {embodiment: 'robot'}, {stage: 'missing'}]) {
    assert.ok(!animalPage(data, preview.species, [{...preview, ...variant}]).includes(preview.path));
  }
});

test('replay plant labels use the recording and keep visual changes separate from policy compatibility', () => {
  const data = adapt();
  const current = data.requireModel('tyrannosaurus_rex', 'anatomical').model.plantContract;
  const recorded = {
    physics_revision: current.physics.revision,
    policy_interface_revision: current.policyInterface.revision,
    visual_revision: current.visual.revision - 1,
  };
  const replay = plant => {
    const preview = {
      species: 'tyrannosaurus_rex',
      embodiment: 'anatomical',
      stage: 'locomote',
      plant,
      path: '/videos/preview-trial.mp4',
      description: 'A trial.',
    };
    const html = animalPage(data, preview.species, [preview]);
    return [...html.matchAll(/<details\b[^>]*>(.*?)<\/details>/g)].find(([row]) => row.includes(preview.path))[1];
  };
  assert.doesNotMatch(replay(recorded), /Older plant/);
  assert.match(replay({...recorded, policy_interface_revision: recorded.policy_interface_revision - 1}), /Older plant/);
  const partial = replay({physics_revision: recorded.physics_revision - 1});
  assert.match(partial, /Older plant/);
  assert.doesNotMatch(partial, /Policy interface r|Visual r/);
  assert.doesNotMatch(replay(undefined), /Physics r|Policy interface r|Visual r/);
});

test('walk, swim and glide pages show independent PPO budgets and measurements', () => {
  const data = adapt();
  const Catalog = catalogTables(data).default;
  const screens = CATALOG.models.filter(row => row.workflow !== 'curriculum');
  assert.deepEqual(new Set(screens.map(row => row.workflow)), new Set(['walk', 'swim', 'glide']));
  for (const row of screens) {
    const species = data.requireModel(row.species, row.embodiment);
    assert.equal(species.workflow, row.workflow);
    assert.equal(species.model.plantContract, null);
    assert.deepEqual(species.screenBudgets, row.screen_budgets);
    const html = renderToStaticMarkup(createElement(Catalog, {species}));
    for (const [id, steps] of Object.entries(row.screen_budgets)) {
      assert.ok(html.includes(`<code>${id}</code></th><td>${steps.toLocaleString('en-US')}</td>`), row.species);
    }
    assert.ok(html.includes(row.success_metrics[0].definition));
    assert.match(html, /Google Colab/);
    assert.match(html, /GitHub Actions/);
    assert.doesNotMatch(html, /Plant contract revisions|Published run summaries/);
    if (row.workflow === 'swim') {
      assert.match(html, /Current curriculum configuration/);
      assert.match(html, /Independent PPO screens/);
      for (const stage of species.stages) {
        assert.ok(html.includes(stage.timesteps.toLocaleString('en-US')));
        assert.ok(html.includes(stage.passCriteria));
        assert.equal(stage.gateKind, 'swim_paired_v1');
      }
    } else assert.doesNotMatch(html, /Current curriculum configuration/);
  }
  const keuppia = data.requireModel('keuppia_levante', 'anatomical');
  const html = renderToStaticMarkup(createElement(Catalog, {species: keuppia}));
  assert.match(html, /Action dimension<\/th><td>4<\/td>/);
  assert.match(html, /Actuators<\/th><td>6<\/td>/);
  assert.match(html, /0\.186 kg/);
});

test('verified paired results travel from the raw catalog to swimmer pages and next-stage eligibility', () => {
  const {assess, behaviorRows, targets} = load('data/certification.ts');
  for (const [seeds, verification, kind, expected, next] of [
    [1, 'verified', 'certify', 'replicate', 'train'],
    [2, 'verified', 'certify', 'certified', 'train'],
    [2, 'unverified', 'certify', 'unknown', 'blocked'],
    [2, 'verified', 'screen', 'train', 'blocked'],
  ]) {
    const data = adapt((_, find) => {
      const model = find('keuppia_levante');
      const {id, label, number, name, description, recipe, advancement_gate, certification_seeds} = model.stages[0];
      const {gate_kind} = advancement_gate;
      const result = structuredClone(RESULTS[0]);
      Object.assign(result.provenance, {model_revision_status: 'current', verification_status: verification});
      result.primary_deliverable = result.target_deliverable = id;
      result.stages = [
        {
          ...result.stages[0],
          id,
          label,
          number,
          name,
          description,
          recipe,
          gate_kind,
          current_gate_kind: gate_kind,
          gate_retired: false,
          stage_passed: true,
        },
      ];
      result.deliverables = [
        {
          ...result.deliverables[0],
          id,
          label,
          recipe,
          stage_key: id,
          gate_kind,
          run_kind: kind,
          replication_count: seeds,
          certification_seeds,
          provisional: seeds < certification_seeds,
          replicated: seeds >= certification_seeds,
          certification_status: seeds < certification_seeds ? 'provisional' : 'replicated',
        },
      ];
      model.historical_results = [result];
    });
    const species = data.requireModel('keuppia_levante', 'anatomical');
    const [first, second] = behaviorRows(targets([species]).map(target => assess(target, null)));
    assert.equal(first.status, expected);
    assert.equal(second.status, next);
    const html = renderToStaticMarkup(createElement(catalogTables(data).default, {species}));
    assert.equal(html.includes('Certified in simulation · replicated'), expected === 'certified');
    assert.equal(html.includes('Provisional · 1 of 2 training seeds'), expected === 'replicate');
  }
});

test('marine stages need an ordered parent chain, matching budgets and a paired gate', () => {
  for (const edit of [
    row => (row.stages = []),
    row => (row.stages[1].warm_start_from = null),
    row => (row.stages[1].position = 1),
    row => (row.stages[0].deliverable = false),
    row => (row.stages[0].certification_seeds = 0),
    row => (row.stages[0].advancement_gate.gate_kind = 'unrelated'),
    row => (row.stages[0].advancement_gate.swim_behavior = 'recover'),
    row => (row.model.plant_contract = {}),
    row => delete row.screen_budgets[row.stages[0].id],
  ]) {
    assert.throws(
      () => adapt((_, find) => edit(find('keuppia_levante'))),
      /Invalid training configuration for keuppia_levante/,
    );
  }
});

test('inconsistent training metadata fails the build before it can mislabel a model', () => {
  for (const change of [
    {workflow: 'unknown'},
    {workflow: 'curriculum'},
    {screen_budgets: {}},
    {screen_budgets: {glide: 0}},
    {screen_budgets: {glide: '32000'}},
  ]) {
    assert.throws(
      () => adapt((_, find) => Object.assign(find('quetzalcoatlus_northropi'), change)),
      /Invalid training configuration for quetzalcoatlus_northropi/,
    );
  }
  assert.throws(
    () =>
      adapt((_, find) => {
        find('tyrannosaurus_rex').model.plant_contract = null;
      }),
    /Invalid training configuration for tyrannosaurus_rex/,
  );
});
