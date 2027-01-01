import Heading from '@theme/Heading';
import Layout from '@theme/Layout';
import {AnimalHeader} from '@site/src/components/AnimalPage/AnimalHeader';
import {AnatomyDetail} from '@site/src/components/AnimalPage/AnatomyDetail';
import {BehaviorStatus} from '@site/src/components/AnimalPage/BehaviorStatus';
import {marineStudy, ScriptedReplay} from '@site/src/components/AnimalPage/ScriptedReplay';
import styles from '@site/src/components/AnimalPage/styles.module.css';
import {KEUPPIA} from '@site/src/data/animals';
import replay from '@site/src/data/studies/keuppia_levante/arm.gif';
import measurements from '@site/src/data/studies/keuppia_levante/validation.json';

const study = marineStudy(KEUPPIA);

export default function KeuppiaPage() {
  return <KeuppiaStudy />;
}

export function KeuppiaStudy({simulations = false}: {simulations?: boolean}) {
  const player = (
    <ScriptedReplay
      animal={KEUPPIA}
      clip="arm"
      simulations={simulations}
      src={replay}
      width={832}
      height={365}
      alt="Two synchronized tabletop views show the marked arm tip curling sideways and returning after release."
      caption="The ring follows the tip. The readout shows tension in each line and distance from the resting position."
    />
  );
  return (
    <Layout
      title={simulations ? 'Keuppia simulations' : KEUPPIA.scientificName}
      description={
        simulations
          ? 'Watch a simulated Keuppia arm curl on a dry tabletop and compare tendon shortening with the distance its tip moves.'
          : KEUPPIA.summary
      }
    >
      <main className={styles.page}>
        <AnimalHeader
          simulations={simulations}
          beforeModel={player}
          animal={KEUPPIA}
          speciesId={KEUPPIA.slug}
          classification="Late Cretaceous · Marine octopus"
          collection="Marine animals"
          collectionTo="/animals?habitat=marine"
          modelLabel="Robot simulation · Dry tabletop"
          title="Three tendons inside one robot arm"
          description="The fossil guided the lengths of the body and arms. Our model spans 31.6 cm when stretched out. Pulling one of three tendons curls the forward arm while the other seven flex passively."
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
              {player}
              <BehaviorStatus status="scripted" />
              <p className={styles.measureText}>
                The animal lived in the sea. This six-second engineering trial fixes the model’s body to a dry deck. One
                line pulls with 0.376 N of tension. The other two pull the tip back before all three lines relax. The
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
            </section>
          }
        >
          <AnatomyDetail
            title="Head and arms from below"
            image="/img/animals/keuppia_levante-detail.webp"
            alt="The head and arms seen from below. The yellow eye has a level, bar-shaped pupil. Under it the funnel, a short open tube on the animal’s right side, points forward. Eight arms meet around the mouth, each with two rows of suckers on its underside."
          >
            <p>
              Two flattened fossils show double rows of suckers. We estimated their sizes and placed 196 on each model
              arm. The horizontal pupil and the funnel, the short tube on the animal’s right, follow living octopuses.
              The fossils leave the skin color and the shape of the arm tips uncertain.{' '}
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
