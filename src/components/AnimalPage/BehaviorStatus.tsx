import {hubSource, labels, type BehaviorRow} from '../../data/certification';
import styles from './movement.module.css';
import replayStyles from './replays.module.css';

type StatusProps = {status: 'scripted' | 'training'} | {row: BehaviorRow | undefined};

export function BehaviorStatus(props: StatusProps) {
  const row = 'row' in props ? props.row : undefined;
  const loading = 'row' in props && !row;
  const status = 'status' in props ? props.status : (row?.evidence.status ?? 'unverified');
  const note =
    status === 'scripted'
      ? 'This movement follows a script. Only trained behaviors can earn certification.'
      : row?.evidence.note;
  const source = row && hubSource(row);
  const ready = row?.status === 'certified';
  return (
    <div className={styles.status} aria-busy={loading || undefined}>
      <span className={ready ? styles.ready : styles.preview} data-status={status}>
        {ready ? 'Ready' : 'Preview'}
      </span>
      <small>{loading ? 'Checking Hugging Face…' : labels[status]}</small>
      {note && <small>{note}</small>}
      {source && (
        <a
          className={replayStyles.hub}
          href={source}
          aria-label={'Hugging Face record for ' + row.model.name + ' · ' + row.stage.title}
        >
          Hugging Face record
        </a>
      )}
    </div>
  );
}
