import menu from '../../../src/data/navigation.json' with {type: 'json'};
import catalog from '../../../src/data/scenes.json' with {type: 'json'};

// Both the generated pages and the 3D viewer use this order. The first animal also lives at the root.
export const scenes = catalog.animals.map(({id, slug, profile}, index) => ({
  id,
  address: slug,
  profile: profile ? `${menu.website}/animals/${profile}` : '',
  simulations: profile ? `${menu.website}/animals/${profile}/simulations` : '',
  canonical: index === 0 ? catalog.playground : `${catalog.playground}${slug}/`,
  image: `${catalog.playground}${slug}/share.jpg`,
}));

export function sceneFor(id: string) {
  const scene = scenes.find(scene => scene.id === id);
  if (!scene) throw new Error(`Missing scene for ${id} in src/data/scenes.json`);
  return scene;
}
