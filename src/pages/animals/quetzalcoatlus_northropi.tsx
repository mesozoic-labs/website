import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Layout from '@theme/Layout';
import {AnimalHeader} from '@site/src/components/AnimalPage/AnimalHeader';
import {AnatomyDetail} from '@site/src/components/AnimalPage/AnatomyDetail';
import {BehaviorStatus} from '@site/src/components/AnimalPage/BehaviorStatus';
import {CurrentPlant, ReplayChoice} from '@site/src/components/AnimalPage/ReplayChoice';
import styles from '@site/src/components/AnimalPage/styles.module.css';
import FlightRecording from '@site/src/components/GlideComparison/FlightRecording';
import {QUETZALCOATLUS, simulationPath} from '@site/src/data/animals';
import trial from '@site/src/data/studies/quetzalcoatlus_northropi/validation.json';

const study = 'https://github.com/mesozoic-labs/mesozoic-labs/blob/main/examples/quetzalcoatlus_northropi/';
const model = '/docs/models/quetzalcoatlus_northropi/anatomical';
const trials = [
  {label: 'Glide', result: trial.glide},
  {label: 'Level wing targets', result: trial.neutral},
  {label: 'No air', result: trial.vacuum},
];

function MovementTests() {
  const links = useBrokenLinks();
  for (const id of ['movements', 'glide', 'bank']) links.collectAnchor(id);
  return (
    <section aria-labelledby="movements" data-simulation={QUETZALCOATLUS.slug}>
      <p className={styles.explanation}>Both recordings use scripted controls. This study has no published policy.</p>
      <div className={styles.sectionHead}>
        <h2 id="movements" tabIndex={-1}>
          Flight in still air
        </h2>
        <Link to={model}>Anatomy and control settings</Link>
      </div>
      <CurrentPlant />
      <div className={styles.behaviors}>
        <article className={styles.behavior} aria-labelledby="glide">
          <div>
            <h3 id="glide">Gliding</h3>
            <BehaviorStatus status="scripted" />
          </div>
          <div>
            <p>
              At the start the model is {trial.glide.samples[0].altitude_m} m up and moving forward at{' '}
              {trial.initial_speed_m_s} m/s. The script asks both shoulders to tilt the front edges of the wings up by
              4.6°. Gravity and the forces on the outstretched wings determine the flight path.
            </p>
            <ReplayChoice title="Watch gliding" subtitle="Scripted reference" context={QUETZALCOATLUS.scientificName}>
              <FlightRecording study="glide" />
            </ReplayChoice>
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
              {(trial.neutral.drop_m - trial.glide.drop_m).toFixed(2)} m more height. Without air it falls under gravity
              alone. The result depends on balance. Moving the torso’s center of mass just 1 cm toward the bill
              increases the drop to 19.81 m.
            </p>
            <p>
              <Link to="/docs/flight-models#compare-the-descents">Compare both descents over time</Link> ·{' '}
              <Link to={model + '#changing-the-assumptions'}>Mass and wing area tests</Link> ·{' '}
              <a href={study + 'validation.json'}>Recorded measurements</a>
            </p>
          </div>
        </article>
        <article className={styles.behavior} aria-labelledby="bank">
          <div>
            <h3 id="bank">Correcting a bank</h3>
            <BehaviorStatus status="scripted" />
          </div>
          <div>
            <p>
              Start with the left wing 5° higher than level. With the same commands on both sides the model drifts 5.05
              m off course in four seconds. A second script checks the tilt, roll rate and sideways speed 20 times a
              second. It raises the pitch of one wing while lowering the other.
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
      <div className={styles.modelCredits}>
        <span>
          Simulation by Mesozoic Labs · <a href="/licenses/animal-media.txt">Credits and licenses</a>
        </span>
        <Link to="/docs/flight-models#run-the-experiment">Run this trial</Link>
        <a href="https://github.com/mesozoic-labs/mesozoic-labs/tree/main/examples/quetzalcoatlus_northropi">
          View code on GitHub
        </a>
      </div>
    </section>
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
              <a href="https://github.com/mesozoic-labs/mesozoic-skins/tree/main/quetzalcoatlus_northropi/sculpt">
                How the skin was made
              </a>
            </p>
          </AnatomyDetail>
        </AnimalHeader>
      </main>
    </Layout>
  );
}
