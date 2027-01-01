import {createContext, useEffect, useId, useRef, useState, type ReactNode} from 'react';
import useIsomorphicLayoutEffect from '@docusaurus/useIsomorphicLayoutEffect';
import Link from '@docusaurus/Link';
import {useLocation} from '@docusaurus/router';
import styles from './replays.module.css';

const tabs = ['Overview', 'Behaviors'] as const;
type Tab = (typeof tabs)[number];

// The static page contains both panels for legacy links and visitors without scripts.
export const BehaviorsActive = createContext(false);

export function AnimalTabs({
  animal,
  behaviors,
  children,
  robotDesign,
  record,
}: {
  record?: string;
  robotDesign?: boolean;
  animal: string;
  behaviors: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const [active, select] = useState<Tab>('Overview');
  const studies = useRef<HTMLDivElement>(null);
  const location = useLocation();

  function choose(tab: Tab) {
    if (tab === active) return;
    // Remember this visit only. A router navigation would scroll to the top
    // and record another page view. Drop any anchor from the previous panel.
    window.history.replaceState({...window.history.state, animalTab: tab}, '', location.pathname + location.search);
    select(tab);
  }

  // Old study links (including the marine #replay heading) lead to the written
  // section. A URL cannot open a recording.
  useIsomorphicLayoutEffect(() => {
    const {hash} = window.location;
    const heading = hash && document.getElementById(hash.slice(1));
    const showStudies = heading ? studies.current?.contains(heading) : window.history.state?.animalTab === 'Behaviors';
    select(showStudies ? 'Behaviors' : 'Overview');
  }, [location]);

  // A hidden heading has no position until its tab is visible.
  useEffect(() => {
    const {hash} = window.location;
    if (active !== 'Behaviors' || !hash) return;
    const heading = document.getElementById(hash.slice(1));
    if (!heading || !studies.current?.contains(heading)) return;
    if (heading.matches('h2, h3')) {
      heading.tabIndex = -1;
      heading.focus({preventScroll: true});
    }
    heading.scrollIntoView({block: 'center'});
  }, [active, location]);

  return (
    <>
      <div className={styles.sections}>
        <div
          className={styles.tabs}
          role="tablist"
          aria-label={animal}
          onKeyDown={event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            const index = tabs.indexOf(active);
            let next: number;
            switch (event.key) {
              case 'ArrowRight':
                next = (index + 1) % tabs.length;
                break;
              case 'ArrowLeft':
                next = (index + tabs.length - 1) % tabs.length;
                break;
              case 'Home':
                next = 0;
                break;
              case 'End':
                next = tabs.length - 1;
                break;
              default:
                return;
            }
            event.preventDefault();
            choose(tabs[next]);
            event.currentTarget.querySelectorAll('button')[next].focus();
          }}
        >
          {tabs.map(tab => (
            <button
              key={tab}
              type="button"
              role="tab"
              id={id + tab + '-tab'}
              aria-controls={id + tab}
              aria-selected={active === tab}
              tabIndex={active === tab ? 0 : -1}
              onClick={() => choose(tab)}
            >
              {tab === 'Behaviors' ? 'Movement tests' : tab}
            </button>
          ))}
        </div>
        {record && <Link to={record}>Fossil record</Link>}
        {robotDesign && (
          <Link aria-label="Robot Design" to="#robot-heading" onClick={() => choose('Overview')}>
            <span className={styles.robotPrefix}>Robot&nbsp;</span>Design
          </Link>
        )}
      </div>
      <div role="tabpanel" id={id + 'Overview'} aria-labelledby={id + 'Overview-tab'} hidden={active !== 'Overview'}>
        {children}
      </div>
      {/* Remount the study panel to stop videos and close all recordings on exit. */}
      <div
        role="tabpanel"
        id={id + 'Behaviors'}
        aria-labelledby={id + 'Behaviors-tab'}
        key={active}
        ref={studies}
        hidden={active !== 'Behaviors'}
        className={styles.panel}
      >
        <BehaviorsActive.Provider value={active === 'Behaviors'}>{behaviors}</BehaviorsActive.Provider>
      </div>
    </>
  );
}
