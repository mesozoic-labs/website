// Run the script that brings model data in, in a small made-up site.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFile, execFileSync} from 'node:child_process';
import {cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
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
  const run = (...args) => new Promise(done => {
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
  const catalog = (...names) => JSON.stringify({models: [{stages: [
    {video: null}, ...names.map(name => ({video: {path: `/videos/${name}.mp4`}})),
  ]}]});
  const {root, run} = site(t, 'pull-labs-data.mjs', {
    'labs-data.json': '{"commit": null}',
    'src/data/species.generated.json': catalog('old'),
    'static/videos/old.mp4': 'old',
    'static/videos/walk.mp4': 'made here',
    'static/exhibits/bird/exhibit.json': '{}',
    'static/exhibits/robot/exhibit.json': '{"source": "environments/robot.xml"}',
    'static/exhibits/robot/designs/2026-01-02.xml': 'an older design',
  });
  const labs = join(root, 'labs');
  const git = (...args) => execFileSync('git', ['-C', labs, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid',
    '-c', 'commit.gpgsign=false', ...args], {encoding: 'utf8'}).trim();
  write(labs, {
    'environments/robot.xml': 'a draft',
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
  const on = (day, ...args) => { process.env.GIT_COMMITTER_DATE = `${day}T12:00:00Z`; git(...args); delete process.env.GIT_COMMITTER_DATE; };
  git('init', '--quiet');
  git('add', '.');
  on('2026-02-03', 'commit', '--quiet', '--message', 'Data');
  git('switch', '--quiet', '--create', 'design');
  write(labs, {'environments/robot.xml': 'a new design'});
  on('2026-02-04', 'commit', '--quiet', '--all', '--message', 'Robot');
  git('switch', '--quiet', '-');
  on('2026-03-04', 'merge', '--quiet', '--no-ff', '--message', 'Merge the robot', 'design');
  on('2026-05-06', 'commit', '--quiet', '--allow-empty', '--message', 'Something else');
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
  assert.equal(here('static/exhibits/robot/designs/2026-03-04.xml'), 'a new design', 'a robot gets the day when its last change was merged');
  assert.equal(here('static/exhibits/robot/designs/2026-01-02.xml'), 'an older design');

  write(labs, {'environments/robot.xml': '<!-- checked -->a new design'});
  git('commit', '--quiet', '--all', '--message', 'A comment');
  const next = await run('--from', labs);
  assert.equal(next.code, 0);
  assert.doesNotMatch(next.output, /git pull/, 'this checkout follows the recorded commit');
  assert.deepEqual(readdirSync(join(root, 'static/exhibits/robot/designs')), ['2026-01-02.xml', '2026-03-04.xml'], 'a comment makes no new design');

  // README.md: a design that npm test refuses is deleted here. If the repair takes the change back, no file is new, but the commit is.
  write(labs, {'environments/robot.xml': 'a broken design'});
  on('2026-07-08', 'commit', '--quiet', '--all', '--message', 'Broken robot');
  assert.equal((await run('--from', labs)).code, 0);
  rmSync(join(root, 'static/exhibits/robot/designs/2026-07-08.xml'));
  write(labs, {'environments/robot.xml': 'a new design'});
  on('2026-07-09', 'commit', '--quiet', '--all', '--message', 'Repaired robot');
  assert.equal((await run('--from', labs)).code, 0);
  assert.equal(JSON.parse(here('labs-data.json')).commit, git('rev-parse', 'HEAD'));

  assert.equal((await run('--check', '--from', labs)).code, 0);
  assert.match((await run('--from', labs)).output, /Nothing changed/);
  write(root, {'src/data/species.generated.json': catalog()});
  const edited = await run('--check', '--from', labs);
  assert.equal(edited.code, 1);
  assert.match(edited.output, /differ from mesozoic-labs[^]*species\.generated\.json/);

  // The recorded commit may be gone for good, or the checkout may be out of date.
  write(root, {'src/data/species.generated.json': catalog('new'), 'labs-data.json': JSON.stringify({commit: 'f'.repeat(40)})});
  const moved = await run('--from', labs);
  assert.equal(moved.code, 0);
  assert.match(moved.output, /doesn't include f{40}[^]*git pull/);
  assert.equal(JSON.parse(here('labs-data.json')).commit, git('rev-parse', 'HEAD'));
  write(root, {'static/exhibits/robot/designs/2027-01-02.xml': 'a draft that nobody deleted'});
  assert.match((await run('--check', '--from', labs)).output, /2027-01-02\.xml is newer than this robot in mesozoic-labs/);
  rmSync(join(root, 'static/exhibits/robot/designs/2027-01-02.xml'));

  // A catalog that names a missing video must change nothing here.
  write(root, {'src/data/species.generated.json': catalog()});
  write(labs, {'media/species.generated.json': catalog('new', 'missing')});
  git('commit', '--quiet', '--all', '--message', 'Broken');
  const broken = await run('--from', labs);
  assert.equal(broken.code, 1);
  assert.match(broken.output, /missing\.mp4/);
  assert.equal(here('src/data/species.generated.json'), catalog());
  write(root, {'src/data/species.generated.json': catalog('new')});
  assert.equal((await run('--check', '--from', labs)).code, 0, '--check compares with the recorded commit, not with the newest');
});

test('a job asks only for pull requests of our own repository', () => {
  // Everybody may open one from a fork, with the same name of the branch.
  const jobs = new URL('../.github/workflows/', import.meta.url), asks = readdirSync(jobs).flatMap(file => readFileSync(new URL(file, jobs), 'utf8').match(/gh pr list.*/g)?.map(line => [file, line]) ?? []);
  assert.ok(asks.length);
  for (const [file, line] of asks) assert.match(line, /--json \S*isCrossRepository.*select\(\.isCrossRepository \| not\)/, file);
});
