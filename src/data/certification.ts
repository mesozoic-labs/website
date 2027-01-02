import type {Species, SpeciesStage} from './species';
import type {Replay} from '../components/AnimalPage/replays';

export const labels = {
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
type Evidence = {status: Status; note?: string; passingSeeds?: number; inconclusive?: boolean};

// A run may cover only part of a curriculum. Keep the strongest published
// evidence for this model and stage, without pooling seeds across runs.
const priority = ['missing', 'historical', 'unverified', 'uncertified', 'provisional', 'certified', 'replicated'];

export function catalogStatus(model: Species, stage: SpeciesStage): Evidence {
  if (!stage.deliverable) return {status: 'training'};
  let best: Status = 'missing';
  let seeds = 0;
  let retiredPass = false;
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
      if (run.provenance.verificationStatus === 'verified' && record.certified && test?.passed === true) {
        retiredPass = true;
      }
    } else if (run.provenance.verificationStatus === 'verified') {
      if (record.certificationStatus === 'uncertified' && test.passed === false && !record.certified) {
        status = 'uncertified';
      } else if (
        record.certified &&
        test.passed === true &&
        Number.isSafeInteger(record.replicationCount) &&
        record.replicationCount > 0
      ) {
        if (record.provisional === true && record.replicationCount < stage.certificationSeeds) {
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
    inconclusive: best === 'historical' && !retiredPass,
    passingSeeds: ['certified', 'replicated', 'provisional'].includes(best) ? seeds : undefined,
    note: best === 'provisional' ? `${seeds} of ${stage.certificationSeeds} training seeds` : undefined,
  };
}

export function releaseStatus(model: Species, stage: SpeciesStage, release: Replay): Evidence {
  const {verdict, plant} = release;
  if (verdict.status === 'unverified') return verdict;
  const current = model.model.plantContract;
  if (!current) return {status: 'unverified'};
  // A visual revision can change the rendering without changing the policy.
  if (
    !plant ||
    plant.physics_revision !== current.physics.revision ||
    plant.policy_interface_revision !== current.policyInterface.revision
  ) {
    if (verdict.status === 'preview') return {...verdict, inconclusive: true};
    return {status: 'historical', note: 'Certified on a different plant'};
  }
  if (!('passingSeeds' in verdict)) return verdict;
  if (verdict.passingSeeds < stage.certificationSeeds) {
    return {
      status: 'provisional',
      passingSeeds: verdict.passingSeeds,
      note: `${verdict.passingSeeds} of ${stage.certificationSeeds} training seeds`,
    };
  }
  return verdict;
}

type TrainingAction = 'replicate' | 'train' | 'improve' | 'recertify';
export interface BehaviorRow {
  model: Species;
  stage: SpeciesStage;
  status: TrainingAction | 'certified' | 'preview' | 'blocked' | 'unknown';
  passingSeeds: number | null;
  action: TrainingAction | 'review' | null;
}

export function targets(models: Species[]) {
  return models.flatMap(model => model.stages.filter(stage => stage.deliverable).map(stage => ({model, stage})));
}

type Target = Pick<BehaviorRow, 'model' | 'stage'>;
type Assessment = Target & {evidence: Evidence; unavailable: boolean};

export function assess({model, stage}: Target, release: Replay | null | undefined): Assessment {
  const evidence = release ? releaseStatus(model, stage, release) : catalogStatus(model, stage);
  return {model, stage, evidence, unavailable: release === undefined};
}

function passed({status}: Evidence) {
  return status === 'certified' || status === 'replicated';
}

// A missing result alone says nothing about work in progress. Offer the next
// stage only after its model has a certified parent, never on a failed lookup.
export function behaviorRows(assessments: Assessment[]): BehaviorRow[] {
  return assessments.map(({model, stage, evidence, unavailable}) => {
    const row = {model, stage, passingSeeds: evidence.passingSeeds ?? null};
    if (passed(evidence)) return {...row, status: 'certified', action: null};
    const parent = assessments.find(other => other.model === model && other.stage.id === stage.warmStartFrom);
    if (stage.warmStartFrom && (!parent || !passed(parent.evidence))) {
      return {...row, status: 'blocked', action: null};
    }
    if (unavailable || parent?.unavailable || evidence.inconclusive) return {...row, status: 'unknown', action: null};
    switch (evidence.status) {
      case 'preview':
        return {...row, status: 'preview', action: 'review'};
      case 'provisional':
        return {...row, status: 'replicate', action: 'replicate'};
      case 'historical':
        return {...row, status: 'recertify', action: 'recertify'};
      case 'uncertified':
        return {...row, status: 'improve', action: 'improve'};
      case 'missing':
        if (parent) return {...row, status: 'train', action: 'train'};
    }
    return {...row, status: 'unknown', action: null};
  });
}

export const schema = 'mesozoic-certification/v1';

// Only public identifiers and aggregate results cross the wire, never a run,
// checkpoint, seed ID, release URL or free text from the publisher.
export function publicRow({model, stage, status, action, passingSeeds}: BehaviorRow) {
  return {
    species: model.species,
    habitat: 'land',
    embodiment: model.embodiment,
    stage: stage.id,
    warmStartFrom: stage.warmStartFrom,
    requiredSeeds: stage.certificationSeeds,
    passingSeeds,
    status,
    action,
  };
}

const actions = {
  certified: null,
  unknown: null,
  blocked: null,
  preview: 'review',
  train: 'train',
  improve: 'improve',
  recertify: 'recertify',
  replicate: 'replicate',
} as const;

export function readStatus(input: unknown, models: Species[], commit: string) {
  // Reject mixed deployments, stale snapshots and partial or reordered rows.
  const data = input as {
    schema: string;
    catalogCommit: string;
    checkedAt: string;
    unavailable: boolean;
    behaviors: ReturnType<typeof publicRow>[];
  };
  const expected = targets(models);
  if (
    !data ||
    data.schema !== schema ||
    data.catalogCommit !== commit ||
    typeof data.unavailable !== 'boolean' ||
    !Array.isArray(data.behaviors) ||
    data.behaviors.length !== expected.length ||
    typeof data.checkedAt !== 'string' ||
    !(Math.abs(Date.now() - Date.parse(data.checkedAt)) < 86400000)
  )
    return null;
  const rows: BehaviorRow[] = [];
  for (const [i, {model, stage}] of expected.entries()) {
    const row = data.behaviors[i];
    if (
      !row ||
      row.species !== model.species ||
      row.habitat !== 'land' ||
      row.embodiment !== model.embodiment ||
      row.stage !== stage.id ||
      row.requiredSeeds !== stage.certificationSeeds ||
      row.warmStartFrom !== stage.warmStartFrom ||
      typeof row.status !== 'string' ||
      !Object.hasOwn(actions, row.status) ||
      row.action !== actions[row.status]
    )
      return null;
    const {status, action, passingSeeds} = row;
    if (passingSeeds !== null && (!Number.isSafeInteger(passingSeeds) || passingSeeds < 1)) return null;
    if ((status === 'certified') !== (passingSeeds !== null && passingSeeds >= stage.certificationSeeds)) return null;
    if (status === 'replicate' && passingSeeds === null) return null;
    rows.push({model, stage, status, action, passingSeeds});
  }
  for (const {model, stage, status, action} of rows) {
    if (status === 'train' && !stage.warmStartFrom) return null;
    if (
      action &&
      stage.warmStartFrom &&
      !rows.some(
        parent => parent.model === model && parent.stage.id === stage.warmStartFrom && parent.status === 'certified',
      )
    )
      return null;
  }
  return {rows, checkedAt: data.checkedAt, unavailable: data.unavailable};
}
