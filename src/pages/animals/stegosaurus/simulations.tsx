import Link from '@docusaurus/Link';
import {ModelFigure} from '@site/src/components/AnimalPage/AnimalHeader';
import {BehaviorStatus} from '@site/src/components/AnimalPage/BehaviorStatus';
import {TrialResults} from '@site/src/components/AnimalPage/Trial';
import {WalkStudy} from '@site/src/components/SimulationPreview';
import {SpeciesPage} from '@site/src/components/AnimalPage/SpeciesPage';
import styles from '@site/src/components/AnimalPage/styles.module.css';
import {STEGOSAURUS} from '@site/src/data/animals';

const study =
  'https://github.com/mesozoic-labs/mesozoic-labs/blob/daf4bb432f191d758e73cb0b1a01b855933cbed7/examples/stegosaurus_stenops/README.md';

export default function StegosaurusSimulations() {
  return (
    <SpeciesPage
      simulations
      slug="stegosaurus"
      description="Watch Stegosaurus shift its weight in a scripted MuJoCo walk. Explore the model in a standing pose and check foot loads, stride and balance over a minute."
    >
      <WalkStudy animal="stegosaurus" />
      <TrialResults
        id="walk"
        source={study + '#measured-balance-and-walking'}
        values={[
          ['Model mass', '1,560 kg'],
          ['Walking speed', '0.249 m/s'],
          ['Distance', '13.92 m'],
          ['Three feet down', '92.95%'],
        ]}
      >
        <p className={styles.measureText} id="walk-description">
          The right hind foot touches down first, then the right front. The left pair repeats the sequence. The figures
          above cover the last 56 seconds of a separate one-minute trial. All four feet carried weight in the remaining
          7.05% of samples.{' '}
          <Link to="/docs/models/stegosaurus_stenops/anatomical#measuring-balance">Check the balance measurements</Link>
        </p>
        <nav className={styles.trialLinks} aria-label="Stegosaurus walking">
          <Link to="#simulation">See the scripted walk</Link>
          <Link to="/docs/models/stegosaurus_stenops/anatomical#train-a-walking-policy">Train a walking policy</Link>
        </nav>
      </TrialResults>
      <ModelFigure
        compact
        name="Stegosaurus"
        modelLabel="Anatomical model"
        title="High hips and low shoulders"
        description="At rest, the hind feet carry 65.8% of the model’s weight. Turn the model to see how the long hind legs raise the hips above the shoulders. To lift one hind foot, the body shifts toward the foot that stays down."
        image={STEGOSAURUS.image}
        alt="Stegosaurus with hips above the shoulders, staggered back plates and spikes near the tail tip"
        caption="MuJoCo · Standing pose"
        source={study}
        sourceLabel="Model and anatomical references"
      />
      <div className={styles.sectionHead}>
        <h2>Why does the Playground walk look different?</h2>
        <BehaviorStatus status="scripted" />
      </div>
      <p className={styles.measureText}>
        The script sets a short stride of 0.46 m. The Playground animation uses a longer stride of 1.15 m at about 0.58
        m/s, estimated from foreleg reach and{' '}
        <Link to="/animals/stegosaurus/fossils#walk">tracks that may belong to stegosaurs</Link>. Neither speed is a
        measurement of a living animal.
      </p>
    </SpeciesPage>
  );
}
