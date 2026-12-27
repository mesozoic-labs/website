// Makes the invented robots of tests/fixtures/guides: clones of their repositories, and copies of their guides.
//
//   node tests/make-guides.mjs FOLDER     then   GUIDES_FROM=FOLDER npx docusaurus build   shows a site with several robots
import {execFileSync, spawnSync} from 'node:child_process';
import {cpSync, mkdirSync, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';

const FIXTURES = join(import.meta.dirname, 'fixtures/guides');
const {robots} = JSON.parse(readFileSync(join(FIXTURES, 'robots.json'), 'utf8'));

/** Runs git in a folder, always with the same author and on the same day, so that commits have the same name each time. */
export function git(folder, ...args) {
  const day = '2027-03-14T12:00:00Z', env = {...process.env, GIT_AUTHOR_DATE: day, GIT_COMMITTER_DATE: day, GIT_CONFIG_GLOBAL: '/dev/null'};
  return execFileSync('git', ['-C', folder, '-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args], {encoding: 'utf8', env, stdio: 'pipe'}).trim();
}

/** Commits what lies in a clone, and publishes it. */
export function commit(folder, publish = true) {
  git(folder, 'add', '--all');
  git(folder, 'commit', '--quiet', '--allow-empty', '--message', 'A new version');
  if (publish) git(folder, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
}

/** `folder` gets the list and repos/NAME, a clone for each robot with a guide. */
export function makeClones(folder) {
  mkdirSync(join(folder, 'repos'), {recursive: true});
  cpSync(join(FIXTURES, 'robots.json'), join(folder, 'robots.json'));
  for (const {repository} of robots.filter(({repository}) => repository)) {
    const clone = join(folder, 'repos', repository.split('/')[1]);
    cpSync(join(FIXTURES, 'sources', repository.split('/')[1]), clone, {recursive: true});
    git(clone, 'init', '--quiet', '--initial-branch', 'main');
    git(clone, 'remote', 'add', 'origin', `https://github.com/${repository}.git`);
    commit(clone);
  }
}

/** Runs scripts/take-guide.mjs in `folder`. Gives its exit code and everything that it says. */
export function take(folder, id, ...args) {
  const from = robots.filter(({repository}) => repository).map(({repository}) => repository.split('/')[1]).flatMap(name => ['--from', `${name}=${join(folder, 'repos', name)}`]);
  const {status, stdout, stderr} = spawnSync(process.execPath, [resolve(import.meta.dirname, '../scripts/take-guide.mjs'), id, ...from, ...args], {encoding: 'utf8', env: {...process.env, GUIDES_FROM: folder}});
  return {code: status, output: stdout + stderr};
}

if (process.argv[1] === import.meta.filename) {
  const folder = resolve(process.argv[2]);
  makeClones(folder);
  for (const {id, repository} of robots) if (repository) console.log(take(folder, id).output.trim());
}
