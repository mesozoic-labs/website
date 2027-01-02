import {createContext, useContext, useEffect, useRef, useState, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import {
  type Animal,
  ANIMAL_COLLECTION,
  fossilPath,
  simulationPath,
  STEGOSAURUS,
  TRICERATOPS,
} from '@site/src/data/animals';
import {playgroundFor} from '@site/src/data/links';
import BrachiosaurusEvidence from '../AnimalPage/BrachiosaurusEvidence';
import {ProfileWalk} from '../SimulationPreview';
import page from '../AnimalPage/styles.module.css';
import {useModelQuery, SpeciesHeading} from '../AnimalPage/SpeciesNav';
import {Credit, PhotoCredit} from './Credits';
import {SpecimenViewer} from './SpecimenViewer';
import styles from './styles.module.css';

type Pilot = 'triceratops' | 'stegosaurus';

const RecordAnimal = createContext<Animal | null>(null);

function recordFor(slug: string) {
  const animal = ANIMAL_COLLECTION.find(entry => entry.slug === slug);
  if (!animal) throw new Error('Missing animal for fossil record ' + slug);
  return animal;
}

export function FossilRecord({slug, children}: {slug: string; children: ReactNode}) {
  const animal = recordFor(slug);
  const query = useModelQuery(animal);
  return (
    <div className={page.page + ' ' + styles.featured}>
      <SpeciesHeading animal={animal} active="fossils" />
      <div className={styles.article}>
        <RecordAnimal.Provider value={animal}>{children}</RecordAnimal.Provider>
      </div>
      <footer className={styles.next}>
        <Link to={simulationPath(animal) + query}>Explore {animal.name} in simulation →</Link>
        <Link to="/animals/fossil-record">All fossil records</Link>
      </footer>
    </div>
  );
}

function useRecord() {
  const animal = useContext(RecordAnimal);
  if (!animal) throw new Error('FossilIntro must be inside a FossilRecord');
  return animal;
}

export function FossilIntro({question, children}: {question: string; children: ReactNode}) {
  const animal = useRecord();
  const query = useModelQuery(animal);
  const robot = query === '?version=robot';
  const diagram = animal.slug === 'brachiosaurus_altithorax';
  const links = useBrokenLinks();
  if (diagram) links.collectAnchor('fossil-evidence');
  const arm = animal.slug === 'keuppia_levante';
  const marine = animal.habitat === 'marine';
  const aerial = animal.habitat === 'aerial';
  const balance = animal.slug === 'compsognathus_longipes';
  const trial = marine || aerial || balance;
  const destination = robot ? '#movements' : marine ? '#replay' : aerial ? '#glide' : '#simulation';
  const action = robot
    ? 'Explore robot tests'
    : arm
      ? 'Watch the arm curl'
      : marine
        ? 'Watch the fin strokes'
        : aerial
          ? 'Watch the simulated glide'
          : balance
            ? 'Watch the balance trial'
            : 'Watch the simulated walk';
  return (
    <section className={styles.split + ' ' + styles.intro} id={diagram ? 'fossil-evidence' : undefined}>
      <figure>
        {diagram ? (
          <BrachiosaurusEvidence image={animal.image} />
        ) : (
          <img src={animal.image} alt={animal.name + (arm ? ' robot model' : ' anatomical model') + ' in MuJoCo'} />
        )}
        <figcaption>
          Mesozoic Labs · {arm ? 'Robot simulation' : 'Simulation model'} ·{' '}
          <a href="/licenses/animal-media.txt">Credits and licenses</a>
        </figcaption>
      </figure>
      <div className={styles.story}>
        <h2>{question}</h2>
        <Link
          className={styles.action}
          data-fossil-walk={trial ? undefined : animal.slug}
          data-fossil-trial={trial ? animal.slug : undefined}
          to={simulationPath(animal) + query + destination}
        >
          {action} →
        </Link>
        {children}
      </div>
    </section>
  );
}

export function FossilStudy({animal}: {animal: Pilot}) {
  const trike = animal === 'triceratops';
  const specimen = trike ? 'hatcher' : 'spike';
  return (
    <section className={styles.split}>
      <figure>
        <SpecimenViewer
          specimen={specimen}
          label={trike ? 'Composite cast' : 'Fossil tail spike'}
          alt={
            trike
              ? 'Hatcher, a Triceratops skeleton with a broad frill and long brow horns'
              : 'A tapering Stegosaurus tail spike with a broad, curved base'
          }
        />
        <figcaption>
          <Credit specimen={specimen} />
        </figcaption>
      </figure>
      <div className={styles.story}>
        <p className={styles.eyebrow}>{trike ? 'Museum mount · Hatcher' : 'Tail armor · Wyoming'}</p>
        <h2>{trike ? 'How do you balance nearly six tonnes?' : 'How do you walk with a spiked tail?'}</h2>
        <Link className={styles.action} data-fossil-walk={animal} to={'/animals/' + animal + '/simulations#simulation'}>
          Watch the simulated walk →
        </Link>
        {trike ? (
          <>
            <p>
              We used the distance between Hatcher’s joints to model the legs of a 5,936 kg Triceratops. In our scripted
              walk, three feet support the body as the fourth lifts.
            </p>
            <p>
              Hatcher combines bones from several animals. When the Smithsonian{' '}
              <a href="https://3d-api.si.edu/content/document/d8c623be-4ebc-11ea-b77f-2e728ce88125/articles/new-article-uTRGn3tMSDKh-0.html">
                rebuilt Hatcher
              </a>
              , it enlarged the skull by 15% to fit the body. Our model uses the original skull length.
            </p>
          </>
        ) : (
          <>
            <p>
              We modeled the long tail and short front legs of Sophie, the Stegosaurus in London. In our scripted walk,
              the hips shift before a hind foot lifts. Watch the tail move as the model takes a 46 cm stride.
            </p>
            <p>
              This spike comes from a different Stegosaurus. Sophie had four spikes and 18 known plates. Our model
              follows the <a href="https://doi.org/10.1371/journal.pone.0138352">study that inferred a 19th plate</a>{' '}
              near the tail. <a href="https://doi.org/10.5281/zenodo.4460690">Another study</a> filled that gap with one
              of the 18.
            </p>
          </>
        )}
      </div>
    </section>
  );
}

export function LifeStudy({animal}: {animal: Pilot}) {
  const trike = animal === 'triceratops';
  const profile = trike ? TRICERATOPS : STEGOSAURUS;
  return (
    <section className={styles.split}>
      <figure>
        <ProfileWalk animal={animal}>
          <SpecimenViewer
            specimen={animal}
            label={trike ? '6.8 m long' : '5.7 m long'}
            alt={
              trike
                ? 'A Triceratops with a low head, a broad frill and pebbled skin'
                : 'A Stegosaurus with tall plates along its back and paired spikes at its tail tip'
            }
          />
        </ProfileWalk>
        <figcaption>
          <Credit specimen={animal} />
        </figcaption>
      </figure>
      <div className={styles.story}>
        <p className={styles.eyebrow}>Life reconstruction</p>
        <h2>{trike ? 'How did Triceratops move?' : 'How did Stegosaurus walk?'}</h2>
        {trike ? (
          <>
            <p>
              Watch one foot lift during the scripted walk. The other three keep carrying weight. The bars under the
              animal show when each foot touches down.
            </p>
            <p>
              That three-foot support is why we chose a four-legged design for our first build, a{' '}
              <Link to="/robot">60 cm Triceratops robot</Link> now in simulation.
            </p>
          </>
        ) : (
          <>
            <p>
              Watch how the short front legs keep pace with the longer hind legs. The feet touch down one at a time,
              with the tail stretched out behind.
            </p>
            <p>
              The skeleton of a young adult named Sophie guided the proportions. Play the scripted walk to see how the
              hips shift before a hind foot lifts.
            </p>
          </>
        )}
        <div className={styles.destinations}>
          <a href={playgroundFor(animal)} aria-describedby="scene-description">
            Open Playground ↗
          </a>
        </div>
        <span className="sr-only" id="scene-description">
          Animated reconstruction of {profile.name} walking in the Playground
        </span>
        <Link className={styles.evidence} to={fossilPath(profile) + (trike ? '#scales' : '')}>
          {trike ? 'Examine the fossil skin' : 'Why did we give it 19 plates?'}
        </Link>
      </div>
    </section>
  );
}

const photoAlt = 'Small polygonal scales surround much larger raised scales on a slab of fossil Triceratops skin.';

export function SkinEvidence() {
  useBrokenLinks().collectAnchor('scales');
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(false);
  const detail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = detail.current;
    if (!el || !zoom) return;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollTop = (el.scrollHeight - el.clientHeight) / 2;
  }, [zoom]);
  const browser = useIsBrowser();
  const image = <img src="/img/fossils/skin.webp" width={1920} height={1440} loading="lazy" alt={photoAlt} />;
  return (
    <section className={styles.skin} id="scales">
      <div className={styles.story}>
        <p className={styles.eyebrow}>Fossil skin · Houston</p>
        <h2>Can you spot two sizes of scales?</h2>
        <p>Look near the middle of the photograph. Small, many-sided scales surround much larger ones.</p>
        <p>
          <a href="https://doi.org/10.1038/s42003-022-03749-3">Bell and colleagues (2022, figure 9k)</a> described that
          pattern on the flank of a Triceratops nicknamed Lane. We used their measurements to model the hide. Its color
          is unknown.
        </p>
        <p>The photographer didn’t give a specimen number, so we can’t identify this piece as Lane’s.</p>
      </div>
      <figure>
        {browser ? (
          <button
            type="button"
            className={styles.photo}
            aria-label="Enlarge photo of Triceratops skin"
            onClick={() => dialog.current?.showModal()}
          >
            {image}
            <span>Enlarge photo ↗</span>
          </button>
        ) : (
          image
        )}
        <figcaption>
          <PhotoCredit />
        </figcaption>
      </figure>
      <dialog
        className={styles.dialog}
        ref={dialog}
        aria-label="Triceratops skin photograph"
        onClose={() => setZoom(false)}
      >
        <div className={styles.bar}>
          <button type="button" onClick={() => setZoom(!zoom)}>
            {zoom ? 'Zoom out' : 'Zoom in'}
          </button>
          <button type="button" onClick={() => dialog.current?.close()}>
            Close ×
          </button>
        </div>
        <div
          ref={detail}
          className={styles.enlarged}
          data-zoom={zoom}
          tabIndex={0}
          role="region"
          aria-label="Skin detail"
        >
          {image}
        </div>
        <div className={styles.source}>
          <PhotoCredit />
        </div>
      </dialog>
    </section>
  );
}
