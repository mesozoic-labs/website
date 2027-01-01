import type {Species, SpeciesStage} from '@site/src/data/species';
import type {Replay} from './replays';
import styles from './movement.module.css';

const labels = {
  certified: 'Certified in simulation',
  replicated: 'Certified in simulation · replicated',
  preview: 'Published without certification',
  provisional: 'Provisional',
  uncertified: 'Not certified',
  missing: 'No certification on record',
  historical: 'Historical result only',
  unverified: 'Certification unverified',
  scripted: 'Scripted study',
  training: 'Training only',
};
type Status = keyof typeof labels;

// A run may cover only part of a curriculum. Keep the strongest published
// evidence for this model and stage, without pooling seeds across runs.
const priority = ['missing', 'historical', 'unverified', 'uncertified', 'provisional', 'certified', 'replicated'];

function catalogStatus(model: Species, stage: SpeciesStage): {status: Status; note?: string} {
  if (!stage.deliverable) return {status: 'training'};
  let best: Status = 'missing';
  let seeds = 0;
  for (const run of model.historicalResults) {
    const record = run.deliverables.find(row => row.stageId === stage.id);
    if (!record) continue;
    const test = run.stages.find(row => row.id === stage.id);
    let status: Status = 'unverified';
    if (
      run.provenance.modelRevisionStatus !== 'current' ||
      test?.gateRetired ||
      !test?.currentGateKind ||
      record.gateKind !== test.currentGateKind
    ) {
      status = 'historical';
    } else if (run.provenance.verificationStatus === 'verified') {
      if (record.certificationStatus === 'uncertified') {
        status = 'uncertified';
      } else if (record.certified && test.passed === true) {
        if (record.provisional === true) {
          status = 'provisional';
        } else if (
          record.provisional === false &&
          record.replicationCount >= stage.certificationSeeds &&
          (record.certificationStatus === 'certified' || record.certificationStatus === 'replicated')
        ) {
          status = record.replicated ? 'replicated' : 'certified';
        }
      }
    }
    if (priority.indexOf(status) > priority.indexOf(best) || (status === best && record.replicationCount > seeds)) {
      best = status;
      seeds = record.replicationCount;
    }
  }
  return {
    status: best,
    note: best === 'provisional' ? `${seeds} of ${stage.certificationSeeds} training seeds` : undefined,
  };
}

function releaseStatus(model: Species, stage: SpeciesStage, release: Replay): {status: Status; note?: string} {
  const {verdict, plant} = release;
  if (!('passingSeeds' in verdict)) return verdict;
  const current = model.model.plantContract;
  // A visual revision can change the rendering without changing the policy.
  if (
    !plant ||
    plant.physics_revision !== current.physics.revision ||
    plant.policy_interface_revision !== current.policyInterface.revision
  ) {
    return {status: 'historical', note: 'Certified on a different plant'};
  }
  if (verdict.passingSeeds < stage.certificationSeeds) {
    return {status: 'provisional', note: `${verdict.passingSeeds} of ${stage.certificationSeeds} training seeds`};
  }
  return {status: verdict.status};
}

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
