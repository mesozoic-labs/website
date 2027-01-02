import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import CertificationBoard from '@site/src/components/CertificationBoard';
import ProjectPage from '@site/src/components/ProjectPage';
import {BUILD_GUIDE, DISCUSSIONS, HELP_WANTED} from '@site/src/data/links';
import styles from './collaborate.module.css';

export default function Collaborate() {
  const links = useBrokenLinks();
  links.collectAnchor('contact');
  links.collectAnchor('certification');
  return (
    <ProjectPage
      page="collaborate"
      title="Join in"
      description="Find behaviors to certify in simulation, contribute to the open-source robot, review fossil evidence or contact Mesozoic Labs."
      label="Open source"
      heading="Join in"
      intro="Help test how prehistoric animals walk, swim and glide in simulation. You can also review a robot design or share what you know about fossils."
      primary={{text: 'Find tasks on GitHub', href: HELP_WANTED}}
      secondary={{text: 'Explore behaviors', to: '#certification'}}
    >
      <CertificationBoard />
      <div className={styles.paths}>
        <section>
          <h2>Review the build</h2>
          <p>
            Read the first chapter of the build guide and flag a step that leaves you guessing. If you work with
            electronics, we’d like a second pair of eyes on the circuit board before we order it.
          </p>
          <Link to={BUILD_GUIDE}>
            Read the build guide<span className="sr-only"> (opens in new tab)</span>
          </Link>
        </section>
        <section>
          <h2>Test a walk</h2>
          <p>
            Try the simulation on your computer. Can you teach the Triceratops to walk without overheating its knee
            motors? Share the settings you used so others can repeat the test.
          </p>
          <Link to="/docs/models/triceratops_horridus/robot#training">Train the robot model</Link>
        </section>
        <section>
          <h2>Shape an expression</h2>
          <p>
            Does the tilted head at the top of this page look curious? Tell us what you see and how you’d change the
            pose to make it easier to read from across a room.
          </p>
          <Link to={DISCUSSIONS}>
            Open GitHub Discussions<span className="sr-only"> (opens in new tab)</span>
          </Link>
        </section>
      </div>

      <section className={styles.research}>
        <div>
          <h2>Research and education</h2>
          <Link to="#contact">Contact the team</Link>
        </div>
        <div>
          <p>
            We’d like to hear from paleontologists, museum educators and robotics researchers. Which parts of our
            Brachiosaurus reconstruction can you trace to a fossil? Tell us where a label could make the evidence
            clearer.
          </p>
          <Link to="/animals/brachiosaurus_altithorax/fossils#fossil-evidence">Review the Brachiosaurus diagram</Link>
          <p>
            For a robotics study or classroom demonstration, compare the simulated Triceratops on a flat floor and a
            ramp. What would you measure on the physical robot?
          </p>
          <Link to="/timeline#triceratops-walking-trials">See the walking trial results</Link>
        </div>
      </section>

      <section id="contact" tabIndex={-1} className={styles.contact}>
        <h2>Contact the team</h2>
        <div>
          <p>
            For project inquiries and research partnerships, email Michael Kudlaty, Mesozoic Labs project author,
            through Finding Theta.
          </p>
          <a href="mailto:hello@findingtheta.com?subject=Mesozoic%20Labs%20collaboration">hello@findingtheta.com</a>
        </div>
      </section>
    </ProjectPage>
  );
}
