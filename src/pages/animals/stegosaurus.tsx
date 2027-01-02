import Link from '@docusaurus/Link';
import {AnatomyDetail} from '@site/src/components/AnimalPage/AnatomyDetail';
import {Measurements} from '@site/src/components/AnimalPage/Trial';
import {SpeciesPage} from '@site/src/components/AnimalPage/SpeciesPage';
import styles from '@site/src/components/AnimalPage/styles.module.css';

export default function StegosaurusPage() {
  return (
    <SpeciesPage
      slug="stegosaurus"
      description="Explore a 3D reconstruction of Stegosaurus, compare the heights of its hips and shoulders and trace its 19 plates to the fossil evidence."
    >
      <div className={styles.sectionHead}>
        <h2>How tall was Sophie?</h2>
        <Link to="/animals/stegosaurus/fossils#size">Sources and measurements</Link>
      </div>
      <Measurements
        values={[
          ['Beak to tail', '5.7 m'],
          ['Tallest plate tip', '2.38 m'],
          ['Shoulder height', '0.84 m'],
          ['Hip height', '1.48 m'],
        ]}
      />
      <p className={styles.measureText}>
        These heights come from the standing reconstruction. Sophie was a young adult. Her hips stood 64 cm above her
        shoulders, and the tallest plate reached another 90 cm above her hips.
      </p>
      <AnatomyDetail
        title="The bones inside the model"
        image="/img/animals/stegosaurus_stenops-detail.webp"
        alt="The model from its right side, with the bones drawn inside its body. The replica of the skull, the backbone, the ribs, the hips and the bones of the legs are pale. The hand, a long stretch of the front half of the tail and nearly all small bones under the tail are blue. One of the largest plates, above the front of the tail, has a blue outline."
      >
        <p>
          Pale shapes are the scanned bones of this animal, set in the pose of the model. The head is pale too, but it
          is a replica. The museum keeps the real skull apart in about 50 loose bones. Blue shapes are replicas of
          missing bones: the right hand, sixteen vertebrae of the tail and nearly all of the small bones under it. On
          the far side, the left foreleg and the left hip blade are replicas too. A few smaller replicas are not marked.
        </p>
        <p>
          Eighteen plates have the outlines of the ones that were found. The plate with the blue outline was never
          found, and its shape follows another skeleton. Muscle and skin are estimated around the bones. The depth of
          the belly, the height of the head and tail, the lean of the plates and the colors are chosen.
        </p>
        <p>
          The tips of the hand and foot bones reach a little out of the body. The feet of the skeleton point outward and
          those of the model straight ahead, and the fingers of the replica hand spread wider than the forefoot of the
          model.
        </p>
        <p>
          <a href="https://doi.org/10.1371/journal.pone.0138352">Scan by Maidment, Brassey &amp; Barrett (2015)</a>,{' '}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, set in a new pose ·{' '}
          <a href="https://github.com/mesozoic-labs/mesozoic-labs/blob/main/docs/reviews/STEGOSAURUS_PROPORTIONS_2026_12.md">
            Proportions review
          </a>
        </p>
      </AnatomyDetail>
    </SpeciesPage>
  );
}
