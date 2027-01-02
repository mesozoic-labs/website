import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Layout from '@theme/Layout';
import {AnimalHeader} from '@site/src/components/AnimalPage/AnimalHeader';
import {AnatomyDetail} from '@site/src/components/AnimalPage/AnatomyDetail';
import {BehaviorStatus} from '@site/src/components/AnimalPage/BehaviorStatus';
import {ReplayChoice} from '@site/src/components/AnimalPage/ReplayChoice';
import {Trial, TrialResults} from '@site/src/components/AnimalPage/Trial';
import {Player} from '@site/src/components/SimulationPreview/Player';
import {posterFor} from '@site/src/data/species';
import styles from '@site/src/components/AnimalPage/styles.module.css';
import FlightRecording, {flightSource, glideRecording} from '@site/src/components/GlideComparison/FlightRecording';
import {QUETZALCOATLUS, simulationPath} from '@site/src/data/animals';
import trial from '@site/src/data/studies/quetzalcoatlus_northropi/validation.json';

// The catalog snapshot predates flight. Use the exact experiment behind the measurements.
const experiment = '653f3759efc1ad7fcc49865aa0d8c6c604bf5e9c/examples/quetzalcoatlus_northropi';
const repository = 'https://github.com/mesozoic-labs/mesozoic-labs/';
const study = repository + 'blob/' + experiment + '/';
const model = '/docs/models/quetzalcoatlus_northropi/anatomical';
const {src: glide, label: glideLabel} = glideRecording;
const trials = [
  {label: 'Glide', result: trial.glide},
  {label: 'Level wing targets', result: trial.neutral},
  {label: 'No air', result: trial.vacuum},
];

function MovementTests() {
  const links = useBrokenLinks();
  for (const id of ['movements', 'bank']) links.collectAnchor(id);
  const pitch = ((trial.glide.incidence_rad * 180) / Math.PI).toFixed(1);
  const player = (
    <Player
      clip="glide"
      src={glide}
      poster={posterFor(glide)}
      label={glideLabel}
      duration={'0:' + String(trial.simulation_seconds).padStart(2, '0')}
      descriptionId="glide-description"
    />
  );
  return (
    <>
      <Trial
        slug={QUETZALCOATLUS.slug}
        id="glide"
        heading="Gliding in still air"
        label="Scripted glide · MuJoCo"
        player={player}
        descriptionId="glide-description"
        description={
          <>
            The model starts {trial.glide.samples[0].altitude_m} m above the ground, moving forward at{' '}
            {trial.initial_speed_m_s} m/s. The script aims for an upward tilt of {pitch}° at the leading edge of each
            wing. Watch the altitude fall as the model glides forward without flapping.
          </>
        }
        caption="Gravity and airflow determine the descent. Both recordings use scripts. The study has no published policy."
        guide="/docs/flight-models#run-the-experiment"
        guideLabel="Run this trial"
        code={repository + 'tree/' + experiment}
        recording={flightSource(glide)}
      />
      <TrialResults
        source={study + 'validation.json'}
        values={[
          ['Trial duration', trial.simulation_seconds + ' s'],
          ['Forward travel', trial.glide.forward_m.toFixed(2) + ' m'],
          ['Height lost', trial.glide.drop_m.toFixed(2) + ' m'],
          ['Final altitude', trial.glide.samples[trial.glide.samples.length - 1].altitude_m.toFixed(2) + ' m'],
        ]}
      >
        <p className={styles.measureText}>
          With the same starting speed and wing commands, the model lost{' '}
          {(trial.vacuum.drop_m - trial.glide.drop_m).toFixed(2)} m more height under gravity alone.{' '}
          <Link to="/docs/flight-models#compare-the-descents">Compare both descents over time</Link>
        </p>
        <nav className={styles.trialLinks} aria-label="Flight comparisons">
          <Link to="#movements">Wing tilt and lift</Link>
          <Link to="#bank">Bank correction</Link>
        </nav>
      </TrialResults>
      <section aria-labelledby="movements">
        <div className={styles.sectionHead}>
          <h2 id="movements" tabIndex={-1}>
            What changes the flight path?
          </h2>
          <Link to={model}>Anatomy and control settings</Link>
        </div>
        <div className={styles.behaviors}>
          <article className={styles.behavior} aria-labelledby="tilt">
            <div>
              <h3 id="tilt">Wing tilt and lift</h3>
              <BehaviorStatus status="scripted" />
            </div>
            <div>
              <p>
                Each trial starts at the same height and speed. The second script sets the tilt targets to zero. The
                third uses the original tilt targets in a vacuum, where the wings produce no lift or drag.
              </p>
              <table className={styles.trialTable}>
                <caption>Travel of the center of mass in {trial.simulation_seconds} seconds</caption>
                <thead>
                  <tr>
                    <th scope="col">Trial</th>
                    <th scope="col">Forward (m)</th>
                    <th scope="col">Drop (m)</th>
                  </tr>
                </thead>
                <tbody>
                  {trials.map(({label, result}) => (
                    <tr key={label}>
                      <th scope="row">{label}</th>
                      <td>{result.forward_m.toFixed(2)}</td>
                      <td>{result.drop_m.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                With level wing targets the model travels farther but loses{' '}
                {(trial.neutral.drop_m - trial.glide.drop_m).toFixed(2)} m more height. The result also depends on
                balance. Moving the torso’s center of mass just 1 cm toward the bill increases the drop to 19.81 m.{' '}
                <Link to={model + '#changing-the-assumptions'}>Mass and wing area tests</Link>
              </p>
            </div>
          </article>
          <article className={styles.behavior} aria-labelledby="bank" data-simulation={QUETZALCOATLUS.slug}>
            <div>
              <h3 id="bank">Correcting a bank</h3>
              <BehaviorStatus status="scripted" />
            </div>
            <div>
              <p>
                Start with the left wing 5° higher than level. With the same commands on both sides the model drifts
                5.05 m off course in four seconds. A second script checks the tilt, roll rate and sideways speed 20
                times a second. It raises the pitch of one wing while lowering the other.
              </p>
              <ReplayChoice
                title="Watch bank correction"
                subtitle="Fixed targets and feedback"
                context={QUETZALCOATLUS.scientificName}
              >
                <FlightRecording study="bank" />
              </ReplayChoice>
              <p>
                The correction keeps the model within 22 cm of its original line, at a cost of 32 cm of extra descent.{' '}
                <strong>The body still turns.</strong> By the end, the bill points 23° away from the original direction.
                The script levels the wings but leaves the heading uncontrolled.
              </p>
              <p>
                <Link to={model + '#correcting-a-bank'}>How the controller works</Link> ·{' '}
                <a href={study + 'audit.json'}>Bank and disturbance tests</a>
              </p>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}

export default function QuetzalcoatlusPage() {
  return <QuetzalcoatlusStudy />;
}

export function QuetzalcoatlusStudy({simulations = false}: {simulations?: boolean}) {
  return (
    <Layout
      title={simulations ? 'Quetzalcoatlus simulations' : QUETZALCOATLUS.scientificName}
      description={
        simulations
          ? 'Compare a four-second glide with free fall and watch a scripted controller level the wings of Quetzalcoatlus after a bank.'
          : QUETZALCOATLUS.summary
      }
    >
      <main className={styles.page}>
        <AnimalHeader
          animal={QUETZALCOATLUS}
          speciesId={QUETZALCOATLUS.slug}
          classification="Late Cretaceous · Azhdarchid pterosaur"
          collection="Aerial animals"
          collectionTo="/animals?habitat=aerial"
          modelLabel="Anatomical model · Flight simulation"
          title="A finger nearly half a wing long"
          description="Follow the leading edge from the shoulder out past the elbow and wrist. A single long fourth finger supports the outer wing. In this reconstruction its reach accounts for about 47% of the distance from shoulder to tip."
          image={QUETZALCOATLUS.image}
          alt="A long-necked pterosaur with a pointed bill, a crest and two outstretched wings tapering to narrow tips"
          caption="MuJoCo · Wings extended"
          source={study + 'model.xml'}
          simulations={simulations}
          beforeModel={
            <section className={styles.clipStudy} data-simulation={QUETZALCOATLUS.slug} aria-labelledby="flight">
              <div className={styles.clipPair}>
                <FlightRecording study="glide" />
                <div>
                  <p className={styles.clipLabel}>Scripted glide · {trial.simulation_seconds} s</p>
                  <h2 id="flight">How far can it glide?</h2>
                  <p>
                    With the wings held out and the leading edges tipped up, the model travels{' '}
                    {trial.glide.forward_m.toFixed(2)} m while losing {trial.glide.drop_m.toFixed(2)} m of height. What
                    happens if one wing starts higher than the other?
                  </p>
                  <div className={styles.clipActions}>
                    <Link to={simulationPath(QUETZALCOATLUS) + '#glide'}>Explore results →</Link>
                    <Link to="/docs/flight-models#compare-the-descents">Compare with free fall</Link>
                  </div>
                </div>
              </div>
            </section>
          }
          behaviors={<MovementTests />}
        >
          <dl className={styles.specs}>
            <div>
              <dt>Wingspan in the model</dt>
              <dd>10 m</dd>
            </div>
            <div>
              <dt>Mass used for the glide</dt>
              <dd>200 kg</dd>
            </div>
            <div>
              <dt>Wing area used for lift</dt>
              <dd>7.2 m²</dd>
            </div>
          </dl>
          <AnatomyDetail
            title="Reconstructing the head"
            image="/img/animals/quetzalcoatlus_northropi-detail.webp"
            alt="The long tapering bill, eye and crest on the reconstructed head of Quetzalcoatlus"
          >
            <p>
              The giant’s type specimen includes a 544 mm upper arm bone and other parts of one wing. It gives us no
              skull. A smaller species from the same part of Texas, <i>Quetzalcoatlus lawsoni</i>, gives us a comparison
              for the long jaws and neck. The crest shape, colors and markings are choices for this model.
            </p>
            <p>
              The visible membrane curves around the body. Two simpler panels determine the forces on the wings.{' '}
              <Link to={model}>Explore the anatomy and flight model</Link> ·{' '}
              <a href="https://github.com/mesozoic-labs/mesozoic-skins/tree/a0e9a5cd9db83ef5c7ac73481c3bf098044c4ab8/quetzalcoatlus_northropi/sculpt">
                How the skin was made
              </a>
            </p>
          </AnatomyDetail>
        </AnimalHeader>
      </main>
    </Layout>
  );
}
