import assert from 'node:assert/strict';
import {test} from 'node:test';
import {ANIMAL_COLLECTION} from '../src/data/animals.ts';
import {ALL_MODELS, SCREEN_MODELS, requireModel} from '../src/data/species.ts';
import {assess, behaviorRows, readStatus, targets} from '../src/data/certification.ts';
import {generateStatus, certificationFile} from '../worker/certification.ts';
import {STUDIES, screenCommand} from '../src/data/studies.ts';
import config from '../cloudflare.config.ts';

const model = requireModel('velociraptor_mongoliensis', 'anatomical');
const {physics, policyInterface, visual} = model.model.plantContract;
const plant = {
  physics_revision: physics.revision,
  policy_interface_revision: policyInterface.revision,
  visual_revision: visual.revision,
};
const pass = {plant, verdict: {status: 'replicated', passingSeeds: 2}};
const preview = {plant, verdict: {status: 'preview'}};

test('every collection animal has work in its own habitat and only registered deliverables enter certification', async () => {
  const requests = [];
  const snapshot = await generateStatus(async (slug, kind, id) => {
    requests.push([slug, kind, id]);
    return null;
  });
  const expected = ALL_MODELS.flatMap(m =>
    m.stages.filter(s => s.deliverable).map(s => [m.species, m.embodiment, s.id]),
  );
  assert.deepEqual(
    requests,
    expected.filter(([slug, kind]) => kind === 'anatomical' && requireModel(slug, kind).workflow === 'curriculum'),
  );
  assert.deepEqual(
    snapshot.behaviors.map(b => [b.species, b.embodiment, b.stage]),
    expected,
  );
  const names = new Set([...targets(ALL_MODELS).map(({model}) => model.speciesName), ...STUDIES.map(s => s.name)]);
  assert.deepEqual(names, new Set(ANIMAL_COLLECTION.map(a => a.scientificName)));
  for (const study of snapshot.studies) {
    assert.ok(['training', 'scripted'].includes(study.status));
    assert.ok(!('passingSeeds' in study));
    assert.equal(study.action, study.status === 'training' ? 'train' : 'review');
    assert.equal(study.embodiment, 'anatomical');
    assert.ok(!snapshot.behaviors.some(row => row.species === study.species && row.embodiment === study.embodiment));
  }
  for (const species of ['keuppia_levante', 'nanaimoteuthis_haggarti']) {
    const swimmer = requireModel(species, 'anatomical');
    const rows = snapshot.behaviors.filter(row => row.species === species);
    assert.deepEqual(
      rows.map(row => row.stage),
      swimmer.stages.map(stage => stage.id),
    );
    for (const row of rows) {
      assert.equal(row.habitat, 'marine');
      assert.equal(row.requiredSeeds, 2);
      assert.ok(screenCommand(swimmer, row.stage).includes('RUN_KIND = "screen"'));
    }
    assert.ok(!snapshot.studies.some(study => study.species === species));
  }
  assert.doesNotMatch(JSON.stringify(snapshot), /arm_curl|fin_trials|Arm curl|Fin strokes/);
  const training = snapshot.studies.filter(s => s.status === 'training');
  assert.deepEqual(
    training.map(s => [s.species, s.stage, s.budget]),
    SCREEN_MODELS.filter(m => m.workflow !== 'swim').flatMap(m =>
      Object.entries(m.screenBudgets).map(([stage, budget]) => [m.species, stage, budget]),
    ),
  );
  assert.deepEqual(
    training
      .filter(s => s.habitat === 'aerial' && s.species === 'quetzalcoatlus_northropi')
      .map(s => [s.stage, s.budget]),
    [
      ['glide', 32000],
      ['hold', 800],
      ['recover', 800],
      ['locomote', 800],
      ['follow_direction', 800],
    ],
  );
  assert.ok(training.some(s => s.habitat === 'land' && s.species === 'stegosaurus_stenops' && s.stage === 'locomote'));
});

test('standalone walk and flight models offer short PPO runs and a separate scripted study', () => {
  const steps = {glide: 800, walk: 168};
  const anchors = {glide: 'train-a-glide', walk: 'train-a-walking-policy'};
  for (const {species, workflow, embodiment} of SCREEN_MODELS) {
    if (workflow === 'swim') continue;
    const studies = STUDIES.filter(s => s.species === species);
    assert.equal(new Set(studies.map(s => s.stage)).size, studies.length, species);
    const trial = studies.find(s => s.status === 'scripted');
    assert.ok(trial.command.startsWith('python -m environments.' + species + '.anatomical.validate'));
    if (workflow === 'glide') assert.equal(trial.guide, '/docs/flight-models#run-the-glide');
    for (const {stage, command, guide, task} of studies.filter(s => s.status === 'training')) {
      if (workflow === 'glide' && stage !== 'glide') {
        assert.equal(guide, '/docs/flight-models#train-aerial-behaviors');
        assert.match(task, /4\.6°.*evaluation\.json/);
      } else {
        assert.equal(guide, `/docs/models/${species}/${embodiment}#${anchors[workflow]}`);
      }
      const lines = command.split('\n');
      assert.ok(lines.includes(`SPECIES = "${species}"`));
      assert.ok(lines.includes(`EMBODIMENT = "${embodiment}"`));
      assert.ok(lines.includes(`BEHAVIOR = "${stage}"`));
      assert.ok(lines.includes('RUN_KIND = "screen"'));
      assert.ok(lines.includes(`TOTAL_TIMESTEPS = ${steps[workflow]}`));
    }
  }
});

function evaluate(releases = {}, models = [model]) {
  return behaviorRows(
    targets(models).map(target =>
      assess(target, Object.hasOwn(releases, target.stage.id) ? releases[target.stage.id] : null),
    ),
  );
}

function pairedResult(stage, seeds = 1) {
  const replicated = seeds >= stage.certificationSeeds;
  return {
    algorithm: 'PPO',
    backend: 'stable-baselines3',
    provenance: {modelRevisionStatus: 'current', verificationStatus: 'verified'},
    stages: [
      {id: stage.id, gateKind: stage.gateKind, currentGateKind: stage.gateKind, gateRetired: false, passed: true},
    ],
    deliverables: [
      {
        stageId: stage.id,
        gateKind: stage.gateKind,
        runKind: 'certify',
        pilot: false,
        panelPassed: true,
        certificationEligible: true,
        recordedCertified: true,
        certified: true,
        provisional: !replicated,
        replicated,
        replicationCount: seeds,
        certificationSeeds: stage.certificationSeeds,
        certificationStatus: replicated ? 'replicated' : 'provisional',
      },
    ],
  };
}

test('one verified paired swim pass unlocks the next stage, replication requires distinct seeds', () => {
  for (const swimmer of ALL_MODELS.filter(m => m.workflow === 'swim')) {
    const [hold, recover, locomote, follow] = swimmer.stages;
    const statuses = (...historicalResults) =>
      evaluate({hold: pass}, [{...swimmer, historicalResults}]).map(r => r.status);
    assert.deepEqual(statuses(), ['train', 'blocked', 'blocked', 'blocked']);
    const one = pairedResult(hold);
    assert.deepEqual(statuses(one, one), ['replicate', 'train', 'blocked', 'blocked']);
    assert.deepEqual(statuses(pairedResult(hold, 2)), ['certified', 'train', 'blocked', 'blocked']);
    assert.deepEqual(statuses(one, pairedResult(recover)), ['replicate', 'replicate', 'train', 'blocked']);
    assert.deepEqual(statuses(pairedResult(recover, 2), pairedResult(locomote, 2)), [
      'train',
      'blocked',
      'blocked',
      'blocked',
    ]);
    assert.deepEqual(
      statuses(...swimmer.stages.map(s => pairedResult(s, 2))),
      swimmer.stages.map(() => 'certified'),
    );
    assert.ok(screenCommand(swimmer, follow.id).includes('TOTAL_TIMESTEPS = 5120'));
    for (const patch of [
      {runKind: 'screen'},
      {pilot: true},
      {panelPassed: false},
      {recordedCertified: false},
      {certificationEligible: false},
      {gateKind: 'other'},
      {replicationCount: 0},
      {certificationSeeds: 1},
    ]) {
      const result = pairedResult(hold);
      Object.assign(result.deliverables[0], patch);
      assert.equal(statuses(result)[1], 'blocked');
    }
    for (const patch of [{modelRevisionStatus: 'historical'}, {verificationStatus: 'unverified'}]) {
      const result = pairedResult(hold);
      Object.assign(result.provenance, patch);
      assert.equal(statuses(result)[1], 'blocked');
    }
    const retired = pairedResult(hold);
    retired.stages[0].gateRetired = true;
    assert.equal(statuses(retired)[1], 'blocked');
  }
});

test('a status file cannot introduce marine evidence absent from the pinned catalog', async () => {
  const snapshot = await generateStatus(async () => null);
  const read = result => readStatus(result, ALL_MODELS, snapshot.catalogCommit);
  assert.ok(read(snapshot));
  const marine = snapshot.behaviors.find(row => row.habitat === 'marine');
  marine.habitat = 'land';
  assert.equal(read(snapshot), null);
  marine.habitat = 'marine';
  Object.assign(marine, {status: 'certified', action: null, passingSeeds: 99});
  assert.equal(read(snapshot), null);
});

test('distinguish missing, review, replication, re-certification and unlocked work', () => {
  const [hold, recover] = evaluate();
  assert.equal(hold.status, 'unknown');
  assert.equal(hold.action, null);
  assert.equal(recover.status, 'blocked');
  assert.equal(evaluate({hold: preview})[0].action, 'review');
  assert.equal(evaluate({hold: {verdict: {status: 'preview'}}})[0].action, null);
  const old = {...plant, physics_revision: plant.physics_revision + 1};
  assert.equal(evaluate({hold: {...preview, plant: old}})[0].action, null);
  assert.equal(evaluate({hold: {...pass, plant: old}})[0].action, 'recertify');
  const provisional = evaluate({hold: {plant, verdict: {status: 'certified', passingSeeds: 1}}});
  assert.equal(provisional[0].action, 'replicate');
  assert.equal(provisional[0].passingSeeds, 1);
  assert.equal(provisional[1].action, null);
  const ready = evaluate({hold: pass});
  assert.deepEqual(
    ready.map(r => r.status),
    ['certified', 'train', 'blocked', 'blocked'],
  );
  assert.deepEqual(
    ready.filter(r => r.action).map(r => r.stage.id),
    ['recover'],
  );
  assert.equal(evaluate({hold: pass, recover: undefined})[1].status, 'unknown');
  assert.equal(evaluate({hold: pass, recover: {verdict: {status: 'unverified'}}})[1].action, null);
});

test('a release without a current plant contract cannot certify or unlock a task', () => {
  const missing = {...model, model: {...model.model, plantContract: null}};
  const [hold, recover] = evaluate({hold: pass}, [missing]);
  assert.equal(hold.status, 'unknown');
  assert.equal(hold.action, null);
  assert.equal(recover.status, 'blocked');
});

test('a different model cannot unlock a child and non-deliverables never become training tasks', () => {
  const robot = requireModel('triceratops_horridus', 'robot');
  const sibling = {
    ...model,
    embodiment: 'robot',
    stages: [{...robot.stages[0], deliverable: false}, ...robot.stages.slice(1)],
  };
  const rows = evaluate({hold: pass}, [model, sibling]);
  assert.equal(rows.find(r => r.model === sibling).status, 'blocked');
  assert.equal(
    rows.some(r => r.model === sibling && r.stage.id === 'hold'),
    false,
  );
});

test('recommend improvement only on a verified current failure and never publish run details', async () => {
  const run = {
    provenance: {verificationStatus: 'verified', modelRevisionStatus: 'current'},
    stages: [{id: 'hold', currentGateKind: 'test', passed: false}],
    deliverables: [{stageId: 'hold', certificationStatus: 'uncertified', gateKind: 'test', certified: false}],
  };
  const failed = {...model, historicalResults: [run]};
  assert.equal(evaluate({}, [failed])[0].action, 'improve');
  run.provenance.verificationStatus = 'unverified';
  assert.equal(evaluate({}, [failed])[0].action, null);
  run.provenance.modelRevisionStatus = 'historical';
  assert.equal(evaluate({}, [failed])[0].action, null);
  const snapshot = await generateStatus(async () => ({...preview, description: 'private text'}));
  assert.ok(!JSON.stringify(snapshot).includes('private text'));
});

test('a partial lookup keeps other reviews. Reject stale, inconsistent or mismatched files', async () => {
  const snapshot = await generateStatus(async (species, kind, id) =>
    species === model.species && id === 'hold' ? preview : undefined,
  );
  const read = data => readStatus(data, ALL_MODELS, snapshot.catalogCommit);
  assert.equal(read(snapshot).unavailable, true);
  // The browser uses local study labels, so pre-deployment snapshots still supply behavior rows.
  assert.deepEqual(read({...snapshot, studies: [{status: 'legacy'}]}), read(snapshot));
  assert.equal(read(snapshot).rows.find(r => r.model === model && r.stage.id === 'hold').action, 'review');
  assert.equal(read({...snapshot, catalogCommit: 'stale'}), null);
  assert.equal(read({...snapshot, checkedAt: '2020-01-01T00:00:00Z'}), null);
  assert.equal(read({...snapshot, behaviors: snapshot.behaviors.slice(1)}), null);
  for (const patch of [
    {stage: 'broken'},
    {requiredSeeds: 0},
    {action: 'train'},
    {status: 'certified', action: null, passingSeeds: 0},
  ]) {
    const changed = structuredClone(snapshot);
    Object.assign(changed.behaviors[0], patch);
    assert.equal(read(changed), null);
  }
});

test('serve a single cached aggregate, respect HEAD, and do not forward user parameters', async t => {
  assert.ok(config.worker.compatibilityFlags.includes('fetch_redirect_error'));
  const calls = t.mock.method(globalThis, 'fetch', async url => {
    assert.match(url, /^https:\/\/media\.mesozoiclabs\.com\/replays\/[a-z_]+\/anatomical\/ppo\/[a-z_]+\/latest\.json$/);
    return new Response(null, {status: 404});
  });
  const stored = new Map();
  const cache = {match: key => stored.get(key)?.clone(), put: (key, value) => stored.set(key, value)};
  const url = 'https://site.test/certification-status.json';
  const previous = new URL(url);
  previous.searchParams.set('catalog', (await generateStatus(async () => null)).catalogCommit);
  stored.set(previous.href, Response.json({studies: [{status: 'legacy'}]}));
  const first = await certificationFile(new Request(url + '?foo=bar'), cache);
  const result = await first.json();
  assert.equal(result.unavailable, false);
  assert.ok(result.studies.some(study => study.status === 'training'));
  assert.equal(first.headers.get('Cache-Control'), 'public, max-age=900');
  assert.ok(calls.mock.callCount() > 0);
  const total = calls.mock.callCount();
  const second = await certificationFile(new Request(url, {method: 'HEAD'}), cache);
  assert.equal(second.status, 200);
  assert.equal(await second.text(), '');
  assert.equal(calls.mock.callCount(), total);
  assert.equal((await certificationFile(new Request(url, {method: 'POST'}), cache)).status, 405);
});
