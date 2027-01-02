import {useContext, useEffect, useId, useState} from 'react';
import {huggingFaceRepository} from '@site/src/data/animals';
import type {Species, SpeciesStage} from '@site/src/data/species';
import {usesPublishedReplay} from '../../data/certification';
import {BehaviorsActive} from './AnimalTabs';
import {StudyRecording} from './MovementStudy';
import {ReplayChoice} from './ReplayChoice';
import {loadReplay, type Replay} from './replays';
import styles from './replays.module.css';

// The badge and the player must use the same snapshot of latest.json.
// AnimalTabs remounts this panel on every visit and model change.
export function usePublishedReplay(model: Species, stage: SpeciesStage) {
  const enabled = useContext(BehaviorsActive) && usesPublishedReplay(model) && stage.deliverable;
  const [release, setRelease] = useState<Replay | null>();

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      controller.abort();
      setRelease(null);
    }, 8000);
    loadReplay(model.species, model.embodiment, stage.id, controller.signal).then(replay => {
      window.clearTimeout(timeout);
      if (!controller.signal.aborted) setRelease(replay);
    });
    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [enabled, model.species, model.embodiment, stage.id]);

  return enabled ? release : null;
}

export function PublishedReplay({
  model,
  stage,
  context,
  release,
}: {
  model: Species;
  stage: SpeciesStage;
  context: string;
  release: Replay;
}) {
  const descriptionId = useId();
  const [view, setView] = useState<'clean' | 'dashboard'>('clean');
  const src = release[view];
  const folder = huggingFaceRepository(model.species) + '/tree/main/' + stage.id;
  return (
    <ReplayChoice
      title="Watch replay"
      context={context}
      subtitle="Trained behavior · Published PPO · Clean and dashboard"
      current={model.model.plantContract}
      recorded={release.plant}
    >
      {() => (
        <>
          <div className={styles.views} role="group" aria-label={'Replay view for ' + context}>
            <button type="button" aria-pressed={view === 'clean'} onClick={() => setView('clean')}>
              Clean<span className="sr-only"> view for {context}</span>
            </button>
            <button type="button" aria-pressed={view === 'dashboard'} onClick={() => setView('dashboard')}>
              Dashboard<span className="sr-only"> view for {context}</span>
            </button>
          </div>
          <p id={descriptionId}>
            {release.description ?? 'A written description of this episode is unavailable.'}
            {view === 'dashboard' &&
              ' ' + (release.dashboardSummary ?? 'There is no text summary of the dashboard readings.')}
          </p>
          <StudyRecording
            key={src}
            descriptionId={descriptionId}
            recording={{
              src,
              poster: release.poster,
              label: `${model.name} · ${stage.title} · ${view} replay (silent video)`,
              caption:
                view === 'clean' ? 'One episode without overlays' : 'The same episode with recorded simulation data',
              source: src,
            }}
          />
          <a className={styles.hub} href={folder}>
            {stage.title} on Hugging Face<span className="sr-only"> for {model.name}</span>
          </a>
        </>
      )}
    </ReplayChoice>
  );
}
