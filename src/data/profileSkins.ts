import type {Specimen} from '../components/FossilStudy/viewer';
import type {Animal} from './animals';
import cards from './fossil-cards.json';

type Skin = Exclude<Specimen, 'hatcher' | 'spike'>;
const scale: Record<Skin, string> = {
  triceratops: '6.8 m long',
  stegosaurus: '5.7 m long',
  tyrannosaurus: '12.3 m long',
  velociraptor: '1.7 m long',
  quetzalcoatlus: '10 m wingspan',
  keuppia: '32 cm model',
  nanaimoteuthis: '8 m model',
};

// A reviewed profile card supplies the poster and its text. Never probe remote
// files or load a 3D scene to decide what to show on the first visit.
export function profileSkin(animal: Animal) {
  const route = '/animals/' + animal.slug;
  const card = cards[route as keyof typeof cards];
  if (!card || !Object.hasOwn(scale, card.image)) return;
  const specimen = card.image as Skin;
  return {specimen, alt: card.alt, label: scale[specimen]};
}
