import type {ReactNode} from 'react';
import Link from '@docusaurus/Link';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import styles from './styles.module.css';

interface TrialProps {
  slug: string;
  id?: string;
  heading: string;
  tools?: ReactNode;
  player: ReactNode;
  label: string;
  description: ReactNode;
  descriptionId?: string;
  caption?: ReactNode;
  guide: string;
  guideLabel: string;
  code: string;
  codeLabel?: string;
  recording: string;
  recordingLabel?: ReactNode;
}

// The experiment and player can change without moving the controls or sources.
// Keep the heading anchor stable for links from fossil records and older guides.
export function Trial({
  slug,
  id = 'simulation',
  heading,
  tools,
  player,
  label,
  description,
  descriptionId,
  caption,
  guide,
  guideLabel,
  code,
  codeLabel = 'View code on GitHub',
  recording,
  recordingLabel = 'Original recording',
}: TrialProps) {
  useBrokenLinks().collectAnchor(id);
  return (
    <section className={styles.clipStudy} data-simulation={slug} aria-labelledby={id}>
      <h2 className={styles.trialHeading} id={id}>
        {heading}
      </h2>
      <div className={styles.clipPair}>
        {player}
        <div>
          {tools}
          <p className={styles.clipLabel}>{label}</p>
          <p id={descriptionId}>{description}</p>
          {caption && <p className={styles.meta}>{caption}</p>}
          <div className={styles.clipActions}>
            <Link to={guide}>{guideLabel}</Link>
            <a href={code}>{codeLabel}</a>
          </div>
        </div>
      </div>
      <div className={styles.caption}>
        <span>
          Mesozoic Labs · <a href="/licenses/animal-media.txt">Credits and licenses</a>
        </span>
        <a href={recording}>{recordingLabel}</a>
      </div>
    </section>
  );
}

type Readings = [string, string][];

export function Measurements({values}: {values: Readings}) {
  return (
    <dl className={styles.readings}>
      {values.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

interface TrialResultsProps {
  id?: string;
  source: string;
  values: Readings;
  children?: ReactNode;
}

export function TrialResults({id = 'measurements', source, values, children}: TrialResultsProps) {
  useBrokenLinks().collectAnchor(id);
  return (
    <section className={styles.trialResults} aria-labelledby={id}>
      <div className={styles.sectionHead}>
        <h2 id={id} tabIndex={-1}>
          Trial measurements
        </h2>
        <Link to={source}>
          Source<span className="sr-only"> of trial measurements</span>
        </Link>
      </div>
      <Measurements values={values} />
      {children}
    </section>
  );
}
