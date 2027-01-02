import Link from '@docusaurus/Link';
import {HtmlClassNameProvider} from '@docusaurus/theme-common';
import Layout from '@theme/Layout';
import {button, Caption, Hero, link, Numbers, page, Shot, Ways} from '@site/src/components/FrontPage';
import {FeaturedAnimals} from '@site/src/components/AnimalPage/AnimalGrid';
import {SiteIdentity} from '@site/src/components/SearchMetadata';
import SharePreview from '@site/src/components/SharePreview';
import {BUILD_GUIDE, HELP_WANTED, playgroundFor} from '@site/src/data/links';

export default function Home() {
  return (
    <HtmlClassNameProvider className="front">
      <Layout
        title="Open-Source Triceratops Robot"
        description="We’re building a walking Triceratops robot, 60 cm tall and open source. See the design of its hind leg, what comes next, and where help is needed."
      >
        <SiteIdentity />
        <SharePreview page="home" />
        <main className={page}>
          <Hero
            alt="A Triceratops in a misty floodplain. Its front half is a living animal and its rear half is a robot with metal legs."
            caption="The hind legs are our design so far. The body and tail are stand-ins. Enlarged to the animal’s size, not built yet."
          >
            <h1>We’re building a Triceratops</h1>
            <p>A 60 cm open-source robot, now in simulation.</p>
            <Ways>
              <Link className={button} to={playgroundFor('triceratops')} target="_self">
                Explore in 3D
              </Link>
              <Link className={link} to="/collaborate">
                Help build it
              </Link>
            </Ways>
          </Hero>

          <FeaturedAnimals />

          <Shot
            id="scale"
            title="Small next to the original"
            picture="scale"
            alt="The small robot, dark with metal legs, stands in front of a living Triceratops, which is many times larger."
          >
            <p>
              Our robot will be 1.2 m long. Triceratops was about 7 m. In the Playground, the reconstructed animal walks
              beside the simulated robot.
            </p>
            <Ways>
              <Link className={link} to={playgroundFor('triceratops')} target="_self">
                View in 3D
              </Link>
            </Ways>
            <Caption>Robot simulation. The next section shows our leg design.</Caption>
          </Shot>

          <Shot
            id="robot"
            title="Three motors in every leg"
            picture="leg"
            film="leg-together"
            night
            alt="Hind leg of the robot: silver plates, black motors, thick cables and a dark sole."
          >
            <p>The hind leg: aluminum plates, 3D-printed nylon and a soft sole. The front leg is not drawn yet.</p>
            <Numbers
              list={[
                ['About 200', 'parts in each hind leg'],
                ['12', 'motors in four legs'],
                ['20–21 kg', 'whole robot, calculated'],
              ]}
            />
            <Ways>
              <Link className={link} to="/robot">
                Explore the robot design
              </Link>
            </Ways>
            <Caption>An earlier design. The leg is a fifth lighter now, and nothing is built yet.</Caption>
          </Shot>

          <Shot
            id="next"
            title="Next: two motors on a test table"
            picture="rig"
            alt="Test table: a motor presses a lever against a force sensor behind a clear sheet, with a red stop button in front."
          >
            <p>
              We measure two, one after the other, before we buy more. Then comes the first hind leg. A first public
              demo could follow in 2028.
            </p>
            <Ways>
              <Link className={link} to="/timeline">
                Project timeline
              </Link>
              <Link className={link} to={BUILD_GUIDE}>
                Read the build guide<span className="sr-only"> (opens in new tab)</span>
              </Link>
            </Ways>
            <Caption>Design. Not a toy: motors like these can break fingers.</Caption>
          </Shot>

          <Shot
            id="join"
            title="Build it with us"
            picture="head"
            night
            alt="The robot’s head without its skin, tilted to one side: gray plates, small motors and two large orange eyes."
          >
            <p>
              Check a circuit board. Teach the simulated robot a better walk. Or tell us whether a tilted head looks
              curious.
            </p>
            <p>We are an open-source project. You don’t need a robot to help, and most tasks cost nothing.</p>
            <Ways>
              <Link className={button} to={HELP_WANTED}>
                Find tasks on GitHub<span className="sr-only"> (opens in new tab)</span>
              </Link>
              <Link className={link} to="/collaborate#contact">
                Contact the team
              </Link>
            </Ways>
            <Caption>Design of the head, still without its skin.</Caption>
          </Shot>
        </main>
      </Layout>
    </HtmlClassNameProvider>
  );
}
