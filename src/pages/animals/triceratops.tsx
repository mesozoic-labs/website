import Link from '@docusaurus/Link';
import {Measurements} from '@site/src/components/AnimalPage/Trial';
import {SpeciesPage} from '@site/src/components/AnimalPage/SpeciesPage';
import styles from '@site/src/components/AnimalPage/styles.module.css';

export default function TriceratopsPage() {
  return (
    <SpeciesPage
      slug="triceratops"
      description="Inspect a life-size Triceratops reconstruction in 3D, watch it take a step and see how fossil skin, horns and bones guide its appearance."
    >
      <div className={styles.sectionHead}>
        <h2>How big was this Triceratops?</h2>
        <Link to="/animals/triceratops/fossils#size">Sources and measurements</Link>
      </div>
      <Measurements
        values={[
          ['Beak to tail', '6.8 m'],
          ['Skull length', '1.89 m'],
          ['Shoulder height', '1.27 m'],
          ['Hip height', '2.06 m'],
        ]}
      />
      <p className={styles.measureText}>
        These dimensions describe our reconstruction of an adult. The shoulders sit almost 80 cm below the hips. Look at
        the forelegs in the 3D view. Even if the animal straightened both elbows, its shoulders would still be lower
        than its hips. <Link to="/animals/triceratops/fossils#stance">How the bones constrain the pose</Link>
      </p>
      <div className={styles.sectionHead}>
        <h2>From the animal to the robot</h2>
        <Link to="/animals/triceratops/simulations#scale-comparison">Compare their sizes →</Link>
      </div>
      <p className={styles.measureText}>
        Our smaller robot stands 60 cm tall at the frill. The lab uses both bodies to study how a four-legged animal can
        stay upright as weight shifts from one foot to the next.
      </p>
    </SpeciesPage>
  );
}
