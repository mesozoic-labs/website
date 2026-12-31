import {createContext, useEffect, useId, useRef, useState, type ReactNode} from 'react';
import useIsomorphicLayoutEffect from '@docusaurus/useIsomorphicLayoutEffect';
import {useLocation} from '@docusaurus/router';
import styles from './replays.module.css';

const tabs = ['Overview', 'Behaviors'] as const;
type Tab = typeof tabs[number];

// The static page contains both panels for legacy links and visitors without scripts.
export const BehaviorsActive = createContext(false);

export function AnimalTabs({animal, behaviors, children}: {
  animal: string; behaviors: ReactNode; children: ReactNode;
}) {
  const id = useId();
  const [active, select] = useState<Tab>('Overview');
  const studies = useRef<HTMLDivElement>(null);
  const {hash} = useLocation();

  // Old study links (including the marine #replay heading) lead to the written
  // section. A URL cannot open a recording.
  useIsomorphicLayoutEffect(() => {
    if (!hash) return;
    const heading = document.getElementById(hash.slice(1));
    if (!heading) return;
    select(studies.current?.contains(heading) ? 'Behaviors' : 'Overview');
  }, [hash]);

  // A hidden heading has no position until its tab is visible.
  useEffect(() => {
    if (active !== 'Behaviors' || !hash) return;
    const heading = document.getElementById(hash.slice(1));
    if (heading && studies.current?.contains(heading)) heading.scrollIntoView({block: 'center'});
  }, [active, hash]);

  return (
    <>
      <div className={styles.tabs} role="tablist" aria-label={animal} onKeyDown={event => {
        const index = tabs.indexOf(active);
        let next: number;
        switch (event.key) {
          case 'ArrowRight': next = (index + 1) % tabs.length; break;
          case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
          case 'Home': next = 0; break;
          case 'End': next = tabs.length - 1; break;
          default: return;
        }
        event.preventDefault();
        select(tabs[next]);
        event.currentTarget.querySelectorAll('button')[next].focus();
      }}>
        {tabs.map(tab => (
          <button key={tab} type="button" role="tab" id={id + tab + '-tab'} aria-controls={id + tab}
            aria-selected={active === tab} tabIndex={active === tab ? 0 : -1} onClick={() => select(tab)}>
            {tab}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={id + 'Overview'} aria-labelledby={id + 'Overview-tab'} hidden={active !== 'Overview'}>
        {children}
      </div>
      {/* Remount the study panel to stop videos and close all recordings on exit. */}
      <div role="tabpanel" id={id + 'Behaviors'} aria-labelledby={id + 'Behaviors-tab'}
        key={active} ref={studies} hidden={active !== 'Behaviors'} className={styles.panel}>
        <BehaviorsActive.Provider value={active === 'Behaviors'}>{behaviors}</BehaviorsActive.Provider>
      </div>
    </>
  );
}
