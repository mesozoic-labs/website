// These measurements follow the featured recordings, independently of the latest training results.
const reviews =
  'https://github.com/mesozoic-labs/mesozoic-labs/blob/5ebb07424402835bfde1b440c2d0681e080c21d7/docs/reviews/';

export const trialReadings: Record<string, {values: [string, string][]; note: string; source: string}> = {
  allosaurus_fragilis: {
    values: [
      ['Model mass', '1,482 kg'],
      ['Walking speed', '0.349 m/s'],
      ['Distance', '9.41 m'],
      ['Foot landings', '54'],
    ],
    note: 'These figures cover the last 27 seconds of a separate 30-second trial with the same torque motors as the video. The feet alternated at every landing.',
    source: reviews + 'ALLOSAURUS_ANATOMICAL_REFERENCE.md#balance-and-motion-in-mujoco',
  },
  brachiosaurus_altithorax: {
    values: [
      ['Model mass', '175.3 kg'],
      ['Walking speed', '0.340 m/s'],
      ['Median stride time', '1.405 s'],
      ['Strides measured', '6'],
    ],
    note: 'The model’s upper arm and thigh are about a quarter the length of the fossil bones. At least two feet carried weight throughout the six strides.',
    // The original r6 trial predates the skin update and the r7 review.
    source:
      'https://github.com/mesozoic-labs/mesozoic-labs/blob/7c83c19c09ff83ded7c6faf030a723de009ddeb9/environments/brachiosaurus_altithorax/README.md#balance-walking-and-browsing',
  },
  compsognathus_longipes: {
    values: [
      ['Model mass', '1.0 kg'],
      ['Trial duration', '10 s'],
      ['Peak drift', '0.31 cm'],
      ['Final drift', '0.16 cm'],
    ],
    note: 'The model has an assumed mass of 1 kg. Drift measures how far it moved from its starting position during this single trial.',
    source:
      'https://huggingface.co/mesozoic-labs/compsognathus-longipes-anatomical-ppo/blob/f0e728e4ac036633fcd1a5c5876e5d23195bec39/hold/README.md',
  },
  dibothrosuchus_elaphros: {
    values: [
      ['Model mass', '8.63 kg'],
      ['Walking speed', '0.1571 m/s'],
      ['Distance', '2.524 m'],
      ['Foot landings', '68'],
    ],
    note: 'Distance covers the full 19.5-second trial, including the initial stand. Speed and landings cover the 17 steady strides that began 5.9 seconds into the replay.',
    source: reviews + 'DIBOTHROSUCHUS_ANATOMICAL_REFERENCE.md#december-mechanical-trials',
  },
  tyrannosaurus_rex: {
    values: [
      ['Model mass', '85.6 kg'],
      ['Walking speed', '0.585 m/s'],
      ['Both feet down', '28.9%'],
      ['Foot landings', '29'],
    ],
    note: 'This model represents an adult at 21% scale. The measurements cover the final 12 seconds of the replay. Each step includes a brief overlap when both feet carry weight.',
    source: '/docs/models/tyrannosaurus_rex/anatomical#trial-measurements',
  },
  velociraptor_mongoliensis: {
    values: [
      ['Model mass', '15 kg'],
      ['Walking speed', '0.231 m/s'],
      ['Both feet down', '22.7%'],
      ['Foot landings', '38'],
    ],
    note: 'These measurements cover the final 12 seconds of the replay. The sickle claws stayed off the floor even when both feet supported the body.',
    source: '/docs/models/velociraptor_mongoliensis/anatomical#trial-measurements',
  },
};
