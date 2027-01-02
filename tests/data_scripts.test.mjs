// Run the script that brings model data in, in a small made-up site.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFile, execFileSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';

const SCRIPTS = new URL('../scripts/', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));

function write(root, files) {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), {recursive: true});
    writeFileSync(join(root, path), content);
  }
}

/** A folder with `script` and `files`. run() gives the exit code and everything the script printed. */
function site(t, script, files) {
  const root = mkdtempSync(join(tmpdir(), 'site-'));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  cpSync(new URL(script, SCRIPTS), join(root, 'scripts', script));
  if (script === 'pull-labs-data.mjs')
    cpSync(new URL('../src/data/training.ts', SCRIPTS), join(root, 'src/data/training.ts'));
  write(root, files);
  const run = (...args) =>
    new Promise(done => {
      execFile(process.execPath, [join(root, 'scripts', script), ...args], (error, stdout, stderr) => {
        done({code: error?.code ?? 0, output: stdout + stderr});
      });
    });
  return {root, run};
}

test('the recorded data commit is empty or a full commit ID', () => {
  const {commit} = read('labs-data.json');
  assert.ok(commit === null || /^[0-9a-f]{40}$/.test(commit), `labs-data.json: ${commit}`);
});

test('pull-labs-data copies the recorded commit and notices edited copies', async t => {
  const swimmer = {
    workflow: 'swim',
    model: {plant_contract: null},
    screen_budgets: {hold: 11000000, recover: 5120},
    stages: ['hold', 'recover'].map((id, i) => ({
      id,
      position: i + 1,
      warm_start_from: i ? 'hold' : null,
      certification_seeds: 2,
      deliverable: true,
      advancement_gate: {gate_kind: 'swim_paired_v1', swim_behavior: id},
      video: null,
    })),
  };
  const catalog = (...names) =>
    JSON.stringify({
      schema_version: 7,
      models: [
        {
          workflow: 'curriculum',
          model: {plant_contract: {}},
          screen_budgets: {},
          stages: [{video: null}, ...names.map(name => ({video: {path: `/videos/${name}.mp4`}}))],
        },
        {workflow: 'walk', model: {plant_contract: null}, stages: [], screen_budgets: {locomote: 3360}},
        {workflow: 'glide', model: {plant_contract: null}, stages: [], screen_budgets: {glide: 32000}},
        swimmer,
      ],
    });
  const {root, run} = site(t, 'pull-labs-data.mjs', {
    'static/videos/old.mp4': 'old',
    'static/videos/walk.mp4': 'made here',
  });
  const labs = join(root, 'labs');
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-C',
        labs,
        '-c',
        'user.name=test',
        '-c',
        'user.email=test@example.invalid',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      {encoding: 'utf8'},
    ).trim();
  const glide = 'src/data/studies/quetzalcoatlus_northropi/validation.json';
  const trial = 'environments/quetzalcoatlus_northropi/anatomical/assets/validation.json';
  const legacyCatalog = JSON.stringify({schema_version: 6, models: [{stages: []}]});
  write(labs, {
    'media/species.generated.json': legacyCatalog,
    'media/videos/new.mp4': 'video',
    'media/posters/new.jpg': 'poster',
    'examples/keuppia_levante/validation.json': '{}',
    'examples/keuppia_levante/arm.gif': 'arm',
    'examples/nanaimoteuthis_haggarti/validation.json': '{}',
    'examples/nanaimoteuthis_haggarti/swim.gif': 'swim',
    'environments/allosaurus_fragilis/data/footfalls.png': 'steps',
    'docs/reviews/triceratops_horridus_2026_12/anatomy.png': 'horns',
    'docs/reviews/triceratops_horridus_2026_12/footfalls.png': 'steps',
    'docs/reviews/tyrannosaurus_rex_2026_12/anatomy.png': 'legs',
    'docs/reviews/tyrannosaurus_rex_2026_12/footfalls.png': 'steps',
    'docs/reviews/velociraptor_mongoliensis_2026_12/anatomy.png': 'wings',
    'docs/reviews/velociraptor_mongoliensis_2026_12/footfalls.png': 'steps',
  });
  git('init', '--quiet');
  git('add', '.');
  git('commit', '--quiet', '--message', 'Schema 6 before flight');
  const here = path => readFileSync(join(root, path), 'utf8');
  const pin = () => JSON.parse(here('labs-data.json')).commit;

  // A pinned legacy checkout remains verifiable, but cannot overwrite the current site's format.
  write(root, {
    'src/data/species.generated.json': legacyCatalog,
    'labs-data.json': JSON.stringify({commit: git('rev-parse', 'HEAD')}),
    'src/data/studies/keuppia_levante/arm.gif': 'arm',
    'src/data/studies/keuppia_levante/validation.json': '{}',
    'src/data/studies/nanaimoteuthis_haggarti/swim.gif': 'swim',
    'src/data/studies/nanaimoteuthis_haggarti/validation.json': '{}',
    'docs/models/allosaurus_fragilis/img/footfalls.png': 'steps',
    'docs/models/triceratops_horridus/img/anatomy.png': 'horns',
    'docs/models/triceratops_horridus/img/footfalls.png': 'steps',
    'docs/models/tyrannosaurus_rex/img/anatomy.png': 'legs',
    'docs/models/tyrannosaurus_rex/img/footfalls.png': 'steps',
    'docs/models/velociraptor_mongoliensis/img/anatomy.png': 'wings',
    'docs/models/velociraptor_mongoliensis/img/footfalls.png': 'steps',
  });
  assert.equal((await run('--check', '--from', labs)).code, 0);
  assert.match((await run('--from', labs)).output, /Unsupported species catalog schema 6/);
  write(labs, {'examples/quetzalcoatlus_northropi/validation.json': 'legacy glide'});
  git('add', '.');
  git('commit', '--quiet', '--message', 'Schema 6 with flight');
  write(root, {'labs-data.json': JSON.stringify({commit: git('rev-parse', 'HEAD')})});
  assert.equal((await run('--check', '--from', labs)).code, 1);
  write(root, {[glide]: 'legacy glide'});
  assert.equal((await run('--check', '--from', labs)).code, 0);

  // Schema 7 must use the new files, even if older copies happen to remain in the checkout.
  write(root, {'src/data/species.generated.json': catalog('old'), 'labs-data.json': '{"commit": null}'});
  write(labs, {
    'media/species.generated.json': catalog('new'),
    'environments/keuppia_levante/anatomical/assets/validation.json': 'arm trial',
    'environments/keuppia_levante/anatomical/arm.gif': 'new arm',
    'environments/nanaimoteuthis_haggarti/anatomical/assets/validation.json': 'swim trial',
    'environments/nanaimoteuthis_haggarti/anatomical/swim.gif': 'new swim',
    [trial]: 'first glide',
  });
  git('add', '.');
  git('commit', '--quiet', '--message', 'Schema 7');

  assert.match((await run()).output, /is not a checkout of mesozoic-labs/);
  write(labs, {'media/videos/new.mp4': 'an edit nobody committed'});
  const pulled = await run('--from', labs);
  assert.equal(pulled.code, 0, pulled.output);
  assert.doesNotMatch(pulled.output, /git pull/);
  assert.equal(here('src/data/species.generated.json'), catalog('new'));
  assert.equal(here('static/videos/new.mp4'), 'video');
  assert.equal(here('static/img/posters/new.jpg'), 'poster');
  assert.equal(here('src/data/studies/keuppia_levante/arm.gif'), 'new arm');
  assert.equal(here('src/data/studies/keuppia_levante/validation.json'), 'arm trial');
  assert.equal(here('src/data/studies/nanaimoteuthis_haggarti/swim.gif'), 'new swim');
  assert.equal(here('src/data/studies/nanaimoteuthis_haggarti/validation.json'), 'swim trial');
  assert.equal(here(glide), 'first glide');
  assert.equal(here('docs/models/triceratops_horridus/img/anatomy.png'), 'horns');
  assert.equal(here('docs/models/tyrannosaurus_rex/img/anatomy.png'), 'legs');
  assert.equal(here('docs/models/velociraptor_mongoliensis/img/anatomy.png'), 'wings');
  assert.equal(pin(), git('rev-parse', 'HEAD'));
  assert.ok(!existsSync(join(root, 'static/videos/old.mp4')), 'a video that left the catalog must go');
  assert.equal(here('static/videos/walk.mp4'), 'made here');

  write(labs, {'media/posters/new.jpg': 'a sharper poster', 'media/videos/new.mp4': 'video'});
  git('commit', '--quiet', '--all', '--message', 'Poster');
  const next = await run('--from', labs);
  assert.equal(next.code, 0);
  assert.doesNotMatch(next.output, /git pull/, 'this checkout follows the recorded commit');
  assert.equal(here('static/img/posters/new.jpg'), 'a sharper poster');
  assert.equal(pin(), git('rev-parse', 'HEAD'));

  assert.equal((await run('--check', '--from', labs)).code, 0);
  assert.match((await run('--from', labs)).output, /Nothing changed/);
  write(root, {'src/data/species.generated.json': catalog()});
  const edited = await run('--check', '--from', labs);
  assert.equal(edited.code, 1);
  assert.match(edited.output, /differ from mesozoic-labs[^]*species\.generated\.json/);

  // The recorded commit may be gone for good, or the checkout may be out of date.
  write(root, {
    'src/data/species.generated.json': catalog('new'),
    'labs-data.json': JSON.stringify({commit: 'f'.repeat(40)}),
  });
  const moved = await run('--from', labs);
  assert.equal(moved.code, 0);
  assert.match(moved.output, /doesn't include f{40}[^]*git pull/);
  assert.equal(pin(), git('rev-parse', 'HEAD'));

  write(root, {[glide]: 'uncommitted edit'});
  assert.equal((await run('--check', '--from', labs)).code, 1);
  write(labs, {[trial]: 'second glide'});
  git('commit', '--quiet', '--all', '--message', 'Update flight trial');
  assert.equal((await run('--from', labs)).code, 0);
  assert.equal(here(glide), 'second glide');

  // Unsupported schemas, unknown workflows and missing study records leave the last good copy intact.
  const lastGood = pin();
  for (const [change, expected] of [
    [{models: [{...swimmer, stages: []}]}, /Stages disagree/],
    [{models: [{...swimmer, stages: swimmer.stages.slice(0, 1)}]}, /Incomplete swimming curriculum/],
    [{models: [{...swimmer, stages: swimmer.stages.toReversed()}]}, /Invalid swimming curriculum/],
    [{models: [{workflow: 'walk', stages: [], screen_budgets: {locomote: 3360}}]}, /Invalid plant contract/],
    [{models: [{workflow: 'walk', stages: [], screen_budgets: {'': 3360}}]}, /Invalid screen budgets/],
    [{schema_version: 8}, /Unsupported species catalog schema 8/],
    [{models: [{workflow: 'unknown', stages: []}]}, /Unsupported training workflow/],
    [{models: [{workflow: 'glide', stages: [{video: null}]}]}, /Stages disagree/],
    [{models: [{workflow: 'walk', stages: [], screen_budgets: {locomote: 0}}]}, /Invalid screen budgets/],
  ]) {
    write(labs, {'media/species.generated.json': JSON.stringify({...JSON.parse(catalog('new')), ...change})});
    git('commit', '--quiet', '--all', '--message', 'Incompatible input');
    const bad = await run('--from', labs);
    assert.equal(bad.code, 1);
    assert.match(bad.output, expected);
    assert.equal(pin(), lastGood);
    assert.equal(here('src/data/species.generated.json'), catalog('new'));
    assert.equal(here('static/videos/new.mp4'), 'video');
  }
  write(labs, {'media/species.generated.json': catalog('new'), 'media/videos/new.mp4': 'replacement'});
  git('rm', '--quiet', trial);
  git('commit', '--quiet', '--all', '--message', 'Missing study');
  const missing = await run('--from', labs);
  assert.equal(missing.code, 1);
  assert.match(missing.output, /quetzalcoatlus_northropi\/anatomical\/assets\/validation\.json/);
  assert.equal(pin(), lastGood);
  assert.equal(here(glide), 'second glide');
  assert.equal(here('static/videos/new.mp4'), 'video');

  // A catalog that names a missing video must change nothing here.
  write(root, {'src/data/species.generated.json': catalog()});
  write(labs, {'media/species.generated.json': catalog('new', 'missing')});
  git('commit', '--quiet', '--all', '--message', 'Broken');
  const broken = await run('--from', labs);
  assert.equal(broken.code, 1);
  assert.match(broken.output, /missing\.mp4/);
  assert.equal(here('src/data/species.generated.json'), catalog());
  write(root, {'src/data/species.generated.json': catalog('new')});
  assert.equal(
    (await run('--check', '--from', labs)).code,
    0,
    '--check compares with the recorded commit, not with the newest',
  );
});
