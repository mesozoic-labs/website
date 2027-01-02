// Independent PPO training and scripted trials have no curriculum certification gate.
import {SCREEN_MODELS} from './species.ts';
import {ANIMAL_COLLECTION, KEUPPIA, NANAIMOTEUTHIS, QUETZALCOATLUS, STEGOSAURUS, type Animal} from './animals.ts';
import fin from './studies/nanaimoteuthis_haggarti/validation.json' with {type: 'json'};
import arm from './studies/keuppia_levante/validation.json' with {type: 'json'};
import flight from './studies/quetzalcoatlus_northropi/validation.json' with {type: 'json'};

export interface Study {
  species: string;
  embodiment: string;
  profile: string;
  name: string;
  image: string;
  habitat: 'land' | 'marine' | 'aerial';
  stage: string;
  title: string;
  status: 'training' | 'scripted';
  task: string;
  guide: string;
  source: string;
  command: string;
  validationPassed?: boolean;
  budget?: number;
}

const environments = 'https://github.com/mesozoic-labs/mesozoic-labs/blob/main/environments/';

function model(animal: Animal, species = animal.slug, embodiment = 'anatomical') {
  if (!animal.habitat) throw new Error('Missing study habitat for ' + species);
  return {
    species,
    embodiment,
    profile: animal.slug,
    name: animal.scientificName,
    image: animal.image,
    habitat: animal.habitat === 'terrestrial' ? ('land' as const) : animal.habitat,
    source: environments + species + '/README.md',
  };
}

// Use the short PPO runs in the project README. The catalog default for
// holding station is 11 million steps, much longer than one update.
const rollout = {walk: 168, glide: 800, swim: 5120};
const guides = {
  walk: 'train-a-walking-policy',
  glide: 'train-a-glide',
  swim: 'train-in-open-water',
};
const descriptions: Record<string, [string, string]> = {
  'swim/hold': [
    'Hold station',
    'Measure how long the animal stays near its starting position and depth without tipping.',
  ],
  'swim/locomote': ['Swim', 'Compare measured speed against the cruise and hover commands.'],
  'swim/follow_direction': [
    'Follow direction',
    'Compare the requested and measured paths through a turn and an ascent or dive.',
  ],
  'swim/recover': ['Recover', 'Check how quickly the animal regains control after a disturbance.'],
  'walk/locomote': [
    'Walk',
    'Train the controller to make small adjustments to the scripted walk. Compare the torso path with the reference over four strides.',
  ],
  'glide/glide': [
    'Glide',
    'Train a glide policy and compare its sideways drift from a five-degree bank with the feedback controller.',
  ],
  'glide/hold': ['Hold', 'Keep the wings level and settle into a steady descent at an airspeed of 24 m/s.'],
  'glide/recover': [
    'Recover',
    'Restore a steady glide after starting with one wing raised or receiving a brief roll disturbance.',
  ],
  'glide/locomote': [
    'Locomote',
    'Match airspeeds from 23.5 to 24.5 m/s while limiting energy loss per meter traveled.',
  ],
  'glide/follow_direction': [
    'Follow direction',
    'Steer the flight path up to 2° left or right. Check both the direction of travel and the sideslip angle.',
  ],
};

const screens = SCREEN_MODELS.flatMap(({species, embodiment, workflow, screenBudgets}) => {
  const animal = ANIMAL_COLLECTION.find(entry =>
    entry.models.some(model => model.species === species && model.embodiment === embodiment),
  );
  if (!animal) throw new Error('Missing animal profile for ' + species);
  return Object.entries(screenBudgets).map(([stage, budget]): Study => {
    const [title, task] = descriptions[workflow + '/' + stage] ?? [
      stage.replaceAll('_', ' '),
      'Compare the trained policy with the reference controls.',
    ];
    const aerial = workflow === 'glide' && stage !== 'glide';
    let comparison = '';
    if (workflow === 'swim')
      comparison = ' Compare the policy with neutral controls at both time steps in reports/summary.md.';
    if (aerial) comparison = ' Compare the policy with fixed 4.6° wing targets in evaluation.json.';
    return {
      ...model(animal, species, embodiment),
      stage,
      title,
      budget,
      status: 'training',
      task: task + comparison,
      guide: aerial
        ? '/docs/flight-models#train-aerial-behaviors'
        : `/docs/models/${species}/${embodiment}#${guides[workflow]}`,
      command: [
        'SPECIES = "' + species + '"',
        'EMBODIMENT = "' + embodiment + '"',
        'BEHAVIOR = "' + stage + '"',
        'MODE = "train"',
        'ALGORITHM = "ppo"',
        'RUN_KIND = "screen"',
        'TOTAL_TIMESTEPS = ' + rollout[workflow],
      ].join('\n'),
    };
  });
});

export const STUDIES: Study[] = [
  ...screens,
  {
    ...model(QUETZALCOATLUS),
    stage: 'level_glide',
    title: 'Level glide',
    status: 'scripted',
    task:
      'Repeat the still-air and vacuum trials. The recorded glide lost ' +
      flight.glide.drop_m.toFixed(2) +
      ' m of height in ' +
      flight.simulation_seconds +
      ' seconds. How much height did the wings save?',
    guide: '/docs/flight-models#run-the-glide',
    validationPassed: flight.passed,
    command: 'python -m environments.quetzalcoatlus_northropi.anatomical.validate --json glide.json',
  },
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
    command: 'python -m environments.keuppia_levante.anatomical.validate --json arm.json',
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
    command:
      'python -m environments.nanaimoteuthis_haggarti.anatomical.validate --output swim.json --trajectory swim.npz',
  },
  {
    ...model(STEGOSAURUS, 'stegosaurus_stenops'),
    stage: 'walk',
    title: 'Reference walk',
    status: 'scripted',
    task: 'Reproduce the 60-second walk. Check the footfall order and measure how close the center of mass comes to the edge of support.',
    guide: '/docs/models/stegosaurus_stenops/anatomical#run-the-simulation',
    command: 'python -m environments.stegosaurus_stenops.anatomical.validate --walk-seconds 60',
  },
];
