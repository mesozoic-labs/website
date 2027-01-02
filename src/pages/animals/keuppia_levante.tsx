import Link from '@docusaurus/Link';
import type {ReactNode} from 'react';
import Layout from '@theme/Layout';
import {profileTitle} from '@site/src/components/AnimalPage/metadata';
import {AnimalHeader} from '@site/src/components/AnimalPage/AnimalHeader';
import {AnatomyDetail} from '@site/src/components/AnimalPage/AnatomyDetail';
import {ActiveModelBehaviors} from '@site/src/components/AnimalPage';
import {requireModel} from '@site/src/data/species';
import {marineStudy, ScriptedReplay} from '@site/src/components/AnimalPage/ScriptedReplay';
import {Trial, TrialResults} from '@site/src/components/AnimalPage/Trial';
import styles from '@site/src/components/AnimalPage/styles.module.css';
import {KEUPPIA} from '@site/src/data/animals';
import replay from '@site/src/data/studies/keuppia_levante/arm.gif';
import measurements from '@site/src/data/studies/keuppia_levante/validation.json';

const study = marineStudy(KEUPPIA);
const caption =
  'The ring follows the tip. The readout shows tension in each line and distance from the resting position.';

export default function KeuppiaPage() {
  return <KeuppiaStudy />;
}

export function KeuppiaStudy({simulations = false}: {simulations?: boolean}) {
  const player = (pose?: ReactNode) => (
    <ScriptedReplay
      animal={KEUPPIA}
      clip="arm"
      simulations={simulations}
      src={replay}
      seconds={measurements.simulation_seconds}
      width={832}
      height={365}
      alt="Two synchronized tabletop views show the marked arm tip curling sideways and returning after release."
      caption={caption}
    >
      {pose}
    </ScriptedReplay>
  );
  return (
    <Layout
      title={simulations ? 'Keuppia simulations' : profileTitle(KEUPPIA)}
      description={
        simulations
          ? 'Watch a simulated Keuppia arm curl on a dry tabletop and compare tendon shortening with the distance its tip moves.'
          : 'Inspect Keuppia, a Cretaceous octopus, in 3D. See which details survived in limestone and watch a robot arm inspired by the fossil curl in simulation.'
      }
    >
      <main className={styles.page}>
        <AnimalHeader
          simulations={simulations}
          renderProfile={player}
          animal={KEUPPIA}
          speciesId={KEUPPIA.slug}
          classification="Late Cretaceous · Marine octopus"
          collection="Marine animals"
          collectionTo="/animals?habitat=marine"
          modelLabel="Robot simulation · Dry tabletop"
          title="How does one arm curl?"
          description="The fossil guided the lengths of the body and arms. Our reconstruction spans about 32 cm with the arms extended. In a separate tabletop simulation, three tendons control one robot arm. Watch the tip bend as one tendon shortens."
          image={KEUPPIA.image}
          alt="An octopus with a long, rounded body and a yellow eye. Eight tapered arms spread out around its head, one of them pointing straight ahead."
          caption="MuJoCo · Neutral arm pose"
          sourceLabel="Robot simulation source"
          source={study + 'assets/keuppia_levante_anatomical.xml'}
          behaviors={
            <>
              <Trial
                slug={KEUPPIA.slug}
                id="replay"
                heading="Curling one arm"
                label="Scripted tabletop trial · MuJoCo"
                player={player()}
                description="A 0.376 N pull on one tendon curls the robot arm. The other two tendons pull the tip back before all three relax. Watch how far the tip moves as the first line shortens."
                caption={caption}
                guide="/docs/aquatic-models#reproduce-the-trials"
                guideLabel="Run this trial"
                code={marineStudy(KEUPPIA, 'tree')}
                recording={study + 'arm.gif'}
              />
              <TrialResults
                source={study + 'assets/validation.json'}
                values={[
                  ['First line shortening', `${(measurements.line_A_shortening_m * 1000).toFixed(2)} mm`],
                  ['Tip travel from rest', `${(measurements.tip_displacement_m * 1000).toFixed(1)} mm`],
                  [
                    'Travel ÷ shortening',
                    `${(measurements.tip_displacement_m / measurements.line_A_shortening_m).toFixed(1)}×`,
                  ],
                  ['Tip offset after release', `${(measurements.tip_return_error_m * 1000).toFixed(2)} mm`],
                ]}
              >
                <p className={styles.measureText}>
                  Keuppia lived in the sea. To isolate the arm mechanism, this trial fixes the model’s body to a dry
                  deck. The tendons end 3.5 cm short of the tip, leaving it free to bend. The final offset measures how
                  close the tip came to its starting point after six seconds. It was still moving slightly at that
                  point.
                </p>
                <Link to="/docs/models/keuppia_levante/anatomical#train-in-open-water">Train in open water</Link>
              </TrialResults>
              <ActiveModelBehaviors
                model={requireModel('keuppia_levante', 'anatomical')}
                heading="Open-water training"
              />
            </>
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
