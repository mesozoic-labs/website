// Independent PPO training and scripted trials have no curriculum certification gate.
import {SCREEN_MODELS, type Species} from './species.ts';
import {ANIMAL_COLLECTION, QUETZALCOATLUS, STEGOSAURUS, type Animal} from './animals.ts';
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
};
const descriptions: Record<string, [string, string]> = {
  'walk/locomote': [
    'Walk',
    'Train the controller to make small adjustments to the scripted walk. Compare the torso path with the reference over four strides.',
  ],
  'glide/hold': [
    'Hold',
    'Settle into a steady descent at 24 m/s. Compare a level start with one-degree banks to either side.',
  ],
  'glide/recover': [
    'Recover',
    'Recover from a bank or a brief roll disturbance. Compare the time to level the wings with fixed wing targets.',
  ],
  'glide/locomote': [
    'Locomote',
    'Track airspeeds of 23.5, 24 and 24.5 m/s. Measure how much energy the glider loses per metre.',
  ],
  'glide/follow_direction': [
    'Follow Direction',
    'Steer two degrees left or right at each target speed. Check the flight path and sideslip.',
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

export function screenCommand(model: Species, stage: string) {
  const {species, embodiment, workflow} = model;
  if (workflow === 'curriculum' || !Object.hasOwn(model.screenBudgets, stage))
    throw new Error('No independent screen for ' + species + '/' + stage);
  return [
    'SPECIES = "' + species + '"',
    'EMBODIMENT = "' + embodiment + '"',
    'BEHAVIOR = "' + stage + '"',
    'MODE = "train"',
    'ALGORITHM = "ppo"',
    'RUN_KIND = "screen"',
    'TOTAL_TIMESTEPS = ' + rollout[workflow],
  ].join('\n');
}

// Each swimmer already has a row for every behavior. Offer a screen inside
// that task instead of listing the same behavior twice on the board.
const screens = SCREEN_MODELS.flatMap(entry => {
  const {species, embodiment, workflow, screenBudgets} = entry;
  if (workflow === 'swim') return [];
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
    return {
      ...model(animal, species, embodiment),
      stage,
      title,
      budget,
      status: 'training',
      task: aerial ? task + ' Compare the policy with fixed 4.6° wing targets in evaluation.json.' : task,
      guide: aerial
        ? '/docs/flight-models#train-aerial-behaviors'
        : `/docs/models/${species}/${embodiment}#${guides[workflow]}`,
      command: screenCommand(entry, stage),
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
    ...model(STEGOSAURUS, 'stegosaurus_stenops'),
    stage: 'walk',
    title: 'Reference walk',
    status: 'scripted',
    task: 'Reproduce the 60-second walk. Check the footfall order and measure how close the center of mass comes to the edge of support.',
    guide: '/docs/models/stegosaurus_stenops/anatomical#run-the-simulation',
    command: 'python -m environments.stegosaurus_stenops.anatomical.validate --walk-seconds 60',
  },
];
