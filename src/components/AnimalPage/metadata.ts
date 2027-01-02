import type {Animal} from '@site/src/data/animals';
import {profileSkin} from '@site/src/data/profileSkins';

// The profile describes the animal. The simulation snippet describes the
// recorded experiment, including the distinction between walking and standing.
const studies: Record<string, {profile: string; simulations: string}> = {
  allosaurus_fragilis: {
    profile:
      'Turn the Allosaurus model to see how its long tail balances the skull. Watch a simulated step and trace the leg joints back to the fossil record.',
    simulations:
      'Watch Allosaurus walk in MuJoCo. Check its speed and foot landings, then compare the motors in the recording with the current model’s servos.',
  },
  brachiosaurus_altithorax: {
    profile:
      'Explore the raised shoulders, long neck and padded hind feet of Brachiosaurus. Watch the model walk and see the fossil measurements behind it.',
    simulations:
      'Follow six strides of a scaled Brachiosaurus in MuJoCo. See how long a stride takes, which feet carry weight and how the model has changed.',
  },
  compsognathus_longipes: {
    profile:
      'Compare a Compsognathus reconstruction with a two-legged robot. See how each model balances and which parts of the tail are known from fossils.',
    simulations:
      'Watch a trained Compsognathus model balance for ten seconds in MuJoCo. Check how far it drifts and compare the anatomical and robot training results.',
  },
  dibothrosuchus_elaphros: {
    profile:
      'See how Dibothrosuchus, a land-dwelling relative of crocodiles, stood on upright limbs. Turn the model and watch a simulated walk.',
    simulations:
      'Watch Dibothrosuchus move from standing to a four-legged walk in MuJoCo. Check the speed and foot landings recorded over 17 steady strides.',
  },
  tyrannosaurus_rex: {
    profile:
      'Inspect a 3D reconstruction of Tyrannosaurus rex from skull to tail. Watch a scaled T. rex walk and see which fossils guided the model.',
    simulations:
      'Watch a T. rex model walk at 21% of adult scale in MuJoCo. Check its speed, count foot landings and see how long both feet stay on the ground.',
  },
  velociraptor_mongoliensis: {
    profile:
      'Rotate a feathered Velociraptor in 3D. Look for the raised sickle claws, watch a simulated step and explore the fossil evidence from Mongolia.',
    simulations:
      'Watch a Velociraptor walk in MuJoCo with its sickle claws raised. Compare foot contact times and follow the movement from one foot to the other.',
  },
};

export function profileTitle(animal: Animal) {
  return profileSkin(animal)
    ? animal.scientificName + ' 3D reconstruction'
    : animal.scientificName + ' anatomy and movement';
}

export function catalogDescription(animal: Animal, simulations: boolean) {
  const study = studies[animal.slug];
  return study ? (simulations ? study.simulations : study.profile) : animal.summary;
}
