import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createContext} from 'node:vm';
import {load} from './load-typescript.mjs';

const species = 'tyrannosaurus_rex';
const embodiment = 'anatomical';
const release = 'abcd0123'.repeat(8);
const plant = {physics_revision: 7, policy_interface_revision: 13, visual_revision: 6};
const manifest = {
  schema: 'mesozoic-replay/v1',
  species,
  embodiment,
  algorithm: 'ppo',
  stage: 'recover',
  release,
  plant,
  videos: {clean: release + '/clean.mp4', dashboard: release + '/dashboard.mp4'},
  poster: release + '/poster.webp',
};
const signal = new AbortController().signal;
const reader = (fetch, replayDescriptions = {}) =>
  load(
    'components/AnimalPage/replays.ts',
    {
      '@site/src/data/replayDescriptions': {replayDescriptions},
    },
    createContext({fetch}),
  ).loadReplay;

test('every land stage has its own latest pointer and immutable pair of recordings', async () => {
  for (const stage of ['hold', 'recover', 'locomote', 'follow_direction']) {
    const base = `https://media.mesozoiclabs.com/replays/${species}/anatomical/ppo/${stage}/`;
    let request;
    const read = reader(async (url, options) => {
      request = {url, options};
      return Response.json({...manifest, stage});
    });
    const replay = await read(species, embodiment, stage, signal);
    assert.equal(request.url, base + 'latest.json');
    assert.equal(request.options.signal, signal);
    assert.equal(request.options.cache, 'no-store');
    assert.equal(request.options.credentials, 'omit');
    assert.equal(request.options.redirect, 'error');
    assert.equal(request.options.referrerPolicy, 'no-referrer');
    assert.deepEqual(structuredClone(replay), {
      clean: base + manifest.videos.clean,
      dashboard: base + manifest.videos.dashboard,
      poster: base + manifest.poster,
      plant,
      verdict: {status: 'unverified'},
    });
  }
});

test('only complete, consistent certified groups can supply a Ready verdict', async () => {
  let patch;
  const read = reader(() => Response.json({...manifest, ...patch}));
  const verdict = async metadata => {
    patch = metadata;
    const result = await read(species, embodiment, 'recover', signal);
    assert.ok(result?.dashboard.endsWith(manifest.videos.dashboard), 'the recording remains available');
    return structuredClone(result.verdict);
  };
  const single = {status: 'certified', certification: {passing_seeds: 1, required_seeds: 1}};
  const group = {status: 'replicated', certification: {passing_seeds: 3, required_seeds: 2}};
  assert.deepEqual(await verdict(single), {status: 'certified', passingSeeds: 1});
  assert.deepEqual(await verdict(group), {status: 'replicated', passingSeeds: 3});
  assert.deepEqual(await verdict({...group, status: 'preview'}), {status: 'preview'});
  for (const bad of [
    {},
    {status: 'unknown'},
    {status: 'certified'},
    {status: 'provisional'},
    {...single, status: 'replicated'},
    {...group, status: 'certified'},
    {...group, plant: undefined},
    {...group, reconstruction: {}},
    {...group, certified: false},
    {...group, certification: null},
    {...group, certification: {passing_seeds: 2, required_seeds: 3}},
  ])
    assert.deepEqual(await verdict(bad), {status: 'unverified'});
  for (const key of ['passing_seeds', 'required_seeds']) {
    for (const value of [undefined, null, true, '2', 0, -1, 2.5, Number.MAX_SAFE_INTEGER + 1]) {
      assert.deepEqual(await verdict({...group, certification: {...group.certification, [key]: value}}), {
        status: 'unverified',
      });
    }
  }
});

test('use published episode text when available and match local descriptions by exact release', async () => {
  const local = {description: 'The body tilts.', dashboardSummary: 'The tilt reaches 12 degrees.'};
  let current = manifest;
  const read = reader(() => Response.json(current), {[release]: local});
  const lookup = () => read(species, embodiment, 'recover', signal);
  const legacy = await lookup();
  assert.equal(legacy.description, local.description);
  assert.equal(legacy.dashboardSummary, local.dashboardSummary);

  current = {...manifest, description: ' The body tilts to the left. ', dashboard_summary: '   '};
  const partial = await lookup();
  assert.equal(partial.description, 'The body tilts to the left.');
  assert.equal(partial.dashboardSummary, local.dashboardSummary);
  current = {...manifest, description: {}, dashboard_summary: ' Peak tilt is 12 degrees. '};
  const dashboard = await lookup();
  assert.equal(dashboard.description, local.description);
  assert.equal(dashboard.dashboardSummary, 'Peak tilt is 12 degrees.');

  const next = 'e'.repeat(64);
  current = {
    ...manifest,
    release: next,
    description: ' ',
    dashboard_summary: [],
    videos: {clean: next + '/clean.mp4', dashboard: next + '/dashboard.mp4'},
    poster: next + '/poster.webp',
  };
  const changed = await lookup();
  assert.equal(changed.description, undefined);
  assert.equal(changed.dashboardSummary, undefined);
  assert.ok(changed.clean.endsWith(next + '/clean.mp4'));
});

test('support older recordings with unknown plant revisions but reject malformed recorded plants', async () => {
  let recorded;
  const read = reader(() => Response.json({...manifest, plant: recorded}));
  const legacy = await read(species, embodiment, 'recover', signal);
  assert.equal(legacy.plant, undefined);
  assert.ok(legacy.clean.endsWith(manifest.videos.clean));
  for (recorded of [
    null,
    [],
    {},
    {physics_revision: 7},
    {...plant, physics_revision: 0},
    {...plant, visual_revision: -1},
    {...plant, policy_interface_revision: '2'},
    {...plant, visual_revision: false},
    {...plant, policy_interface_revision: 1.5},
    {...plant, physics_revision: Number.MAX_SAFE_INTEGER + 1},
  ])
    assert.equal(await read(species, embodiment, 'recover', signal), null);
});

test('never consult the media host for robots, unsafe IDs, unknown stages or cancelled requests', async () => {
  let requested = false;
  const read = reader(() => {
    requested = true;
  });
  await read(species, 'robot', 'hold', signal);
  await read(species, embodiment, 'follow', signal);
  await read('../other', embodiment, 'hold', signal);
  await read('animal%2fother', embodiment, 'hold', signal);
  await read(species, embodiment, 'hold', AbortSignal.abort());
  assert.equal(requested, false);
});

test('ignore a late release after leaving a profile', async () => {
  const pending = new AbortController();
  const read = reader(() => {
    pending.abort();
    return Response.json(manifest);
  });
  assert.equal(await read(species, embodiment, 'recover', pending.signal), null);
});

test('ignore mismatched identities, bad URLs, partial releases and unavailable recordings', async () => {
  let respond;
  const read = reader(() => respond());
  for (const patch of [
    {schema: 'mesozoic-replay/v2'},
    {species: 'other'},
    {embodiment: 'robot'},
    {algorithm: 'sac'},
    {stage: 'hold'},
    {release: null},
    {release: release.toUpperCase()},
    {poster: 'https://example.com/poster.webp'},
    {videos: null},
    {videos: {clean: manifest.videos.clean}},
    {videos: {...manifest.videos, clean: '../clean.mp4'}},
    {videos: {...manifest.videos, dashboard: 'a'.repeat(64) + '/dashboard.mp4'}},
  ]) {
    respond = () => Response.json({...manifest, ...patch});
    assert.equal(await read(species, embodiment, 'recover', signal), null);
  }
  for (respond of [
    () => new Response(null, {status: 204}),
    () => new Response('missing', {status: 404}),
    () => Response.json(manifest, {status: 206}),
    () => new Response('bad JSON'),
    () => Response.json(null),
    () => {
      throw new Error('offline');
    },
  ])
    assert.equal(await read(species, embodiment, 'recover', signal), null);
});
