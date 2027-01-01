// What lies, stands and floats around the animal. The place decides which parts there are.
import {Group, type PerspectiveCamera, type Scene, type Vector3, type Vector4, type WebGLRenderer} from 'three';
import {makeGround} from './ground';
import {isSea, type PlaceEntry} from './places';
import {makePlants} from './plants';
import type {Prints} from './prints';
import {makeSea} from './sea';

export interface Around {
  group: Group;
  /** Puts everything where it is after the animal has come so many metres. The balls are as heavy as its parts: what lies under them gets darker. */
  at(metres: number, balls: Vector4[]): void;
  /** Comes before every picture: from where it is seen, what the camera looks at, and how many seconds the scene has been moving. */
  seen(camera: PerspectiveCamera, spot: Vector3, seconds: number): void;
  /** Draws what puddles mirror. Weak devices leave it out. */
  reflect?(scene: Scene, camera: PerspectiveCamera, share: number): void;
  dispose(): void;
}

export async function makeAround(renderer: WebGLRenderer, entry: PlaceEntry, prints: Prints): Promise<Around> {
  if (isSea(entry.place)) return makeSea(renderer, entry, prints);
  const [ground, plants] = await Promise.all([
    makeGround(renderer, entry, prints),
    entry.file('plants.bin') ? makePlants(renderer, entry) : null,
  ]);
  let come = 0;
  return {
    group: new Group().add(ground.group, ...(plants ? [plants.group] : [])),
    at(metres, balls) {
      come = metres;
      ground.at(metres, balls);
    },
    seen(camera, spot, seconds) {
      plants?.at(come, camera, spot, seconds);
    },
    reflect: ground.reflect,
    dispose() {
      ground.dispose();
      plants?.dispose();
    },
  };
}
