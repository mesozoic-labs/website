// These models have public experiments outside the land curriculum.
// Their scripts and independent training screens have no certification gate.
import {KEUPPIA, NANAIMOTEUTHIS, QUETZALCOATLUS, STEGOSAURUS, type Animal} from './animals.ts';
import fin from './studies/nanaimoteuthis_haggarti/validation.json' with {type: 'json'};
import arm from './studies/keuppia_levante/validation.json' with {type: 'json'};
import flight from './studies/quetzalcoatlus_northropi/validation.json' with {type: 'json'};

export interface Study {
  species: string;
  profile: string;
  name: string;
  image: string;
  habitat: 'land' | 'marine' | 'aerial';
  stage: string;
  title: string;
  status: 'experimental' | 'scripted';
  task: string;
  guide: string;
  source: string;
  command: string;
  validationPassed?: boolean;
}

const examples = 'https://github.com/mesozoic-labs/mesozoic-labs/blob/main/examples/';

function model(animal: Animal, species = animal.slug) {
  if (!animal.habitat) throw new Error('Missing study habitat for ' + species);
  return {
    species,
    profile: animal.slug,
    name: animal.scientificName,
    image: animal.image,
    habitat: animal.habitat === 'terrestrial' ? ('land' as const) : animal.habitat,
    source: examples + species + '/README.md',
  };
}

const screens = [
  ['hold', 'Hold station', 'Measure how long the animal stays near its starting position and depth without tipping.'],
  ['locomote', 'Swim', 'Compare measured speed against the cruise and hover commands.'],
  [
    'follow_direction',
    'Follow direction',
    'Compare the requested and measured paths through a turn and an ascent or dive.',
  ],
  ['recover', 'Recover', 'Check how quickly the animal regains control after a disturbance.'],
];

const swimming = [KEUPPIA, NANAIMOTEUTHIS].flatMap(animal =>
  screens.map(([stage, title, task]): Study => ({
    ...model(animal),
    stage,
    title,
    status: 'experimental',
    task: task + ' Compare one PPO update with neutral controls at both time steps in reports/summary.md.',
    guide: '/docs/aquatic-models#train-the-preliminary-control-tasks',
    source: examples + 'shared/SWIMMING.md',
    command: [
      'SPECIES = "' + animal.slug + '"',
      'EMBODIMENT = "anatomical"',
      'BEHAVIOR = "' + stage + '"',
      'MODE = "train"',
      'ALGORITHM = "ppo"',
      'TOTAL_TIMESTEPS = 5120',
    ].join('\n'),
  })),
);

export const STUDIES: Study[] = [
  {
    ...model(QUETZALCOATLUS),
    stage: 'bank_recovery',
    title: 'Bank recovery',
    status: 'experimental',
    task: 'Train a local glide policy in a new run directory. Compare its sideways drift from a five-degree bank with the feedback controller.',
    guide: '/docs/models/quetzalcoatlus_northropi/anatomical#correcting-a-bank',
    command: 'python -m examples.quetzalcoatlus_northropi.train glide-pilot --seed 0 --steps 32000',
  },
  {
    ...model(QUETZALCOATLUS),
    stage: 'glide',
    title: 'Level glide',
    status: 'scripted',
    task:
      'Repeat the still-air and vacuum trials. The recorded glide lost ' +
      flight.glide.drop_m.toFixed(2) +
      ' m of height in ' +
      flight.simulation_seconds +
      ' seconds. How much height did the wings save?',
    guide: '/docs/flight-models#run-the-experiment',
    validationPassed: flight.passed,
    command: 'python -m examples.quetzalcoatlus_northropi.validate --json glide.json',
  },
  ...swimming,
  {
    ...model(KEUPPIA),
    stage: 'arm_curl',
    title: 'Arm curl',
    status: 'scripted',
    task:
      'Repeat the tabletop arm trial. Compare the tip position after release with its starting point. The recorded return error was ' +
      (arm.tip_return_error_m * 1000).toFixed(2) +
      ' mm.',
    guide: '/docs/aquatic-models#reproduce-the-trials',
    validationPassed: arm.passed,
    command: 'python -m examples.keuppia_levante.validate --json arm.json',
  },
  {
    ...model(NANAIMOTEUTHIS),
    stage: 'fin_trials',
    title: 'Fin strokes',
    status: 'scripted',
    task:
      'Compare the left and right turns with the straight swim, which covered ' +
      fin.metrics.straight.forward_m.toFixed(2) +
      ' m in ' +
      fin.cycle_count +
      ' strokes. Check both drift and change of heading.',
    guide: '/docs/aquatic-models#reproduce-the-trials',
    validationPassed: fin.passed,
    command: 'python -m examples.nanaimoteuthis_haggarti.validate --output swim.json --trajectory swim.npz',
  },
  {
    ...model(STEGOSAURUS, 'stegosaurus_stenops'),
    stage: 'walk',
    title: 'Reference walk',
    status: 'scripted',
    task: 'Reproduce the 60-second walk. Check the footfall order and measure how close the center of mass comes to the edge of support.',
    guide: '/docs/models/stegosaurus_stenops/anatomical#measuring-balance',
    command: 'python -m examples.stegosaurus_stenops.validate --walk-seconds 60',
  },
];
