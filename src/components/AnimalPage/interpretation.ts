import type {RecordedPlant} from '@site/src/data/species';

/** Museum labels for the models' distinguishing anatomy and movement experiments. */
export interface StudyLabel {
  title: string;
  description: string;
  referenceRecording?: {
    path: string;
    poster?: string;
    caption: string;
    controllerPath: string;
    plant?: RecordedPlant;
  };
}

export interface Interpretation {
  classification: string;
  title: string;
  anatomy: string;
  alt: string;
  detailLabel: string;
  detail: string;
  /**
   * The robot page's own text. Its `studies`, keyed by stage id like the species' own, replace the species'
   * label of any stage whose anatomical text does not fit the robot. A species label shown on a robot page never
   * brings its `referenceRecording`, which records the anatomical model.
   */
  robot?: {
    title: string;
    anatomy: string;
    alt: string;
    detailLabel: string;
    detail: string;
    studies?: Record<string, StudyLabel>;
  };
  studies: Record<string, StudyLabel>;
}

/**
 * The label of one stage on a model's page: on a robot page the robot's own label first, then the species' label
 * without its reference recording (a recording of the anatomical model).
 */
export function studyLabel(
  interpretation: Interpretation | undefined,
  embodiment: string,
  stageId: string,
): StudyLabel | undefined {
  const label = interpretation?.studies[stageId];
  if (embodiment !== 'robot') return label;
  const robotLabel = interpretation?.robot?.studies?.[stageId];
  if (robotLabel) return robotLabel;
  return label && {title: label.title, description: label.description};
}

export const adultWalk = {
  path: '/videos/triceratops_horridus_anatomical_reference_walk.mp4',
  plant: {physics_revision: 2}, // Website film commits 9c7fcbb and aa17928
  poster: '/img/posters/triceratops_horridus_anatomical_reference_walk.webp',
  caption: 'Adult anatomical model · Scripted reference walk · Real-time playback',
  controllerPath: 'examples/triceratops_horridus/reference_walk.py',
};

// An immutable episode chosen for teaching. The live catalog independently
// checks the latest release when a visitor opens the training results.
export const standingTrial =
  'https://media.mesozoiclabs.com/replays/triceratops_horridus/anatomical/ppo/hold/e3b8b6c755ba632affda9f5785b99b8d5934b9d7e4d7583047eac1f0f20f6484/';

export const INTERPRETATIONS: Record<string, Interpretation> = {
  allosaurus_fragilis: {
    classification: 'Late Jurassic · Theropod',
    title: 'Walking on three toes',
    anatomy:
      'The center toe reaches farthest. Two shorter toes spread to either side, and a small inner toe sits above the ground. Behind the hips, a long, tapering tail balances the trunk and crested skull.',
    alt: 'Allosaurus with a crest ahead of each eye, bent hind limbs and a tapered tail held above the floor',
    detailLabel: 'Weight-bearing toes',
    detail: 'Three on each foot',
    studies: {
      hold: {
        title: 'Share the load',
        description:
          'A foot can touch the ground while carrying almost no weight. The standing test measures the load on both feet at six headings.',
      },
      locomote: {
        title: 'Follow a footfall',
        description:
          'Watch one foot swing while the other supports the body. The force readings come from contact with the simulated floor.',
        referenceRecording: {
          path: '/videos/allosaurus_fragilis_anatomical_reference_walk.mp4',
          plant: {physics_revision: 2}, // docs/models/allosaurus_fragilis/anatomical.mdx, walk-description
          caption: 'Reference controller · Level ground · Real-time playback',
          controllerPath: 'environments/allosaurus_fragilis/scripts/reference_walk.py',
        },
      },
    },
  },
  brachiosaurus_altithorax: {
    classification: 'Late Jurassic · Sauropod',
    title: 'A long neck over four legs',
    anatomy:
      'The raised shoulders sit above compact forefeet. The hindfeet have padded heels and three claws. A four-beat walk transfers weight between them while the long neck holds the head above the chest.',
    alt: 'Brachiosaurus with a deep chest, raised shoulders, tapered tail and elevated neck',
    detailLabel: 'Head and neck control',
    detail: '6 actuators',
    studies: {
      hold: {title: 'Hold steady', description: 'Can the body keep its balance on four feet with the neck held high?'},
      locomote: {
        title: 'Coordinate a stride',
        description:
          'Watch the hindfoot land, followed by the forefoot on the same side. The bars show when each foot carries weight.',
        referenceRecording: {
          path: '/videos/brachiosaurus_altithorax_anatomical_reference_walk.mp4',
          plant: {physics_revision: 6}, // docs/models/brachiosaurus_altithorax/anatomical.mdx, walk-description
          caption: 'Scripted reference walk · Measured speed 0.34 m/s',
          controllerPath: 'environments/brachiosaurus_altithorax/scripts/reference_walk.py',
        },
      },
    },
  },
  velociraptor_mongoliensis: {
    classification: 'Late Cretaceous · Theropod',
    title: 'A claw held clear of the ground',
    anatomy:
      'Each foot supports the body on a rounded pad and two toes. The sickle claw rides above them. The model can move that claw separately.',
    alt: 'Feathered Velociraptor with a long, low snout, barred wings folded at its sides and a raised sickle claw on each foot',
    detailLabel: 'Tail control',
    detail: '4 actuators',
    studies: {
      hold: {
        title: 'Balance on two feet',
        description:
          'The hold test checks how each foot bears weight when the same animal faces six different directions.',
      },
      locomote: {
        title: 'Place each foot',
        description:
          'Watch the two long toes land as the sickle claw stays raised. The two views show the same walk. The force readings under them track the transfer of weight through 38 alternating touchdowns in the final 12 seconds.',
        referenceRecording: {
          path: '/videos/velociraptor_mongoliensis_anatomical_reference_walk.mp4',
          plant: {physics_revision: 7}, // Website film and matching catalog in 0a014ee
          caption: 'Scripted reference walk · Level ground · Mean speed 0.231 m/s in the final 12 seconds',
          controllerPath: 'environments/velociraptor_mongoliensis/scripts/reference_walk.py',
        },
      },
    },
  },
  tyrannosaurus_rex: {
    classification: 'Late Cretaceous · Theropod',
    title: 'Balancing a heavy head',
    anatomy:
      'A five-segment tail extends behind the hips, counterbalancing a deep, level trunk and a large skull. The two hind limbs carry the model while the small forelimbs hang still.',
    alt: 'Tyrannosaurus model with a large skull, small arms, two weight-bearing legs and a segmented tail',
    detailLabel: 'Tail structure',
    detail: '5 segments',
    studies: {
      hold: {
        title: 'Stand over the feet',
        description: 'The model balances its level trunk and heavy skull above two planted hind feet.',
      },
      recover: {
        title: 'Recover from a push',
        description: 'Scheduled pushes disturb a standing model. The controller tries to recover its upright stance.',
      },
      locomote: {
        title: 'Follow the weight from foot to foot',
        description:
          'The two views show the same walk. The force readings under the feet track the transfer of weight through 29 alternating touchdowns in the final 12 seconds.',
        referenceRecording: {
          path: '/videos/tyrannosaurus_rex_anatomical_reference_walk.mp4',
          plant: {physics_revision: 13}, // Website film commit 5cd9fa6
          caption: 'Scripted reference walk · Level ground · Mean speed 0.585 m/s in the final 12 seconds',
          controllerPath: 'environments/tyrannosaurus_rex/scripts/reference_walk.py',
        },
      },
    },
  },
  dibothrosuchus_elaphros: {
    classification: 'Early Jurassic · Crocodylomorph',
    title: 'How a terrestrial crocodylomorph stood',
    anatomy:
      'The forelimb bones of the Yunnan skeleton set the scale. In the model the hip sits higher than the shoulder, and all four feet support the body with the belly and tail clear of the ground.',
    alt: 'Slender, four-legged Dibothrosuchus model with a broad skull behind a tapering muzzle and a long tail',
    detailLabel: 'Forearm length',
    detail: '97.5 mm radius',
    studies: {
      hold: {
        title: 'Stand tall',
        description: 'The foot pads hold the body above the ground as the animal maintains its erect stance.',
      },
      locomote: {
        title: 'Trace a four-beat walk',
        description:
          'Once walking steadily, the model touches down in a repeating sequence of left hindfoot, left forefoot, right hindfoot and right forefoot. The replay shows when each foot presses on the floor. This sequence comes from the scripted controller.',
        referenceRecording: {
          path: '/videos/dibothrosuchus_elaphros_anatomical_reference_walk.mp4',
          plant: {physics_revision: 4}, // Film eaa7bda and DIBOTHROSUCHUS_ANATOMICAL_REFERENCE.md, r4 walk
          caption: 'Scripted stand to walk · Level ground · Measured foot contacts',
          controllerPath: 'environments/dibothrosuchus_elaphros/scripts/reference_walk.py',
        },
      },
    },
  },
  compsognathus_longipes: {
    classification: 'Late Jurassic · Theropod',
    title: 'Two ways to balance a small biped',
    anatomy:
      'The anatomical model carries a long, articulated tail. A second model fixes the head and tail to a robot chassis. The lab tests how each body balances on two feet. Walking remains a training goal.',
    alt: 'Small bipedal Compsognathus model with a narrow body, long hind legs and an extended tail',
    detailLabel: 'Anatomical tail',
    detail: 'Articulated',
    robot: {
      title: 'Balancing with a fixed head and tail',
      anatomy:
        'Twelve leg servos move the robot. The head and tail are fixed to its chassis, which carries the head camera and the inertial sensor.',
      alt: 'Compsognathus robot model with a fixed head and tail and a pair of articulated legs',
      detailLabel: 'Head and tail',
      detail: 'Fixed to the chassis',
      studies: {
        hold: {
          title: 'Stand on two flat soles',
          description:
            'Each foot rests on a flat sole. The toes are surface detail and carry no weight. The standing test measures the floor load on both soles at six headings.',
        },
        locomote: {
          title: 'Walk upright',
          description:
            'Each trial gives the robot one command for its two feet: walk forward at the commanded speed, holding a heading close to the one it starts on, or, in about one trial in seven, stand still. A trial ends as soon as any other part of the robot touches the floor.',
        },
      },
    },
    studies: {
      hold: {
        title: 'Settle onto both feet',
        description:
          'The hold test checks that the foot pads and toes share the load without hopping or tipping onto an edge.',
      },
      recover: {
        title: 'Regain balance',
        description:
          'In this pilot task, calibrated pushes from a random horizontal direction, about every two seconds, test how the standing model responds.',
      },
      locomote: {
        title: 'Walk upright',
        description: 'The model advances on its hind feet while keeping the rest of its body clear of the floor.',
      },
    },
  },
  triceratops_horridus: {
    classification: 'Late Cretaceous · Ceratopsian',
    title: 'Hips higher than the shoulders',
    anatomy:
      'The hip joints are 2.06 m above the ground and the shoulder joints 1.27 m. The back slopes down to a beaked head that the animal holds low. The forefeet angle outward, and the broader hindfeet have four supporting digits.',
    alt: 'Adult anatomical Triceratops standing on four legs, with high hips and a low head that carries a frill and two long brow horns',
    detailLabel: 'Simulated mass',
    detail: '5,936 kg',
    robot: {
      title: 'Standing on four capsule soles',
      anatomy:
        'Twelve servos drive the legs, three on each: a roll and a pitch at the shoulder or hip, and a knee. Each foot rests on a rounded capsule sole above a passive spring ankle, and springs hold the head and tail.',
      alt: '60 cm Triceratops robot model with a frilled head, an open chassis and four legs on rounded soles',
      detailLabel: 'Leg drives',
      detail: '12 servos',
      studies: {
        hold: {
          title: 'Stand on four soles',
          description:
            'The hold check turns the whole scene to six headings and asks, at each, that all four feet stay down and share the load without hopping, sliding or holding a drive at its limit.',
        },
        locomote: {
          title: 'Follow one command',
          description:
            'Each trial gives the robot one command: walk forward at up to 0.275 m/s, holding a heading close to the one it starts on, or, in about one trial in seven, stand still. A trial ends as soon as anything but a sole touches the floor.',
        },
      },
    },
    studies: {
      locomote: {
        title: 'Walking on four feet',
        description:
          'The adult starts from a stand and walks across level ground. The readouts show how much weight each foot carries.',
        referenceRecording: adultWalk,
      },
    },
  },
};
