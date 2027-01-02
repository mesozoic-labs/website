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
import {NANAIMOTEUTHIS} from '@site/src/data/animals';
import replay from '@site/src/data/studies/nanaimoteuthis_haggarti/swim.gif';
import trial from '@site/src/data/studies/nanaimoteuthis_haggarti/validation.json';

const study = marineStudy(NANAIMOTEUTHIS);
const caption =
  'The cameras follow each animal. The fixed map shows its center of mass as a dot and its heading as a short line.';
const trials = [
  {label: 'Fins held still', result: trial.metrics.locked},
  {label: 'Straight', result: trial.metrics.straight},
  {label: 'Left', result: trial.metrics.left},
  {label: 'Right', result: trial.metrics.right},
];

function signed(value: number, digits: number, plus = '+') {
  const magnitude = Math.abs(value).toFixed(digits);
  if (Number(magnitude) === 0) return magnitude;
  return (value < 0 ? '−' : plus) + magnitude;
}

export default function NanaimoteuthisPage() {
  return <NanaimoteuthisStudy />;
}

export function NanaimoteuthisStudy({simulations = false}: {simulations?: boolean}) {
  const player = (pose?: ReactNode) => (
    <ScriptedReplay
      animal={NANAIMOTEUTHIS}
      clip="swim"
      simulations={simulations}
      src={replay}
      seconds={trial.duration_s}
      width={736}
      height={413}
      alt="Four synchronized swim trials and a map show straight progress, mirrored turns and a trial with the fins held still."
      caption={caption}
    >
      {pose}
    </ScriptedReplay>
  );
  return (
    <Layout
      title={simulations ? 'Nanaimoteuthis simulations' : profileTitle(NANAIMOTEUTHIS)}
      description={
        simulations
          ? 'Compare four scripted fin trials in MuJoCo to see how a reconstructed Nanaimoteuthis moves and turns in simulated seawater.'
          : 'Explore an 8 m reconstruction of Nanaimoteuthis in 3D. See what its fossil jaws reveal, how the body was inferred and how the model steers with two fins.'
      }
    >
      <main className={styles.page}>
        <AnimalHeader
          simulations={simulations}
          renderProfile={player}
          animal={NANAIMOTEUTHIS}
          speciesId={NANAIMOTEUTHIS.slug}
          classification="Late Cretaceous · Marine finned octopus"
          collection="Marine animals"
          collectionTo="/animals?habitat=marine"
          modelLabel="Anatomical model · Open-water simulation"
          title="Steering with two fins"
          description="The paired fins flap and twist as eight arms trail behind the head, wrapped in their web. Only lower jaws of this animal have been found, so the body follows living finned octopuses. We chose 8 m within the published estimate of 6.6–18.6 m."
          image={NANAIMOTEUTHIS.image}
          alt="A long, smooth body with a fin on each side, a dark eye and eight trailing arms joined by a folded web"
          caption="MuJoCo · Neutral swimming pose"
          source={study + 'assets/nanaimoteuthis_haggarti_anatomical.xml'}
          behaviors={
            <>
              <Trial
                slug={NANAIMOTEUTHIS.slug}
                id="replay"
                heading="Swimming and turning"
                label="Scripted fin trials · MuJoCo"
                player={player()}
                description="Each trial starts at rest in still seawater. Equal strokes drive the model forward, mantle first. Reducing one fin’s twist to a quarter of its usual range turns the model toward that side."
                caption={caption}
                guide="/docs/aquatic-models#reproduce-the-trials"
                guideLabel="Run this trial"
                code={marineStudy(NANAIMOTEUTHIS, 'tree')}
                recording={study + 'swim.gif'}
              />
              <TrialResults
                source={study + 'assets/validation.json'}
                values={[
                  ['Strokes per swim', String(trial.cycle_count)],
                  ['Time per stroke', `${trial.stroke_period_s} s`],
                  ['Straight travel', `${trial.metrics.straight.forward_m.toFixed(3)} m`],
                  ['Drop with still fins', `${(-trial.metrics.locked.vertical_m * 100).toFixed(1)} cm`],
                ]}
              >
                <p className={styles.measureText}>
                  Four fin hinges drive the motion and all eight arms bend passively. Compare the straight swim with the
                  two turns and a trial with both fins held still.
                </p>
                <table className={styles.trialTable}>
                  <caption>
                    Motion over {trial.duration_s} seconds, relative to the starting heading. Sideways distance and turn
                    angle are positive to the left.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Fin script</th>
                      <th scope="col">Forward (m)</th>
                      <th scope="col">Sideways (m)</th>
                      <th scope="col">Turn (°)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trials.map(({label, result}) => (
                      <tr key={label}>
                        <th scope="row">{label}</th>
                        <td>{signed(result.forward_m, 3, '')}</td>
                        <td>{signed(result.lateral_m, 3)}</td>
                        <td>{signed(result.yaw_deg, 2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className={styles.measureText}>
                  The swimmer accelerates some of the surrounding water with each stroke. Buoyancy offsets 99.95% of its
                  weight, so it slowly sinks when the fins stop. The web between the arms adds no mass or drag. A living
                  animal of this size would probably take longer than two seconds per stroke. The measured speeds apply
                  to the scripted strokes under these conditions.
                </p>
                <Link to="/docs/models/nanaimoteuthis_haggarti/anatomical#train-in-open-water">
                  Train in open water
                </Link>
              </TrialResults>
              <ActiveModelBehaviors
                model={requireModel('nanaimoteuthis_haggarti', 'anatomical')}
                heading="Open-water training"
              />
            </>
          }
        >
          <AnatomyDetail
            title="Inside the arm crown"
            image="/img/animals/nanaimoteuthis_haggarti-detail.webp"
            alt="View from behind into the arm crown. The arms and the web between them close around a dark center. A row of small suckers runs along each arm, flanked by pairs of slender cirri."
          >
            <p>
              The camera sits between the arm tips, so the closed crown looks open. The slender projections beside the
              suckers are called cirri. Each model arm has 73 suckers in one row and 59 pairs of cirri, based on the
              living finned octopus <i>Cirrothauma magna</i>. The fossil jaws also allow for a shorter web and larger
              suckers. <a href="https://doi.org/10.1126/science.aea6285">Fossil study</a> ·{' '}
              <a href="https://github.com/mesozoic-labs/mesozoic-labs/blob/main/docs/reviews/NANAIMOTEUTHIS_PROPORTIONS_2026_12.md">
                Proportions review
              </a>
            </p>
          </AnatomyDetail>
        </AnimalHeader>
      </main>
    </Layout>
  );
}
