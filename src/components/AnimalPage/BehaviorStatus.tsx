import type {Species, SpeciesStage} from '@site/src/data/species';
import type {Replay} from './replays';
import {catalogStatus, releaseStatus, labels} from '../../data/certification';
import styles from './movement.module.css';

type StatusProps = {status: 'scripted'} | {model: Species; stage: SpeciesStage; release: Replay | null | undefined};

export function BehaviorStatus(props: StatusProps) {
  if ('model' in props && props.release === undefined) {
    return (
      <div className={styles.status} aria-busy="true">
        <small>Checking release…</small>
      </div>
    );
  }
  const {status, note} =
    'status' in props
      ? {status: props.status, note: 'This movement follows a script. Only trained behaviors can earn certification.'}
      : props.release
        ? releaseStatus(props.model, props.stage, props.release)
        : catalogStatus(props.model, props.stage);
  const ready = status === 'certified' || status === 'replicated';
  return (
    <div className={styles.status}>
      <span className={ready ? styles.ready : styles.preview} data-status={status}>
        {ready ? 'Ready' : 'Preview'}
      </span>
      <small>{labels[status]}</small>
      {note && <small>{note}</small>}
    </div>
  );
}
