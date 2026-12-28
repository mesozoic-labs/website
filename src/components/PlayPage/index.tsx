import Head from '@docusaurus/Head';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import {BuildLinks} from '@site/src/components/BuildsPage/links';
import {ShareImage} from '@site/src/components/SharePreview';
import BalancePanel from './BalancePanel';
import {useQuestions} from './links';
import PushPanel from './PushPanel';
import styles from './styles.module.css';
import type {Exhibit} from './types';

const PANELS = {balance: BalancePanel, push: PushPanel};

/** One question to play with, for each folder in static/exhibits. */
export default function PlayPage({exhibit}: {exhibit: Exhibit}) {
  const {siteConfig: {url}} = useDocusaurusContext(), questions = useQuestions();
  const {id, question, summary, sure, credits, page, after} = exhibit, Panel = PANELS[exhibit.toy];
  const next = questions[questions.findIndex(other => other.id === id) + 1];
  return (
    <Layout title={question} description={summary}>
      <ShareImage image={`/exhibits/${id}/share.jpg`} alt={exhibit.picture} />
      {/* The first question also opens at /play. Search engines should list only one of the two addresses. */}
      <Head><link rel="canonical" href={`${url}/play/${id}`} /></Head>
      <main className={styles.page}>
        <div className={styles.exhibit}>
          <nav className={styles.questions} aria-label="Questions">
            {questions.map(other => <Link key={other.id} to={`/play/${other.id}`} aria-current={other.id === id ? 'page' : undefined}>{other.name}</Link>)}
          </nav>
          <Panel key={id} exhibit={exhibit} />
        </div>
        <div className={styles.more}>
          {next && (
            <section aria-labelledby="next">
              <h2 id="next">Next question</h2>
              {after && <p>{after}</p>}
              <p><Link className={styles.next} to={`/play/${next.id}`}>{next.question}</Link></p>
            </section>
          )}
          <section aria-labelledby="sure">
            <h2 id="sure">How sure are we?</h2>
            {sure.map(({text, source, link}) => <p key={text}>{text}{link && <> <a href={link}>{source}</a></>}</p>)}
            {page && <p><Link to={page}>Read more on its own page</Link></p>}
          </section>
          <section aria-labelledby="follow">
            <h2 id="follow">Follow the build</h2>
            <p>We’re building a real Triceratops robot, 60 cm tall. So far it exists only as a design and a simulation. The next step is a test of two motors on a table. <Link to="/timeline">See what’s planned</Link> or <Link to="/#join">help build it</Link>.</p>
            <p><BuildLinks toy={id} /></p>
            <p>We’ll write about it in <Link to="/blog">our blog</Link>. To hear of new posts, add mesozoiclabs.com/blog/rss.xml to a feed reader, an app that shows them to you.</p>
            <p>Do you teach, or work in a museum? <Link to="/collaborate">Tell us what would help you</Link>.</p>
          </section>
        </div>
        <footer className={styles.credits}>
          {credits.map(({text, source, link}) => <p key={text}>{text} <a href={link}>{source}</a></p>)}
          <p>3D files packed with meshoptimizer by Arseny Kapoulkine. <a href="/licenses/meshoptimizer.txt">MIT license</a></p>
        </footer>
      </main>
    </Layout>
  );
}
