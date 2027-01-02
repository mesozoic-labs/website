// Pages and files that the guides, READMEs and notebooks of mesozoic-labs link to. Before you rename or remove one,
// change the link there, or that repository sends its readers to a missing page.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';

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
  'docs/models/quetzalcoatlus_northropi/anatomical.html',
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
