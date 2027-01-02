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

/** New imports require schema 7. An older recorded snapshot can still be verified in place. */
function readCatalog(content, allowLegacy) {
  const catalog = JSON.parse(content);
  const version = catalog.schema_version;
  if (version !== 7 && !(allowLegacy && version === 6))
    throw new Error(`Unsupported species catalog schema ${version}. Expected schema 7.`);
  if (!Array.isArray(catalog.models) || !catalog.models.length)
    throw new Error('The species catalog contains no models.');
  for (const model of catalog.models) {
    if (!Array.isArray(model.stages)) throw new Error('Missing model stages in the species catalog.');
    if (version === 7) {
      if (!['curriculum', 'swim', 'walk', 'glide'].includes(model.workflow))
        throw new Error(`Unsupported training workflow: ${model.workflow}`);
      const curriculum = model.workflow === 'curriculum';
      const hasStages = model.stages.length > 0;
      if (curriculum !== hasStages) throw new Error(`Stages disagree with the ${model.workflow} workflow.`);
      const budgets = model.screen_budgets;
      if (
        !budgets ||
        typeof budgets !== 'object' ||
        Array.isArray(budgets) ||
        (Object.keys(budgets).length === 0) !== curriculum ||
        Object.entries(budgets).some(([id, steps]) => !id.trim() || !Number.isSafeInteger(steps) || steps < 1)
      )
        throw new Error(`Invalid screen budgets for the ${model.workflow} workflow.`);
      const plant = model.model?.plant_contract;
      if (curriculum ? !plant : plant !== null)
        throw new Error(`Invalid plant contract for the ${model.workflow} workflow.`);
    }
  }
  return catalog;
}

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
  const compare = (commit, allowLegacy = false) => {
    const read = path => git('cat-file', 'blob', `${commit}:${path}`);
    const content = read('media/species.generated.json');
    const catalog = readCatalog(content, allowLegacy);
    const files = new Map([[CATALOG, content]]);
    for (const [here, there] of [...media(catalog), ...FILES]) files.set(here, read(there));

    const legacy = catalog.schema_version === 6;
    for (const [species, replay] of [
      ['keuppia_levante', 'arm.gif'],
      ['nanaimoteuthis_haggarti', 'swim.gif'],
      ['quetzalcoatlus_northropi', null],
    ]) {
      const source = legacy ? `examples/${species}` : `environments/${species}/anatomical`;
      // Early schema 6 pins predate flight.
      if (legacy && !replay && !git('ls-tree', '--name-only', commit, '--', source).length) continue;
      const target = `src/data/studies/${species}`;
      const validation = legacy ? 'validation.json' : 'assets/validation.json';
      files.set(`${target}/validation.json`, read(`${source}/${validation}`));
      if (replay) files.set(`${target}/${replay}`, read(`${source}/${replay}`));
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
  const {files, changed, dropped, list} = compare(commit, options.check);

  if (options.check) {
    if (list.length) throw new Error(`These files differ from mesozoic-labs at ${commit}:\n  ${list.join('\n  ')}`);
    console.log(`${files.size} files match mesozoic-labs at ${commit}.`);
    return;
  }
  // The files can be right while the recorded commit is wrong, or gone from mesozoic-labs.
  const fits = commit => {
    try {
      const previous = compare(commit, true);
      // A pin that covers fewer files cannot verify the complete snapshot.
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
