import {useEffect, useId, useState, type ReactNode} from 'react';
import {huggingFaceRepository} from '@site/src/data/animals';
import type {Species, SpeciesStage} from '@site/src/data/species';
import {StudyRecording} from './MovementStudy';
import {ReplayChoice} from './ReplayChoice';
import {loadReplay, type Replay} from './replays';
import styles from './replays.module.css';

export function PublishedReplay({
  model,
  stage,
  context,
  fallback,
}: {
  model: Species;
  stage: SpeciesStage;
  context: string;
  fallback: ReactNode;
}) {
  const descriptionId = useId();
  const [release, setRelease] = useState<Replay | null>();
  const [view, setView] = useState<'clean' | 'dashboard'>('clean');

  useEffect(() => {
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
  }, [model.species, model.embodiment, stage.id]);

  if (release === undefined) return fallback && <small className={styles.pending}>Checking for a replay…</small>;
  if (!release) return fallback;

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
