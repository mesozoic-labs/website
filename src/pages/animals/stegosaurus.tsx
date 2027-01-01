import Heading from '@theme/Heading';
import Layout from '@theme/Layout';
import {AnimalHeader} from '@site/src/components/AnimalPage/AnimalHeader';
import {AnatomyDetail} from '@site/src/components/AnimalPage/AnatomyDetail';
import {BehaviorStatus} from '@site/src/components/AnimalPage/BehaviorStatus';
import {StudyRecording} from '@site/src/components/AnimalPage/MovementStudy';
import {CurrentPlant, ReplayChoice} from '@site/src/components/AnimalPage/ReplayChoice';
import styles from '@site/src/components/AnimalPage/styles.module.css';
import {STEGOSAURUS} from '@site/src/data/animals';
import {siteFile} from '@site/src/data/siteRepository';
import {posterFor} from '@site/src/data/species';
import pageStyles from './stegosaurus.module.css';

const study = 'https://github.com/mesozoic-labs/mesozoic-labs/blob/main/examples/stegosaurus_stenops/README.md';
const walk = '/videos/stegosaurus_stenops_anatomical_reference_walk.mp4';

export default function StegosaurusPage() {
  return (
    <Layout
      title={STEGOSAURUS.name}
      description="Inspect a Stegosaurus reconstruction in 3D, trace the plates back to Sophie and explore what a simulation can tell us about its walk."
    >
      <main className={`${styles.page} ${pageStyles.profile}`}>
        <AnimalHeader
          animal={STEGOSAURUS}
          speciesId="stegosaurus_stenops"
          classification="Late Jurassic · Stegosaur"
          collection="Anatomical studies"
          modelLabel="Anatomical model"
          title="High hips and low shoulders"
          description="This 5.7 m reconstruction follows the scanned skeleton of Sophie, a young adult Stegosaurus. The hip joints stand 1.48 m above the ground and the shoulder joints 0.84 m. Nineteen thin plates stand in two staggered rows from the neck to the tail, and four spikes point outward near its tip."
          image={STEGOSAURUS.image}
          alt="Stegosaurus with hips above the shoulders, staggered back plates and spikes near the tail tip"
          caption="MuJoCo · Standing pose"
          source={study}
          sourceLabel="Model and anatomical references"
          behaviors={
            <section aria-labelledby="walk">
              <div className={styles.sectionHead}>
                <Heading as="h2" id="walk">
                  The four-beat walk
                </Heading>
                <a href={study + '#measured-balance-and-walking'}>Gait measurements</a>
              </div>
              <CurrentPlant />
              <BehaviorStatus status="scripted" />
              <div className={pageStyles.walk}>
                <div>
                  <p id="walk-description">
                    The right hindfoot touches down first, followed by the right forefoot. The left pair repeats the
                    sequence. In the steady part of the simulation, three or four feet carried weight at every sample.
                  </p>
                  <p>
                    The video shows a scripted walk at 0.25 m/s. The Playground animation uses a longer stride of 1.15 m
                    at about 0.58 m/s. We estimated that stride from the reach of the foreleg and tracks that may belong
                    to stegosaurs.
                  </p>
                </div>
                <dl className={pageStyles.measurements}>
                  <div>
                    <dt>Walking speed</dt>
                    <dd>0.25 m/s</dd>
                  </div>
                  <div>
                    <dt>Stride length</dt>
                    <dd>0.46 m</dd>
                  </div>
                  <div>
                    <dt>Weight on hindfeet at rest</dt>
                    <dd>65.8%</dd>
                  </div>
                </dl>
              </div>
              <ReplayChoice title="Watch walking" subtitle="Scripted reference">
                <StudyRecording
                  descriptionId="walk-description"
                  recording={{
                    src: walk,
                    poster: posterFor(walk),
                    label: 'Stegosaurus walking on level ground with a timeline of foot contact',
                    caption: 'Each bar shows when that foot carried weight over the previous three seconds.',
                    source: siteFile('/static' + walk),
                  }}
                />
              </ReplayChoice>
            </section>
          }
        >
          <AnatomyDetail
            title="The bones inside the model"
            image="/img/animals/stegosaurus_stenops-detail.webp"
            alt="The model from its right side, with the bones drawn inside its body. The replica of the skull, the backbone, the ribs, the hips and the bones of the legs are pale. The hand, a long stretch of the front half of the tail and nearly all small bones under the tail are blue. One of the largest plates, above the front of the tail, has a blue outline."
          >
            <p>
              Pale shapes are the scanned bones of this animal, set in the pose of the model. The head is pale too, but
              it is a replica. The museum keeps the real skull apart in about 50 loose bones. Blue shapes are replicas
              of missing bones: the right hand, sixteen vertebrae of the tail and nearly all of the small bones under
              it. On the far side, the left foreleg and the left hip blade are replicas too. A few smaller replicas are
              not marked.
            </p>
            <p>
              Eighteen plates have the outlines of the ones that were found. The plate with the blue outline was never
              found, and its shape follows another skeleton. Muscle and skin are estimated around the bones. The depth
              of the belly, the height of the head and tail, the lean of the plates and the colors are chosen.
            </p>
            <p>
              The tips of the hand and foot bones reach a little out of the body. The feet of the skeleton point outward
              and those of the model straight ahead, and the fingers of the replica hand spread wider than the forefoot
              of the model.
            </p>
            <p>
              <a href="https://doi.org/10.1371/journal.pone.0138352">Scan by Maidment, Brassey &amp; Barrett (2015)</a>,{' '}
              <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, set in a new pose ·{' '}
              <a href="https://github.com/mesozoic-labs/mesozoic-labs/blob/main/docs/reviews/STEGOSAURUS_PROPORTIONS_2026_12.md">
                Proportions review
              </a>
            </p>
          </AnatomyDetail>
        </AnimalHeader>
      </main>
    </Layout>
  );
}
