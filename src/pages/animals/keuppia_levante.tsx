import Link from '@docusaurus/Link';
import Heading from '@theme/Heading';
import Layout from '@theme/Layout';
import {AnimalHeader} from '@site/src/components/AnimalPage/AnimalHeader';
import {AnatomyDetail} from '@site/src/components/AnimalPage/AnatomyDetail';
import {BehaviorStatus} from '@site/src/components/AnimalPage/BehaviorStatus';
import {CurrentPlant} from '@site/src/components/AnimalPage/ReplayChoice';
import {ScriptedReplay} from '@site/src/components/AnimalPage/ScriptedReplay';
import styles from '@site/src/components/AnimalPage/styles.module.css';
import {KEUPPIA} from '@site/src/data/animals';
import replay from '@site/src/data/studies/keuppia_levante/arm.gif';
import measurements from '@site/src/data/studies/keuppia_levante/validation.json';

const study = 'https://github.com/mesozoic-labs/mesozoic-labs/blob/main/examples/keuppia_levante/';

export default function KeuppiaPage() {
  return (
    <Layout title={KEUPPIA.scientificName} description={KEUPPIA.summary}>
      <main className={styles.page}>
        <AnimalHeader
          animal={KEUPPIA}
          speciesId={KEUPPIA.slug}
          classification="Late Cretaceous · Marine octopus"
          collection="Marine animals"
          collectionTo="/animals?habitat=marine"
          modelLabel="Robot simulation · Dry tabletop"
          title="Three tendons inside one robot arm"
          description="We based the lengths of the body and arms on a fossil. With its arms stretched out, the model spans 31.6 cm. Three lines run through guides inside the forward arm. Pulling one bends the arm toward that side. The other seven arms flex passively."
          image={KEUPPIA.image}
          alt="An octopus with a long, rounded body and a yellow eye. Eight tapered arms spread out around its head, one of them pointing straight ahead."
          caption="MuJoCo · Neutral arm pose"
          source={study + 'model.xml'}
          behaviors={
            <section aria-labelledby="replay">
              <div className={styles.sectionHead}>
                <Heading as="h2" id="replay">
                  Curling and releasing the arm
                </Heading>
                <a href={study + 'validation.json'}>Recorded measurements</a>
              </div>
              <CurrentPlant />
              <BehaviorStatus status="scripted" />
              <p>
                The animal lived in the sea. This six-second engineering trial fixes the model’s body to a dry deck. One
                line pulls with 0.38 N of tension. The other two pull the tip back before all three lines relax. The
                lines end 3.5 cm before the tip of the arm, so the tip bends freely.
              </p>
              <dl className={styles.specs}>
                <div>
                  <dt>Tip travel from rest</dt>
                  <dd>{(measurements.tip_displacement_m * 1000).toFixed(1)} mm</dd>
                </div>
                <div>
                  <dt>Shortening of the first line</dt>
                  <dd>{(measurements.line_A_shortening_m * 1000).toFixed(2)} mm</dd>
                </div>
                <div>
                  <dt>Tip offset after release</dt>
                  <dd>{(measurements.tip_return_error_m * 1000).toFixed(2)} mm</dd>
                </div>
              </dl>
              <ScriptedReplay
                title="Watch arm curl"
                subtitle="Scripted tabletop trial"
                src={replay}
                width={832}
                height={365}
                alt="Two synchronized tabletop views show the marked arm tip curling sideways and returning after release."
                caption="The ring follows the tip. The readout shows tension in each line and distance from the resting position."
              />
              <Link to="/docs/aquatic-models">Reproduce the trial and explore the marine models</Link>
            </section>
          }
        >
          <AnatomyDetail
            title="Head and arms from below"
            image="/img/animals/keuppia_levante-detail.webp"
            alt="The head and arms seen from below. The yellow eye has a level, bar-shaped pupil. Under it the funnel, a short open tube on the animal’s right side, points forward. Eight arms meet around the mouth, each with two rows of suckers on its underside."
          >
            <p>
              One fossil, pressed flat, shows the outline of the body and eight arms. The body measures 11.2 cm from its
              back end to the eyes, and the arms are about 18.8 cm long from the mouth. The published drawing dots their
              outer ends, so the tips are inferred. The arms of this fossil and of a second one have two rows of
              suckers. The model follows these lengths and rows. The 5 cm width of its body is an estimate, and so are
              the sizes of the suckers and their number, 196 on each arm. The bar-shaped pupil and the funnel, the short
              tube on the animal’s right side, follow living octopuses. The colors are chosen. No fossil shows a web
              between the arms or the outline of a fin, and the model has neither.{' '}
              <a href="https://doi.org/10.1111/j.1475-4983.2008.00828.x">Fossil description</a> ·{' '}
              <a href="https://github.com/mesozoic-labs/mesozoic-labs/blob/main/docs/reviews/KEUPPIA_PROPORTIONS_2026_12.md">
                Proportions review
              </a>
            </p>
          </AnatomyDetail>
        </AnimalHeader>
      </main>
    </Layout>
  );
}
