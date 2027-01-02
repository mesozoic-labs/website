import {useState, type ReactNode} from 'react';
import type {PlantContract, RecordedPlant} from '@site/src/data/species';
import styles from './replays.module.css';

function revisions(plant: RecordedPlant) {
  return [
    'Physics r' + plant.physics_revision,
    plant.policy_interface_revision && 'Policy interface r' + plant.policy_interface_revision,
    plant.visual_revision && 'Visual r' + plant.visual_revision,
  ]
    .filter(Boolean)
    .join(' · ');
}

export function CurrentPlant({plant}: {plant?: PlantContract | null}) {
  return (
    <p className={styles.plant}>
      <strong>Current plant</strong>{' '}
      {plant
        ? revisions({
            physics_revision: plant.physics.revision,
            policy_interface_revision: plant.policyInterface.revision,
            visual_revision: plant.visual.revision,
          })
        : 'No numbered revision for this study'}
    </p>
  );
}

/** Native disclosures keep each recording closed until the visitor picks it. */
export function ReplayChoice({
  title,
  context,
  subtitle,
  preview,
  recorded,
  current,
  fromCommit,
  children,
}: {
  title: string;
  context?: string;
  subtitle: string;
  preview?: boolean;
  children: ReactNode | (() => ReactNode);
  recorded?: RecordedPlant;
  current?: PlantContract | null;
  fromCommit?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // A visual-only revision does not retire a policy. Never fill gaps in a
  // recording's identity with values from the current catalog.
  const older =
    recorded &&
    current &&
    (recorded.physics_revision < current.physics.revision ||
      (recorded.policy_interface_revision !== undefined &&
        recorded.policy_interface_revision < current.policyInterface.revision));
  // React 18 forwards the native details group attribute but omits it from its types.
  const group = {name: 'animal-replay'};
  return (
    <details
      {...group}
      className={styles.choice}
      onToggle={event => {
        const choice = event.currentTarget;
        if (typeof children === 'function') setOpen(choice.open);
        if (!choice.open) choice.querySelector('video')?.pause();
      }}
    >
      <summary>
        <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="17" fill="var(--museum-orange)" stroke="#0b0c0d" />
          <path d="M14 11 25 18 14 25z" fill="#0b0c0d" />
        </svg>
        <span>
          <strong>
            {title}
            {context && <span className="sr-only"> for {context}</span>}
          </strong>
          <small className={preview ? styles.warning : undefined}>{subtitle}</small>
          <small className={styles.version}>
            {older && <b>Older plant · </b>}
            {recorded ? (fromCommit ? 'Recorded commit · ' : '') + revisions(recorded) : 'Plant revision unknown'}
          </small>
        </span>
        <span aria-hidden="true" className={styles.toggle} />
      </summary>
      {/* Remote players fetch posters even with preload="none". Mount them only on demand. */}
      {typeof children === 'function' ? open && children() : children}
    </details>
  );
}
