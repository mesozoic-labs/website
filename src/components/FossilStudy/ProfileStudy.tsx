import {useState, type ReactNode} from 'react';
import type {Animal} from '@site/src/data/animals';
import {profileSkin} from '@site/src/data/profileSkins';
import {playgroundFor} from '@site/src/data/links';
import {PlaygroundLink} from '../AnimalPage/PlaygroundLink';
import page from '../AnimalPage/styles.module.css';
import {Credit} from './Credits';
import {SpecimenViewer} from './SpecimenViewer';
import styles from './styles.module.css';

interface Props {
  animal: Animal;
  renderProfile: (view: ReactNode) => ReactNode;
  model?: ReactNode;
  children: ReactNode;
  evidence?: ReactNode;
}

export function ProfileStudy({animal, renderProfile, model, children, evidence}: Props) {
  const [failed, setFailed] = useState(false);
  const skin = !failed && profileSkin(animal);
  const scene = playgroundFor(animal.slug);
  const motion = animal.habitat === 'aerial' ? 'gliding' : animal.habitat === 'marine' ? 'swimming' : 'walking';
  const credits = <a href="/licenses/animal-media.txt">Media credits and licenses</a>;
  if (!skin && model) {
    return (
      <>
        {renderProfile(model)}
        <div className={page.modelCredits}>
          <span>Mesozoic Labs · {credits}</span>
          <PlaygroundLink animal={animal} describe />
        </div>
      </>
    );
  }
  return (
    <section className={model ? styles.split + ' ' + styles.catalog : styles.split}>
      <div>
        {renderProfile(
          <figure>
            {skin ? (
              <SpecimenViewer {...skin} onPosterError={() => setFailed(true)} />
            ) : (
              <img src={animal.image} alt={animal.name + ' in the MuJoCo reference pose'} />
            )}
            <figcaption>{skin ? <Credit specimen={skin.specimen} /> : <>Mesozoic Labs · {credits}</>}</figcaption>
          </figure>,
        )}
      </div>
      <div className={styles.story}>
        <p className={styles.eyebrow}>{skin ? 'Life reconstruction' : 'MuJoCo model'}</p>
        {children}
        {scene && (
          <div className={styles.destinations}>
            <a href={scene} aria-describedby="scene-description">
              Open Playground ↗
            </a>
            <span className="sr-only" id="scene-description">
              Animated reconstruction of {animal.name} {motion} in the Playground
            </span>
          </div>
        )}
        {evidence}
      </div>
    </section>
  );
}
