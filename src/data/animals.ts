import {ALL_MODELS, type Species} from './species.ts';

export interface Animal {
  slug: string;
  name: string;
  scientificName: string;
  summary: string;
  image: string;
  models: Species[];
  /** Habitat of the animal, independent of the setting of a recorded trial. */
  habitat: 'aerial' | 'marine' | 'terrestrial' | null;
}

const speciesNotes: Record<string, Pick<Animal, 'habitat' | 'summary'>> = {
  allosaurus_fragilis: {
    habitat: 'terrestrial',
    summary: 'A long tail balances a crested skull as three forward toes spread the load on each foot.',
  },
  velociraptor_mongoliensis: {
    habitat: 'terrestrial',
    summary: 'Stand and walk on two feet, with the sickle claw on each foot held clear of the ground.',
  },
  tyrannosaurus_rex: {
    habitat: 'terrestrial',
    summary: 'A heavy tail balances the skull as the model stands, recovers from pushes, and walks.',
  },
  brachiosaurus_altithorax: {
    habitat: 'terrestrial',
    summary: 'Four supporting legs carry the body while a long, articulated neck holds the head high.',
  },
  dibothrosuchus_elaphros: {
    habitat: 'terrestrial',
    summary: 'A small crocodylomorph stands and walks on upright limbs, its narrow snout held ahead.',
  },
  compsognathus_longipes: {
    habitat: 'terrestrial',
    summary: 'An anatomical model and a simulated robot practice balancing on two feet. Walking is a training goal.',
  },
  triceratops_horridus: {
    habitat: 'terrestrial',
    summary:
      'The full-size anatomical model and a simulated 60 cm robot with twelve servos each train to stand and walk.',
  },
};

export function animalModelImage(model: Species): string {
  // Keep the adult study's public media URLs when showing its registered model.
  if (model.species === 'triceratops_horridus' && model.embodiment === 'anatomical') {
    return '/img/animals/triceratops-anatomical.webp';
  }
  return '/img/animals/' + model.species + '-' + model.embodiment + '.webp';
}

/** Match the anatomical PPO publisher in environments/shared/hub.py. All behaviors share one repository. */
export function huggingFaceRepository(speciesId: string): string {
  return `https://huggingface.co/mesozoic-labs/${speciesId.replaceAll('_', '-')}-anatomical-ppo`;
}

export const STEGOSAURUS: Animal = {
  slug: 'stegosaurus',
  name: 'Stegosaurus',
  scientificName: 'Stegosaurus stenops',
  summary: 'Watch a slow, four-beat walk and see how the forefeet and the larger hindfeet share the load.',
  image: '/img/animals/stegosaurus_stenops-anatomical.webp',
  models: [],
  habitat: 'terrestrial',
};

export const KEUPPIA: Animal = {
  slug: 'keuppia_levante',
  name: 'Keuppia',
  scientificName: 'Keuppia levante',
  habitat: 'marine',
  summary: 'A jet propels Keuppia through open water. A tabletop trial shows how three tendons curl one arm.',
  image: '/img/animals/keuppia_levante-anatomical.webp',
  models: [],
};

export const NANAIMOTEUTHIS: Animal = {
  slug: 'nanaimoteuthis_haggarti',
  name: 'Nanaimoteuthis',
  scientificName: 'Nanaimoteuthis haggarti',
  habitat: 'marine',
  summary: 'Follow an 8 m finned octopus model as it swims mantle-first and turns in simulated seawater.',
  image: '/img/animals/nanaimoteuthis_haggarti-anatomical.webp',
  models: [],
};

export const QUETZALCOATLUS: Animal = {
  slug: 'quetzalcoatlus_northropi',
  name: 'Quetzalcoatlus',
  scientificName: 'Quetzalcoatlus northropi',
  habitat: 'aerial',
  summary:
    'A giant pterosaur glides with its wings spread 10 m across. Compare its descent with a fall under gravity alone.',
  image: '/img/animals/quetzalcoatlus_northropi-anatomical.webp',
  models: [],
};

export const TRICERATOPS: Animal = {
  slug: 'triceratops',
  name: 'Triceratops',
  scientificName: 'Triceratops horridus',
  summary: 'An adult anatomical model and two robot designs share a four-legged stance beneath the frill.',
  image: '/img/animals/triceratops-anatomical.webp',
  models: [],
  habitat: 'terrestrial',
};

const profiles: Animal[] = [KEUPPIA, NANAIMOTEUTHIS, QUETZALCOATLUS, TRICERATOPS, STEGOSAURUS];

const byProfileSlug = new Map(profiles.map(animal => [animal.slug, animal]));
for (const model of ALL_MODELS) {
  // The published Stegosaurus profile uses the genus as its URL.
  const existing = byProfileSlug.get(model.species === 'stegosaurus_stenops' ? STEGOSAURUS.slug : model.species);
  if (existing) {
    existing.models.push(model);
  } else {
    const [name, ...epithets] = model.speciesName.split(' ');
    byProfileSlug.set(model.species, {
      slug: model.species,
      name,
      scientificName: [name, ...epithets.map(epithet => epithet.toLowerCase())].join(' '),
      summary: speciesNotes[model.species]?.summary ?? model.specialty,
      image: animalModelImage(model),
      models: [model],
      habitat: speciesNotes[model.species]?.habitat ?? null,
    });
  }
}

export const ANIMALS = [...byProfileSlug.values()];

// A species can have both a curated profile and a separate training-model route.
// Curated profiles appear first and are the entry points for the collection.
const byScientificName = new Map<string, Animal>();
for (const animal of ANIMALS) {
  const name = animal.scientificName.toLowerCase();
  if (!byScientificName.has(name)) byScientificName.set(name, animal);
}
export const ANIMAL_COLLECTION = [...byScientificName.values()].sort(
  (a, b) => a.name.localeCompare(b.name, 'en') || a.scientificName.localeCompare(b.scientificName, 'en'),
);

export function fossilPath({slug}: Pick<Animal, 'slug'>): string {
  const profile = slug === 'triceratops_horridus' ? TRICERATOPS.slug : slug;
  return `/animals/${profile}/fossils`;
}

export function simulationPath({slug}: Pick<Animal, 'slug'>): string {
  const profile = slug === 'triceratops_horridus' ? TRICERATOPS.slug : slug;
  return `/animals/${profile}/simulations`;
}

// The original Stegosaurus measurements have a published #walk bookmark.
export function resultsPath(slug: string, query = '') {
  return simulationPath({slug}) + query + (slug === 'stegosaurus' ? '#walk' : '#measurements');
}
