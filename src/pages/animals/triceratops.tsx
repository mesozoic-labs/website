import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import SharePreview from '@site/src/components/SharePreview';
import {ModelBehaviors} from '@site/src/components/AnimalPage';
import {AnimalHeader} from '@site/src/components/AnimalPage/AnimalHeader';
import RobotVersions from '@site/src/components/RobotVersions';
import TriceratopsScale from '@site/src/components/TriceratopsScale';
import {requireModel} from '@site/src/data/species';
import {TRICERATOPS} from '@site/src/data/animals';
import {anatomicalStudy, triceratopsVersions} from '@site/src/data/triceratops';
import styles from '@site/src/components/AnimalPage/styles.module.css';

const adult = requireModel('triceratops_horridus', 'anatomical');
const robot = requireModel('triceratops_horridus', 'robot');

export default function TriceratopsPage() {
  return (
    <Layout
      title="Triceratops"
      description="Inspect a Triceratops reconstruction in 3D, see what fossil skin tells us and compare a life-size walking simulation with two robot designs."
    >
      <SharePreview page="triceratops" />
      <main className={styles.page}>
        <AnimalHeader
          compact
          animal={TRICERATOPS}
          behaviors={
            <>
              <nav aria-label="Training models" className={styles.triceratops}>
                <Link to="#movements">Adult tests</Link>
                <Link to="#robot-movements">Robot tests</Link>
              </nav>
              <ModelBehaviors model={adult} heading="Adult anatomical model" />
              <Link to="/animals/triceratops_horridus?version=anatomical#movements">Adult model details</Link>
              <ModelBehaviors model={robot} heading="Robot simulation · 60 cm tall" id="robot-movements" />
              <Link to="/animals/triceratops_horridus?version=robot#movements">Robot model details</Link>
            </>
          }
          speciesId={adult.species}
          classification="Late Cretaceous · Ceratopsian"
          collection="Anatomy & robotics"
          modelLabel="Anatomical model"
          title="How the forefeet carry weight"
          description="The adult model stands on flexed forelimbs, with its shoulders lower than its hips and its head held low. Rotate it to compare the smaller, outward-facing forefeet with the broader four-toed hindfeet."
          image="/img/animals/triceratops-anatomical.webp"
          alt="Anatomical Triceratops with a broad frill, three horns and four weight-bearing limbs"
          caption="MuJoCo · Adult standing pose"
          source={anatomicalStudy}
          sourceLabel="Anatomy and walking tests"
        >
          <p>
            <Link to="/docs/models/triceratops_horridus/anatomical">Train the adult anatomical model</Link>
          </p>
          <TriceratopsScale />
          <RobotVersions speciesPath="/animals/triceratops" versions={triceratopsVersions} />
        </AnimalHeader>
      </main>
    </Layout>
  );
}
