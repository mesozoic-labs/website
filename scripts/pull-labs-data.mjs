// Copy the species catalog, its training videos, the octopus trials and the model pages' figures from a checkout of
// mesozoic-labs.
//
//   node scripts/pull-labs-data.mjs                 take the current commit of ../mesozoic-labs
//   node scripts/pull-labs-data.mjs --from FOLDER   take it from another checkout
//   node scripts/pull-labs-data.mjs --check         compare with the recorded commit and change nothing
//
// labs-data.json records the commit. Files are read from that commit and not from the working folder, so
// unfinished edits in the checkout never reach the site.
//
// It also adds a design to each robot under /play whose file changed there.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {parseArgs} from 'node:util';

const SITE = resolve(import.meta.dirname, '..');
const RECORD = join(SITE, 'labs-data.json');
const CATALOG = 'src/data/species.generated.json';
/** The other copies: their path here, then their path in mesozoic-labs. */
const FILES = [
  ['src/data/studies/keuppia_levante/arm.gif', 'examples/keuppia_levante/arm.gif'],
  ['src/data/studies/keuppia_levante/validation.json', 'examples/keuppia_levante/validation.json'],
  ['src/data/studies/nanaimoteuthis_haggarti/swim.gif', 'examples/nanaimoteuthis_haggarti/swim.gif'],
  ['src/data/studies/nanaimoteuthis_haggarti/validation.json', 'examples/nanaimoteuthis_haggarti/validation.json'],
  ['docs/models/allosaurus_fragilis/img/footfalls.png', 'environments/allosaurus_fragilis/data/footfalls.png'],
  ['docs/models/triceratops_horridus/img/anatomy.png', 'docs/reviews/triceratops_horridus_2026_12/anatomy.png'],
  ['docs/models/triceratops_horridus/img/footfalls.png', 'docs/reviews/triceratops_horridus_2026_12/footfalls.png'],
  ['docs/models/tyrannosaurus_rex/img/anatomy.png', 'docs/reviews/tyrannosaurus_rex_2026_12/anatomy.png'],
  ['docs/models/tyrannosaurus_rex/img/footfalls.png', 'docs/reviews/tyrannosaurus_rex_2026_12/footfalls.png'],
  ['docs/models/velociraptor_mongoliensis/img/anatomy.png', 'docs/reviews/velociraptor_mongoliensis_2026_12/anatomy.png'],
  ['docs/models/velociraptor_mongoliensis/img/footfalls.png', 'docs/reviews/velociraptor_mongoliensis_2026_12/footfalls.png'],
];

/** The videos and posters a catalog names: their path here, then their path in mesozoic-labs. */
function media(catalog) {
  const videos = catalog.models.flatMap(model => model.stages).filter(stage => stage.video).map(stage => stage.video.path);
  return videos.flatMap(path => {
    const name = path.match(/^\/videos\/([\w-]+)\.mp4$/)?.[1];
    if (!name) throw new Error(`The catalog names a video in an unexpected place: ${path}`);
    return [
      [`static/videos/${name}.mp4`, `media/videos/${name}.mp4`],
      [`static/img/posters/${name}.jpg`, `media/posters/${name}.jpg`],
    ];
  });
}

/** The newest design of each robot under /play, named after the day its file last changed on the main branch. Older designs stay. */
function designs(git, commit, read) {
  const root = join(SITE, 'static/exhibits'), names = existsSync(root) ? readdirSync(root) : [];
  const withoutComments = file => file.toString().replace(/<!--[^]*?-->/g, '');
  return names.filter(name => existsSync(join(root, name, 'exhibit.json'))).flatMap(name => {
    const folder = join(root, name, 'designs');
    let source;
    try { ({source} = JSON.parse(readFileSync(join(root, name, 'exhibit.json'), 'utf8'))); } catch (error) {
      throw new Error(`static/exhibits/${name}/exhibit.json has a typing mistake: ${error.message}`);
    }
    if (!source) return [];
    // A change of its comments alone makes no new design.
    const newest = existsSync(folder) && readdirSync(folder).filter(file => file.endsWith('.xml')).sort().at(-1);
    if (newest && withoutComments(readFileSync(join(folder, newest))) === withoutComments(read(source))) return [];
    const day = git('log', '-1', '--first-parent', '--format=%cs', commit, '--', source).toString().trim();
    if (newest > `${day}.xml`) {
      throw new Error(`static/exhibits/${name}/designs/${newest} is newer than this robot in mesozoic-labs at ${commit}. Is that checkout up to date? If you put the design there yourself, delete it.`);
    }
    return [[`static/exhibits/${name}/designs/${day}.xml`, source]];
  });
}

function main() {
  const {values: options} = parseArgs({options: {
    from: {type: 'string', default: join(SITE, '../mesozoic-labs')},
    check: {type: 'boolean', default: false},
  }});
  const labs = resolve(options.from);
  if (!existsSync(join(labs, '.git'))) {
    throw new Error(`${labs} is not a checkout of mesozoic-labs. Clone it there, or name another folder with --from.`);
  }
  const git = (...args) => execFileSync('git', ['-C', labs, ...args], {maxBuffer: 2 ** 30, stdio: 'pipe'});
  if (git('rev-parse', '--is-shallow-repository').toString().trim() === 'true') {
    throw new Error(`${labs} has only a part of its history, which says when a robot changed. Get the rest with: git fetch --unshallow`);
  }

  const recorded = JSON.parse(readFileSync(RECORD, 'utf8')).commit;
  if (options.check && !recorded) throw new Error('labs-data.json records no commit yet. Run this once without --check.');
  const commit = options.check ? recorded : git('rev-parse', 'HEAD').toString().trim();

  /** What a commit holds, and what is different here. */
  const compare = commit => {
    const read = path => git('cat-file', 'blob', `${commit}:${path}`), catalog = read('media/species.generated.json');
    const files = new Map([[CATALOG, catalog]]);
    for (const [here, there] of [...media(JSON.parse(catalog)), ...designs(git, commit, read), ...FILES]) files.set(here, read(there));

    const changed = [...files].filter(([path, content]) => {
      const target = join(SITE, path);
      return !existsSync(target) || !readFileSync(target).equals(content);
    });
    const current = media(JSON.parse(readFileSync(join(SITE, CATALOG), 'utf8'))).map(([here]) => here);
    const dropped = current.filter(path => !files.has(path) && existsSync(join(SITE, path)));
    return {files, changed, dropped, list: [...changed.map(([path]) => path), ...dropped.map(path => `${path} (no longer in the catalog)`)]};
  };
  // Read everything before writing anything, so a missing file leaves the site as it was.
  const {files, changed, dropped, list} = compare(commit);

  if (options.check) {
    if (list.length) throw new Error(`These files differ from mesozoic-labs at ${commit}:\n  ${list.join('\n  ')}`);
    console.log(`${files.size} files match mesozoic-labs at ${commit}.`);
    return;
  }
  // A file that was changed and then changed back is right here, but the recorded commit may still hold the change.
  const fits = commit => { try { return !compare(commit).list.length; } catch { return false; } };
  if (!list.length && recorded && fits(recorded)) {
    console.log(`Nothing changed since ${recorded}.`);
    return;
  }
  for (const [path, content] of changed) {
    mkdirSync(dirname(join(SITE, path)), {recursive: true});
    writeFileSync(join(SITE, path), content);
  }
  for (const path of dropped) rmSync(join(SITE, path));
  writeFileSync(RECORD, JSON.stringify({commit}, null, 2) + '\n');
  console.log(`Took ${files.size} files from mesozoic-labs at ${commit}. Changed:\n  ${list.join('\n  ') || 'none'}`);
  // An old checkout brings old data back. But the recorded commit may also be gone for good, so this is only a warning.
  const follows = commit => { try { git('merge-base', '--is-ancestor', commit, 'HEAD'); return true; } catch { return false; } };
  if (recorded && !follows(recorded)) {
    console.warn(`That checkout doesn't include ${recorded}, the commit recorded before. If it is out of date, undo this, run git pull there and start again.`);
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
