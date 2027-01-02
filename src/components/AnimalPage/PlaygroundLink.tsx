import type {Animal} from '@site/src/data/animals';
import {playgroundFor} from '@site/src/data/links';
import styles from './playground.module.css';

export function PlaygroundLink({animal, describe = false}: {animal: Animal; describe?: boolean}) {
  const href = playgroundFor(animal.slug);
  if (!href) return null;
  const link = (
    <a className={styles.link} href={href} aria-describedby={describe ? 'scene-description' : undefined}>
      <svg
        aria-hidden="true"
        width="18"
        height="18"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <path d="M10 1.5 18 6v8l-8 4.5L2 14V6z M2 6l8 4.5L18 6 M10 10.5v8" />
      </svg>
      View in 3D<span className="sr-only"> — {animal.scientificName} in the Playground</span>
    </a>
  );
  if (!describe) return link;
  const motion = animal.habitat === 'aerial' ? 'gliding' : animal.habitat === 'marine' ? 'swimming' : 'walking';
  return (
    <>
      {link}
      <span id="scene-description" className={styles.description}>
        Animated reconstruction of {animal.name} {motion}
      </span>
    </>
  );
}
