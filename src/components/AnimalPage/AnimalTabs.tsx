import {useId, useRef, useState, type ReactNode} from 'react';
import styles from './replays.module.css';

/** Replay choice is local to this animal. Every profile opens on the overview. */
export function AnimalTabs({animal, replays, children}: {
  animal: string; replays?: ReactNode[]; children: ReactNode;
}) {
  const id = useId();
  const [showReplays, select] = useState(false);
  const overviewTab = useRef<HTMLButtonElement>(null);
  const replaysTab = useRef<HTMLButtonElement>(null);
  if (!replays?.length) return <>{children}</>;

  return (
    <>
      <div className={styles.tabs} role="tablist" aria-label={animal} onKeyDown={event => {
        if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'End' || (event.key !== 'Home' && !showReplays);
        select(next);
        (next ? replaysTab : overviewTab).current?.focus();
      }}>
        <button type="button" role="tab" ref={overviewTab} id={id + '-overview-tab'} aria-controls={id + '-overview'}
          aria-selected={!showReplays} tabIndex={showReplays ? -1 : 0} onClick={() => select(false)}>
          Overview
        </button>
        <button type="button" role="tab" ref={replaysTab} id={id + '-replays-tab'} aria-controls={id + '-replays'}
          aria-selected={showReplays} tabIndex={showReplays ? 0 : -1} onClick={() => select(true)}>
          Replays <span>{replays.length}</span>
        </button>
      </div>
      <div role="tabpanel" id={id + '-overview'} aria-labelledby={id + '-overview-tab'} hidden={showReplays}>
        {children}
      </div>
      {/* Remount the choices when leaving the tab so videos stop and all choices close. */}
      <div role="tabpanel" id={id + '-replays'} aria-labelledby={id + '-replays-tab'}
        hidden={!showReplays} className={styles.panel} key={showReplays ? 'visible' : 'hidden'}>
        <h2>Choose a replay</h2>
        {replays}
      </div>
    </>
  );
}
