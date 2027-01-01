import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import ProjectPage from '@site/src/components/ProjectPage';
import {BUILD_GUIDE, LEG_DESIGN} from '@site/src/data/links';
import styles from './robot.module.css';

export default function Robot() {
  return (
    <ProjectPage
      page="robot"
      title="The Robot · Design and build plan"
      description="See how the open-source Triceratops robot moves, what the walking simulations tell us and how we plan to test its motors."
      label="In simulation"
      heading="The Triceratops robot"
      intro="We’re designing an open-source robot that can walk up to a visitor and tilt its head. Our first hardware test will start with two motors."
      primary={{text: 'Read the build guide', href: BUILD_GUIDE}}
      secondary={{text: 'Project timeline', to: '/timeline'}}
    >
      <dl className={styles.specs} aria-label="Design estimates">
        <div>
          <dt>Height at the frill</dt>
          <dd>60 cm</dd>
        </div>
        <div>
          <dt>Horn to tail</dt>
          <dd>1.2 m</dd>
        </div>
        <div>
          <dt>Estimated weight</dt>
          <dd>20–21 kg</dd>
        </div>
        <div>
          <dt>Leg motors</dt>
          <dd>12</dd>
        </div>
      </dl>

      <div className={styles.columns}>
        <section>
          <h2>Why four legs?</h2>
          <p>
            At a slow walk, a Triceratops can lift one foot and still keep three on the ground. That gives us a way to
            test balance before tackling a two-legged dinosaur.
          </p>
          <p>
            An early model stayed upright in all 40 flat-floor trials. On a 5° ramp it slowed down by 27%. Those tests
            used an earlier foot design.
          </p>
          <Link to="/animals/triceratops/simulations#robot-heading">Compare designs and walking tests</Link>
        </section>
        <section>
          <h2>Inside the hind leg</h2>
          <p>
            One hip motor swings the leg sideways. Another moves it forward and back. A third motor bends the knee. The
            front legs are still on the drawing board.
          </p>
          <p>
            The first design, shown above, put too much load on the knees during long walks in simulation. We redesigned
            the leg to cut its weight by a fifth.
          </p>
          <Link to={LEG_DESIGN}>
            See how the leg got lighter<span className="sr-only"> (opens in new tab)</span>
          </Link>
        </section>
      </div>

      <section className={styles.bench}>
        <img
          src={useBaseUrl('/img/front/rig.webp')}
          loading="lazy"
          alt="Proposed test rig with a motor, a load sensor, a clear shield and an emergency stop."
        />
        <div>
          <h2>Next, test two motors</h2>
          <p>
            The first hardware we plan to build is a test stand. We’ll measure one motor of each type to see how quickly
            it responds and how hard it can turn. Then we can compare those measurements with the simulation.
          </p>
          <p>
            If the motors pass, we’ll build one hind leg before committing to the other three. A first public walk is a
            goal for 2028.
          </p>
          <Link to="/collaborate">Help build the robot</Link>
        </div>
      </section>
    </ProjectPage>
  );
}
