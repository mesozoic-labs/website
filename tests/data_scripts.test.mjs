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
  const catalog = (...names) =>
    JSON.stringify({
      models: [{stages: [{video: null}, ...names.map(name => ({video: {path: `/videos/${name}.mp4`}}))]}],
    });
  const {root, run} = site(t, 'pull-labs-data.mjs', {
    'labs-data.json': '{"commit": null}',
    'src/data/species.generated.json': catalog('old'),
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
  write(labs, {
    'media/species.generated.json': catalog('new'),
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
  git('commit', '--quiet', '--message', 'Data');
  const here = path => readFileSync(join(root, path), 'utf8');

  assert.match((await run()).output, /is not a checkout of mesozoic-labs/);
  write(labs, {'media/videos/new.mp4': 'an edit nobody committed'});
  const pulled = await run('--from', labs);
  assert.equal(pulled.code, 0, pulled.output);
  assert.doesNotMatch(pulled.output, /git pull/);
  assert.equal(here('src/data/species.generated.json'), catalog('new'));
  assert.equal(here('static/videos/new.mp4'), 'video');
  assert.equal(here('static/img/posters/new.jpg'), 'poster');
  assert.equal(here('src/data/studies/keuppia_levante/arm.gif'), 'arm');
  assert.equal(here('docs/models/triceratops_horridus/img/anatomy.png'), 'horns');
  assert.equal(here('docs/models/tyrannosaurus_rex/img/anatomy.png'), 'legs');
  assert.equal(here('docs/models/velociraptor_mongoliensis/img/anatomy.png'), 'wings');
  assert.equal(JSON.parse(here('labs-data.json')).commit, git('rev-parse', 'HEAD'));
  assert.ok(!existsSync(join(root, 'static/videos/old.mp4')), 'a video that left the catalog must go');
  assert.equal(here('static/videos/walk.mp4'), 'made here');

  write(labs, {'media/posters/new.jpg': 'a sharper poster'});
  git('commit', '--quiet', '--all', '--message', 'Poster');
  const next = await run('--from', labs);
  assert.equal(next.code, 0);
  assert.doesNotMatch(next.output, /git pull/, 'this checkout follows the recorded commit');
  assert.equal(here('static/img/posters/new.jpg'), 'a sharper poster');
  assert.equal(JSON.parse(here('labs-data.json')).commit, git('rev-parse', 'HEAD'));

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
  assert.equal(JSON.parse(here('labs-data.json')).commit, git('rev-parse', 'HEAD'));

  // The first pin with a flight model must take over even if the snapshot is identical.
  const glide = 'src/data/studies/quetzalcoatlus_northropi/validation.json';
  const trial = 'examples/quetzalcoatlus_northropi/validation.json';
  write(root, {[glide]: 'first glide'});
  write(labs, {[trial]: 'first glide'});
  git('add', trial);
  git('commit', '--quiet', '--message', 'Add flight trial');
  assert.equal((await run('--from', labs)).code, 0);
  assert.equal(JSON.parse(here('labs-data.json')).commit, git('rev-parse', 'HEAD'));
  write(root, {[glide]: 'uncommitted edit'});
  assert.equal((await run('--check', '--from', labs)).code, 1);
  write(labs, {[trial]: 'second glide'});
  git('commit', '--quiet', '--all', '--message', 'Update flight trial');
  assert.equal((await run('--from', labs)).code, 0);
  assert.equal(here(glide), 'second glide');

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

  // Catalog v7 moves the studies, even if old example files are still present.
  write(labs, {
    'media/species.generated.json': JSON.stringify({schema_version: 7, ...JSON.parse(catalog('new'))}),
    'environments/keuppia_levante/anatomical/assets/validation.json': 'arm test',
    'environments/keuppia_levante/anatomical/arm.gif': 'new arm',
    'environments/nanaimoteuthis_haggarti/anatomical/assets/validation.json': 'swim test',
    'environments/nanaimoteuthis_haggarti/anatomical/swim.gif': 'new swim',
  });
  git('add', '.');
  git('commit', '--quiet', '--message', 'Move marine studies into environments');
  const missingFlight = await run('--from', labs);
  assert.equal(missingFlight.code, 1);
  assert.match(missingFlight.output, /quetzalcoatlus_northropi\/anatomical\/assets\/validation\.json/);
  assert.equal(here(glide), 'second glide');
  assert.equal((await run('--check', '--from', labs)).code, 0);

  write(labs, {'environments/quetzalcoatlus_northropi/anatomical/assets/validation.json': 'new glide'});
  git('add', '.');
  git('commit', '--quiet', '--message', 'Move flight study into environments');
  const migrated = await run('--from', labs);
  assert.equal(migrated.code, 0, migrated.output);
  assert.equal(here('src/data/studies/keuppia_levante/validation.json'), 'arm test');
  assert.equal(here('src/data/studies/keuppia_levante/arm.gif'), 'new arm');
  assert.equal(here('src/data/studies/nanaimoteuthis_haggarti/validation.json'), 'swim test');
  assert.equal(here('src/data/studies/nanaimoteuthis_haggarti/swim.gif'), 'new swim');
  assert.equal(here(glide), 'new glide');
  assert.equal((await run('--check', '--from', labs)).code, 0);
  assert.match((await run('--from', labs)).output, /Nothing changed/);
});
