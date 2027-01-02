import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import {Breadcrumbs} from '@site/src/components/SearchMetadata';
import {Credit} from '@site/src/components/FossilStudy/Credits';
import {CollectionNav} from '@site/src/components/FossilIndex/CollectionNav';
import styles from '@site/src/components/FossilIndex/styles.module.css';
import {ANIMAL_COLLECTION, fossilPath, STEGOSAURUS, TRICERATOPS} from '@site/src/data/animals';

const questions: Record<string, string> = {
  allosaurus_fragilis: 'How do leg bones set the spacing between joints?',
  brachiosaurus_altithorax: 'Was the upper arm longer than the thigh?',
  compsognathus_longipes: 'How much of the tail is missing?',
  dibothrosuchus_elaphros: 'Which relative helped us reconstruct the toes?',
  keuppia_levante: 'Can you count rows of suckers in limestone?',
  nanaimoteuthis_haggarti: 'How do you estimate body length from a jaw?',
  quetzalcoatlus_northropi: 'How much of a giant wing survives?',
  tyrannosaurus_rex: 'Which parts of the model come from Sue and Stan?',
  velociraptor_mongoliensis: 'Which toe carried the sickle claw?',
};

export default function FossilRecord() {
  return (
    <Layout
      title="Fossil records and animal reconstructions"
      description="Explore Triceratops, Stegosaurus and other Mesozoic animals through museum specimens, published measurements and the reconstructions behind our simulations."
    >
      <Breadcrumbs
        items={[
          ['Animal collection', '/animals'],
          ['Fossil record', '/animals/fossil-record'],
        ]}
      />
      <main className={styles.page}>
        <header>
          <h1>Fossil record</h1>
          <p>What do fossils tell us about a living animal? See what survived and what we had to reconstruct.</p>
          <CollectionNav active="fossils" />
        </header>

        <div className={styles.features}>
          <figure>
            <Link className={styles.feature} to={fossilPath(TRICERATOPS)}>
              <img
                src="/img/fossils/hatcher.webp"
                width={1440}
                height={720}
                alt="Hatcher, a mounted cast with a broad frill and three horns."
              />
              <i>{TRICERATOPS.scientificName}</i>
              <h2>Why did the Smithsonian enlarge Hatcher’s skull by 15%?</h2>
            </Link>
            <figcaption>
              <Credit specimen="hatcher" />
            </figcaption>
          </figure>
          <figure>
            <Link className={styles.feature} to={fossilPath(STEGOSAURUS)}>
              <img
                src="/img/fossils/stegosaurus.webp"
                width={1440}
                height={720}
                alt="Life reconstruction with plates running from the neck down the back and tail."
              />
              <i>{STEGOSAURUS.scientificName}</i>
              <h2>Did Sophie have 18 or 19 plates from neck to tail?</h2>
            </Link>
            <figcaption>
              <Credit specimen="stegosaurus" />
            </figcaption>
          </figure>
        </div>

        <section>
          <h2>More fossil records</h2>
          <ul className={styles.records}>
            {ANIMAL_COLLECTION.filter(animal => questions[animal.slug]).map(animal => (
              <li key={animal.slug}>
                <Link className={styles.record} to={fossilPath(animal)}>
                  <i>{animal.scientificName}</i>
                  <span>{questions[animal.slug]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className={styles.training}>
          <h2>From bones to balance</h2>
          <p>
            Fossil measurements help us place joints in a model. In simulation, we can train it to stand, recover from a
            push and walk.
          </p>
          <Link to="/docs/getting-started/quick-start">Run your first simulation</Link>
          <Link to="/docs/training/recipes">Explore training recipes</Link>
        </section>
      </main>
    </Layout>
  );
}
