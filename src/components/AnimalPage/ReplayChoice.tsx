import type {ReactNode} from 'react';
import styles from './replays.module.css';

/** Native disclosures keep each recording closed until the visitor picks it. */
export function ReplayChoice({title, subtitle, preview, children}: {
  title: string; subtitle: string; preview?: boolean; children: ReactNode;
}) {
  // React 18 forwards the native details group attribute but omits it from its types.
  const group = {name: 'animal-replay'};
  return (
    <details {...group} className={styles.choice} onToggle={event => {
      const choice = event.currentTarget;
      if (!choice.open) choice.querySelector('video')?.pause();
    }}>
      <summary>
        <svg aria-hidden="true" width="36" height="36" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="17" fill="var(--museum-orange)" stroke="#0b0c0d" />
          <path d="M14 11 25 18 14 25z" fill="#0b0c0d" />
        </svg>
        <span><strong>{title}</strong><small className={preview ? styles.warning : undefined}>{subtitle}</small></span>
        <span aria-hidden="true" className={styles.toggle} />
      </summary>
      {children}
    </details>
  );
}
