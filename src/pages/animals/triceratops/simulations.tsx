import Link from '@docusaurus/Link';
import {ModelBehaviors} from '@site/src/components/AnimalPage';
import {ModelFigure, ModelRepository} from '@site/src/components/AnimalPage/AnimalHeader';
import {BehaviorsActive} from '@site/src/components/AnimalPage/AnimalTabs';
import {useCertificationBoard} from '@site/src/components/CertificationBoard/useCertificationBoard';
import {TrialResults} from '@site/src/components/AnimalPage/Trial';
import {WalkStudy, StandingStudy} from '@site/src/components/SimulationPreview';
import {SpeciesPage} from '@site/src/components/AnimalPage/SpeciesPage';
import RobotVersions from '@site/src/components/RobotVersions';
import SharePreview from '@site/src/components/SharePreview';
import TriceratopsScale from '@site/src/components/TriceratopsScale';
import {requireModel} from '@site/src/data/species';
import {TRICERATOPS} from '@site/src/data/animals';
import {anatomicalStudy, triceratopsVersions} from '@site/src/data/triceratops';
import styles from '@site/src/components/AnimalPage/styles.module.css';

const adult = requireModel('triceratops_horridus', 'anatomical');
const robot = requireModel('triceratops_horridus', 'robot');

export default function TriceratopsSimulations() {
  const {rows, loading} = useCertificationBoard();
  const records = loading ? undefined : rows;
  return (
    <SpeciesPage
      simulations
      slug="triceratops"
      description="Watch the Triceratops MuJoCo walk and a trained controller’s balance trial. Compare the adult model with two robot designs and check training results."
    >
      <SharePreview page="triceratops" />
      <WalkStudy animal="triceratops">
        <nav className={styles.trialLinks} aria-label="Training models">
          <Link to="#standing-trial">Balance trial</Link>
          <Link to="#movements">Adult tests</Link>
          <Link to="#robot-movements">Robot tests</Link>
          <Link to="#robot-heading">Robot design</Link>
        </nav>
      </WalkStudy>
      <TrialResults
        source="/docs/models/triceratops_horridus/anatomical#trial-measurements"
        values={[
          ['Model mass', '5,936 kg'],
          ['Walking speed', '0.243 m/s'],
          ['Distance', '3.58 m'],
          ['Foot landings', '24'],
        ]}
      >
        <p className={styles.measureText}>
          During the last 14.8 seconds of the scripted walk, at least three feet carried weight at all times. The script
          sets the pace. It shows one way this body can move, but cannot tell us how fast a living Triceratops usually
          walked.
        </p>
      </TrialResults>
      <StandingStudy />
      <ModelFigure
        compact
        name="Triceratops"
        modelLabel="Anatomical model"
        title="How the forefeet carry weight"
        description="The adult stands on flexed forelimbs, with its shoulders below its hips and its head held low. Turn the model to compare the outward-facing forefeet with the broader four-toed hindfeet."
        image={TRICERATOPS.image}
        alt="Anatomical Triceratops with a broad frill, three horns and four weight-bearing limbs"
        caption="MuJoCo · Adult standing pose"
        source={anatomicalStudy}
        sourceLabel="Anatomy and walking tests"
      />
      <div className={styles.sectionHead}>
        <h2>Training goals and replays</h2>
        <Link to="#scale-comparison">Compare sizes</Link>
      </div>
      <p className={styles.measureText}>
        We train the adult and robot separately. Ready means a public Hugging Face record confirms certification for
        that model in simulation. Preview means we could not confirm it.
      </p>
      <div className={styles.results}>
        <BehaviorsActive.Provider value={true}>
          <ModelBehaviors summary rows={records} model={adult} heading="Adult tests" />
          <ModelBehaviors summary rows={records} model={robot} heading="Robot tests · 60 cm" id="robot-movements" />
        </BehaviorsActive.Provider>
      </div>
      <TriceratopsScale />
      <RobotVersions speciesPath="/animals/triceratops/simulations" versions={triceratopsVersions} />
      <ModelRepository speciesId={adult.species} scientificName={TRICERATOPS.scientificName} />
    </SpeciesPage>
  );
}
