// Copy the species catalog, its training videos, the animal trials and the model pages' figures from a checkout of
// mesozoic-labs.
//
//   node scripts/pull-labs-data.mjs                 take the current commit of ../mesozoic-labs
//   node scripts/pull-labs-data.mjs --from FOLDER   take it from another checkout
//   node scripts/pull-labs-data.mjs --check         compare with the recorded commit and change nothing
//
// labs-data.json records the commit. Files are read from that commit and not from the working folder, so
// unfinished edits in the checkout never reach the site.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {parseArgs} from 'node:util';

const SITE = resolve(import.meta.dirname, '..');
const RECORD = join(SITE, 'labs-data.json');
const CATALOG = 'src/data/species.generated.json';
/** The other copies: their path here, then their path in mesozoic-labs. */
const FILES = [
  ['docs/models/allosaurus_fragilis/img/footfalls.png', 'environments/allosaurus_fragilis/data/footfalls.png'],
  ['docs/models/triceratops_horridus/img/anatomy.png', 'docs/reviews/triceratops_horridus_2026_12/anatomy.png'],
  ['docs/models/triceratops_horridus/img/footfalls.png', 'docs/reviews/triceratops_horridus_2026_12/footfalls.png'],
  ['docs/models/tyrannosaurus_rex/img/anatomy.png', 'docs/reviews/tyrannosaurus_rex_2026_12/anatomy.png'],
  ['docs/models/tyrannosaurus_rex/img/footfalls.png', 'docs/reviews/tyrannosaurus_rex_2026_12/footfalls.png'],
  [
    'docs/models/velociraptor_mongoliensis/img/anatomy.png',
    'docs/reviews/velociraptor_mongoliensis_2026_12/anatomy.png',
  ],
  [
    'docs/models/velociraptor_mongoliensis/img/footfalls.png',
    'docs/reviews/velociraptor_mongoliensis_2026_12/footfalls.png',
  ],
];

/** The videos and posters a catalog names: their path here, then their path in mesozoic-labs. */
function media(catalog) {
  const videos = catalog.models
    .flatMap(model => model.stages)
    .filter(stage => stage.video)
    .map(stage => stage.video.path);
  return videos.flatMap(path => {
    const name = path.match(/^\/videos\/([\w-]+)\.mp4$/)?.[1];
    if (!name) throw new Error(`The catalog names a video in an unexpected place: ${path}`);
    return [
      [`static/videos/${name}.mp4`, `media/videos/${name}.mp4`],
      [`static/img/posters/${name}.jpg`, `media/posters/${name}.jpg`],
    ];
  });
}

function main() {
  const {values: options} = parseArgs({
    options: {
      from: {type: 'string', default: join(SITE, '../mesozoic-labs')},
      check: {type: 'boolean', default: false},
    },
  });
  const labs = resolve(options.from);
  if (!existsSync(join(labs, '.git'))) {
    throw new Error(`${labs} is not a checkout of mesozoic-labs. Clone it there, or name another folder with --from.`);
  }
  const git = (...args) => execFileSync('git', ['-C', labs, ...args], {maxBuffer: 2 ** 30, stdio: 'pipe'});

  const recorded = JSON.parse(readFileSync(RECORD, 'utf8')).commit;
  if (options.check && !recorded)
    throw new Error('labs-data.json records no commit yet. Run this once without --check.');
  const commit = options.check ? recorded : git('rev-parse', 'HEAD').toString().trim();

  /** What a commit holds, and what is different here. */
  const compare = commit => {
    const read = path => git('cat-file', 'blob', `${commit}:${path}`);
    const data = read('media/species.generated.json');
    const catalog = JSON.parse(data);
    const files = new Map([[CATALOG, data]]);
    for (const [here, there] of [...media(catalog), ...FILES]) files.set(here, read(there));

    // Catalog v7 moved the studies into anatomical environments. Older pins may predate flight.
    const migrated = catalog.schema_version >= 7;
    const study = (species, animation) => {
      const source = migrated ? `environments/${species}/anatomical` : `examples/${species}`;
      const target = `src/data/studies/${species}`;
      files.set(`${target}/validation.json`, read(`${source}/${migrated ? 'assets/' : ''}validation.json`));
      if (animation) files.set(`${target}/${animation}`, read(`${source}/${animation}`));
    };
    study('keuppia_levante', 'arm.gif');
    study('nanaimoteuthis_haggarti', 'swim.gif');
    if (migrated || git('ls-tree', '--name-only', commit, '--', 'examples/quetzalcoatlus_northropi').length) {
      study('quetzalcoatlus_northropi');
    }

    const changed = [...files].filter(([path, content]) => {
      const target = join(SITE, path);
      return !existsSync(target) || !readFileSync(target).equals(content);
    });
    const current = media(JSON.parse(readFileSync(join(SITE, CATALOG), 'utf8'))).map(([here]) => here);
    const dropped = current.filter(path => !files.has(path) && existsSync(join(SITE, path)));
    return {
      files,
      changed,
      dropped,
      list: [...changed.map(([path]) => path), ...dropped.map(path => `${path} (no longer in the catalog)`)],
    };
  };
  // Read everything before writing anything, so a missing file leaves the site as it was.
  const {files, changed, dropped, list} = compare(commit);

  if (options.check) {
    if (list.length) throw new Error(`These files differ from mesozoic-labs at ${commit}:\n  ${list.join('\n  ')}`);
    console.log(`${files.size} files match mesozoic-labs at ${commit}.`);
    return;
  }
  // The files can be right while the recorded commit is wrong, or gone from mesozoic-labs.
  const fits = commit => {
    try {
      const previous = compare(commit);
      // Adopt the new source even if the first glide snapshot already matches.
      return previous.files.size === files.size && !previous.list.length;
    } catch {
      return false;
    }
  };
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
  const follows = commit => {
    try {
      git('merge-base', '--is-ancestor', commit, 'HEAD');
      return true;
    } catch {
      return false;
    }
  };
  if (recorded && !follows(recorded)) {
    console.warn(
      `That checkout doesn't include ${recorded}, the commit recorded before. If it is out of date, undo this, run git pull there and start again.`,
    );
  }
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
