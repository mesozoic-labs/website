import assert from 'node:assert/strict';
import {test} from 'node:test';
import {requireModel} from '../src/data/species.ts';
import {hubEvidence} from '../worker/hubEvidence.ts';

const model = requireModel('velociraptor_mongoliensis', 'anatomical');
const stage = model.stages.find(stage => stage.id === 'hold');
const read = (group, replay) => hubEvidence(model, stage, group, replay);
const release = '0123abcd'.repeat(8);
const plant = {physics_revision: 7, policy_interface_revision: 17, visual_revision: 8};
const replay = {
  schema: 'mesozoic-replay/v1',
  species: model.species,
  embodiment: model.embodiment,
  algorithm: 'ppo',
  stage: stage.id,
  release,
  videos: {clean: release + '/clean.mp4', dashboard: release + '/dashboard.mp4'},
  poster: release + '/poster.webp',
  plant,
  description: 'The animal stands.',
  dashboard_summary: 'A recorded episode.',
};
const preview = {
  ...replay,
  status: 'preview',
  training_seed: 42,
  description: 'Preview · 2 of 2 training seeds passed the original test.',
};
const replicated = {...replay, status: 'replicated', certification: {passing_seeds: 2, required_seeds: 2}};
const group = {
  schema: 'mesozoic.hub-seeds/v1',
  species: model.species,
  embodiment: model.embodiment,
  algorithm: 'PPO',
  behavior: stage.id,
  gate_kind: 'hold_quality_heading/v1',
  default_seed: 42,
  seeds: {0: 'hold-0', 42: 'hold-42'},
  required_seeds: 2,
  status: 'replicated',
};

test('only the group verdict, count, gate and recorded revisions leave the Hub reader', () => {
  assert.deepEqual(read(group, replicated), {
    plant,
    verdict: {status: 'replicated', passingSeeds: 2},
    gateKind: group.gate_kind,
  });
  const single = {...group, status: 'certified', default_seed: 0, seeds: {0: 'hold-0'}, required_seeds: 1};
  const pair = {...replay, status: 'certified', certification: {passing_seeds: 1, required_seeds: 1}};
  assert.deepEqual(read(single, pair), {
    plant,
    verdict: {status: 'certified', passingSeeds: 1},
    gateKind: group.gate_kind,
  });
});

test('explicit previews are reviewable without a group, even after a successful experiment', () => {
  const evidence = {plant, verdict: {status: 'preview'}};
  assert.deepEqual(read(undefined, preview), evidence);
  assert.deepEqual(read(undefined, {...preview, reconstruction: {}}), evidence);
  assert.equal(read(undefined, replay), undefined);
  assert.equal(read(undefined, {...replicated, status: 'preview'}), undefined);
  assert.equal(read(undefined, {...preview, plant: undefined}), undefined);
  assert.equal(read(group, preview), undefined);
  assert.equal(read(null, preview), undefined);
});

test('a replay cannot certify an incomplete, unrelated or inconsistent group', () => {
  for (const invalid of [undefined, null, [], {}]) assert.equal(read(invalid, replicated), undefined);
  for (const patch of [
    {schema: 'mesozoic.hub-release/v1'},
    {species: 'other'},
    {embodiment: 'robot'},
    {algorithm: 'ppo'},
    {behavior: 'recover'},
    {gate_kind: ''},
    {status: 'provisional'},
    {provisional: true},
    {certified: false},
    {reconstruction: {}},
    {status: 'certified'},
    {required_seeds: 1},
    {default_seed: '42'},
    {default_seed: 1},
    {seeds: ['hold-0', 'hold-42']},
    {seeds: {42: 'hold-42'}},
    {seeds: {42: 'hold-42', 54: 'hold-42'}},
    {seeds: {42: 'hold-42', '042': 'another-run'}},
    {seeds: {42: 'hold-42', 54: '../unsafe'}},
    {seeds: {42: 'hold-42', 54: 'auto'}},
  ])
    assert.equal(read({...group, ...patch}, replicated), undefined, JSON.stringify(patch));
});

test('a group cannot certify a missing, mismatched or reconstructed replay', () => {
  assert.equal(read(group, undefined), undefined);
  assert.equal(read(undefined, replicated), undefined);
  for (const patch of [
    {schema: 'other'},
    {species: 'other'},
    {embodiment: 'robot'},
    {algorithm: 'PPO'},
    {stage: 'recover'},
    {plant: undefined},
    {plant: {...plant, physics_revision: 0}},
    {poster: 'another/poster.webp'},
    {reconstruction: {}},
    {certified: false},
    {provisional: true},
    {status: 'provisional'},
    {certification: {passing_seeds: 3, required_seeds: 2}},
    {certification: {passing_seeds: 2, required_seeds: 3}},
    {certification: {passing_seeds: 2, required_seeds: 1}},
  ])
    assert.equal(read(group, {...replicated, ...patch}), undefined, JSON.stringify(patch));
});
