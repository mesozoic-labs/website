// Pages and files that the guides, READMEs and notebooks of mesozoic-labs link to. Before you rename or remove one,
// change the link there, or that repository sends its readers to a missing page.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import catalog from '../../src/data/species.generated.json' with {type: 'json'};

const build = new URL('../../build/', import.meta.url);
const WALKS = [
  'allosaurus_fragilis',
  'brachiosaurus_altithorax',
  'dibothrosuchus_elaphros',
  'triceratops_horridus',
  'tyrannosaurus_rex',
  'velociraptor_mongoliensis',
];
const LINKED = [
  'blog/teaching-dinosaurs-to-stand.html',
  'docs/aquatic-models.html',
  'docs/flight-models.html',
  'docs/getting-started/installation.html',
  'docs/getting-started/quick-start.html',
  'docs/training/mirror-symmetry.html',
  'docs/training/ppo.html',
  'docs/training/recipes.html',
  'docs/training/sac.html',
  'animals/keuppia_levante.html',
  'animals/nanaimoteuthis_haggarti.html',
  'animals/quetzalcoatlus_northropi.html',
  'animals/triceratops_horridus.html',
  'animals/velociraptor_mongoliensis.html',
  // A guide and the banner of its README
  'img/animals/brachiosaurus_altithorax-anatomical.webp',
  'img/animals/nanaimoteuthis_haggarti-anatomical.webp',
  'img/animals/triceratops_horridus-robot.webp',
  'img/animals/velociraptor_mongoliensis-anatomical.webp',
  ...WALKS.map(species => `videos/${species}_anatomical_reference_walk.mp4`),
];

test('the built site has every page and file that mesozoic-labs links to', () => {
  assert.deepEqual(
    LINKED.filter(path => !existsSync(new URL(path, build))),
    [],
  );
});

const docsPage = path => readFileSync(new URL(`docs/${path}.html`, build), 'utf8');
const quickStart = 'getting-started/quick-start';
const trainingLinks = [
  [
    'train-a-model-in-google-colab',
    'https://colab.research.google.com/github/mesozoic-labs/mesozoic-labs/blob/main/notebooks/sb3_training.ipynb',
  ],
  ['train-with-github-actions', 'https://github.com/mesozoic-labs/mesozoic-labs/actions/workflows/train.yml'],
];

test('every catalog model links to both training guides and their launchers', () => {
  const guide = docsPage(quickStart);
  for (const [anchor, launcher] of trainingLinks) {
    assert.ok(guide.includes(`id="${anchor}"`), anchor);
    assert.ok(guide.includes(`href="${launcher}"`), launcher);
  }
  for (const {species, embodiment} of catalog.models) {
    const path = `models/${species}/${embodiment}`;
    const model = docsPage(path);
    for (const [anchor] of trainingLinks) {
      const url = `/docs/${quickStart}#${anchor}`;
      assert.ok(model.includes(`href="${url}"`), `${path} is missing ${url}`);
    }
  }
});

test('the flight and swimming guides preserve bookmarks to the renamed sections', () => {
  for (const [path, anchors] of [
    [
      'flight-models',
      [
        'run-the-glide',
        'run-the-experiment',
        'try-the-controls',
        'try-the-experimental-controls',
        'train-aerial-behaviors',
      ],
    ],
    ['models/quetzalcoatlus_northropi/anatomical', ['train-a-glide-policy', 'train-a-glide']],
    ['aquatic-models', ['train-a-swimmer', 'train-the-preliminary-control-tasks']],
  ]) {
    const page = docsPage(path);
    for (const anchor of anchors) assert.ok(page.includes(`id="${anchor}"`), `${path}#${anchor}`);
  }
});

test('each independent trial leads to its model’s training section', () => {
  const anchors = {walk: 'train-a-walking-policy', swim: 'train-in-open-water', glide: 'train-a-glide'};
  for (const {species, embodiment, workflow} of catalog.models) {
    if (workflow === 'curriculum') continue;
    const slug = species === 'stegosaurus_stenops' ? 'stegosaurus' : species;
    const page = readFileSync(new URL(`animals/${slug}/simulations.html`, build), 'utf8');
    const path = `models/${species}/${embodiment}`;
    const anchor = anchors[workflow];
    assert.ok(page.includes(`href="/docs/${path}#${anchor}"`), slug);
    assert.ok(docsPage(path).includes(`id="${anchor}"`), path);
  }
});
