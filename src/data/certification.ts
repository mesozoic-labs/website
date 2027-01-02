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
type Verdict = Exclude<keyof typeof labels, 'scripted' | 'training'>;
export type Evidence = {status: Verdict; note?: string; passingSeeds?: number; inconclusive?: boolean};
type Target = {model: Species; stage: SpeciesStage};
type Assessment = Target & {hubRevision: string | null; evidence: Evidence};
type TrainingAction = 'improve' | 'replicate' | 'train' | 'recertify';
export interface BehaviorRow extends Assessment {
  status: TrainingAction | 'certified' | 'preview' | 'blocked' | 'unknown';
  passingSeeds: number | null;
  action: TrainingAction | 'review' | null;
}

// A listed repository can lack a stage. Distinguish that from an unpublished
// repository (null) and an unavailable or inconsistent Hub response (undefined).
export type HubResult =
  | (Pick<Replay, 'plant' | 'verdict'> & {hubRevision: string; gateKind?: string})
  | {hubRevision: string; verdict?: undefined}
  | null
  | undefined;

export function hubId(model: Species) {
  return 'mesozoic-labs/' + model.species.replaceAll('_', '-') + '-' + model.embodiment + '-ppo';
}

export function hubSource({model, stage, hubRevision, evidence}: BehaviorRow) {
  if (!hubRevision) return null;
  const folder = evidence.status === 'missing' ? '' : '/' + stage.id;
  return 'https://huggingface.co/' + hubId(model) + '/tree/' + hubRevision + folder;
}

export function targets(models: Species[]) {
  return models.flatMap(model => model.stages.filter(stage => stage.deliverable).map(stage => ({model, stage})));
}

// A run may cover only part of a curriculum. Keep the strongest published
// evidence for this model and stage, without pooling seeds across runs.
const priority = ['missing', 'historical', 'unverified', 'uncertified', 'provisional', 'certified', 'replicated'];

// Only the land curriculum has a release endpoint. Swimmers publish the
// paired gate verdict in the catalog and have no land plant contract.
export function usesPublishedReplay(model: Species) {
  return model.workflow === 'curriculum' && model.embodiment === 'anatomical';
}

export function habitatFor(model: Species) {
  return model.workflow === 'swim' ? 'marine' : 'land';
}

function stageEvidence(model: Species, stage: SpeciesStage): Evidence {
  if (!stage.deliverable) return {status: 'missing'};
  let best: Verdict = 'missing';
  let seeds = 0;
  let retiredPass = false;
  for (const run of model.historicalResults) {
    const record = run.deliverables.find(row => row.stageId === stage.id);
    if (!record) continue;
    const test = run.stages.find(row => row.id === stage.id);
    const replicated = record.replicationCount > 1;
    // A screen, a pilot or a verdict for a different gate is never a
    // certificate, even if the policy passed every evaluation start.
    if (
      run.algorithm?.toLowerCase() !== 'ppo' ||
      run.backend !== 'stable-baselines3' ||
      record.runKind !== 'certify' ||
      record.pilot !== false ||
      record.certificationEligible !== true ||
      (record.provisional === true && (record.certificationStatus !== 'provisional' || record.replicated !== false)) ||
      (record.provisional === false && record.replicated !== replicated) ||
      record.recordedCertified !== record.certified ||
      record.panelPassed !== test?.passed ||
      record.certificationSeeds !== stage.certificationSeeds ||
      !stage.gateKind ||
      test?.gateKind !== stage.gateKind ||
      test.currentGateKind !== stage.gateKind ||
      record.gateKind !== stage.gateKind ||
      test.gateRetired !== false
    )
      continue;
    let status: Verdict = 'unverified';
    if (run.provenance.modelRevisionStatus !== 'current') {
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

export function catalogStatus(model: Species, stage: SpeciesStage): Evidence {
  if (model.workflow !== 'swim') return {status: 'unverified'};
  // The first verified seed supplies the next checkpoint. Further seeds
  // confirm replication. Never accept a disconnected child verdict.
  let parentId = stage.warmStartFrom;
  while (parentId) {
    const parent = model.stages.find(s => s.id === parentId);
    if (!parent || !qualifies(model, stageEvidence(model, parent))) return {status: 'missing'};
    parentId = parent.warmStartFrom;
  }
  return stageEvidence(model, stage);
}

function releaseEvidence({model, stage}: Target, release: HubResult): Evidence {
  if (release === undefined) return {status: 'unverified'};
  if (!release?.verdict) return {status: 'missing'};
  const {verdict, plant} = release;
  const current = model.model.plantContract;
  if (!current || !plant || verdict.status === 'unverified') return {status: 'unverified'};
  // A visual revision can change the rendering without changing the policy.
  const samePlant =
    plant.physics_revision === current.physics.revision &&
    plant.policy_interface_revision === current.policyInterface.revision;
  if (verdict.status === 'preview') return {status: samePlant ? 'preview' : 'unverified'};
  if (!('passingSeeds' in verdict) || !release.gateKind) return {status: 'unverified'};
  if (!samePlant || release.gateKind !== stage.gateKind) return {status: 'historical'};
  if (verdict.passingSeeds < stage.certificationSeeds) {
    return {status: 'provisional', passingSeeds: verdict.passingSeeds};
  }
  return verdict;
}

export function assess(target: Target, release: HubResult): Assessment {
  if (target.model.workflow === 'swim')
    return {...target, hubRevision: null, evidence: catalogStatus(target.model, target.stage)};
  return {...target, hubRevision: release?.hubRevision ?? null, evidence: releaseEvidence(target, release)};
}

function passed({status}: Evidence) {
  return status === 'certified' || status === 'replicated';
}

function qualifies(model: Species, evidence: Evidence) {
  return passed(evidence) || (model.workflow === 'swim' && evidence.status === 'provisional');
}

// Each land model uses one Hub commit. Swimming has a separate paired
// curriculum whose first passing seed can unlock the next stage.
export function behaviorRows(assessments: Assessment[]): BehaviorRow[] {
  return assessments.map(assessment => {
    const {model, stage, evidence, hubRevision} = assessment;
    const row = {...assessment, passingSeeds: evidence.passingSeeds ?? null};
    if (passed(evidence)) return {...row, status: 'certified', action: null};
    const parent = assessments.find(other => other.model === model && other.stage.id === stage.warmStartFrom);
    if (stage.warmStartFrom && (!parent || !qualifies(model, parent.evidence))) {
      return {...row, status: 'blocked', action: null};
    }
    const swimmer = model.workflow === 'swim';
    if (evidence.inconclusive || (!swimmer && (!hubRevision || (parent && parent.hubRevision !== hubRevision))))
      return {...row, status: 'unknown', action: null};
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
        if (parent || swimmer) return {...row, status: 'train', action: 'train'};
    }
    return {...row, status: 'unknown', action: null};
  });
}

export const schema = 'mesozoic-certification/v2';
export const source = {land: 'huggingface', marine: 'catalog'} as const;

// Return aggregate verdicts and immutable public revisions. Never return a run,
// checkpoint, seed ID, remote URL or free text from the publisher.
export function publicRow({model, stage, status, action, passingSeeds, hubRevision, evidence}: BehaviorRow) {
  return {
    species: model.species,
    habitat: habitatFor(model),
    source: source[habitatFor(model)],
    embodiment: model.embodiment,
    stage: stage.id,
    warmStartFrom: stage.warmStartFrom,
    requiredSeeds: stage.certificationSeeds,
    passingSeeds,
    hubRevision,
    verdict: evidence.status,
    status,
    action,
  };
}

type PublicRow = ReturnType<typeof publicRow>;

function readEvidence({verdict: status, passingSeeds, requiredSeeds, hubRevision}: PublicRow): Evidence | null {
  if (!hubRevision && status !== 'unverified' && status !== 'missing') return null;
  if (status === 'certified' || status === 'replicated' || status === 'provisional') {
    if (passingSeeds === null || !Number.isSafeInteger(passingSeeds) || passingSeeds < 1) return null;
    if ((status === 'provisional') !== passingSeeds < requiredSeeds) return null;
    if (status === 'certified' && passingSeeds !== 1) return null;
    if (status === 'replicated' && passingSeeds < 2) return null;
    const note = status === 'provisional' ? `${passingSeeds} of ${requiredSeeds} training seeds` : undefined;
    return {status, passingSeeds, note};
  }
  if (passingSeeds !== null || !['missing', 'unverified', 'preview', 'historical'].includes(status)) return null;
  return {status};
}

export function readStatus(input: unknown, models: Species[], commit: string) {
  // Reject mixed deployments, stale snapshots and partial or reordered rows.
  const data = input as {
    schema: string;
    source: typeof source;
    catalogCommit: string;
    checkedAt: string;
    unavailable: boolean;
    behaviors: PublicRow[];
  };
  const expected = targets(models);
  if (
    !data ||
    data.schema !== schema ||
    data.source?.land !== source.land ||
    data.source?.marine !== source.marine ||
    data.catalogCommit !== commit ||
    typeof data.unavailable !== 'boolean' ||
    !Array.isArray(data.behaviors) ||
    data.behaviors.length !== expected.length ||
    typeof data.checkedAt !== 'string' ||
    !(Math.abs(Date.now() - Date.parse(data.checkedAt)) < 86400000)
  )
    return null;
  const assessments: Assessment[] = [];
  const revisions = new Map<Species, string>();
  for (const [i, {model, stage}] of expected.entries()) {
    const row = data.behaviors[i];
    if (
      !row ||
      row.species !== model.species ||
      row.habitat !== habitatFor(model) ||
      row.source !== source[habitatFor(model)] ||
      row.embodiment !== model.embodiment ||
      row.stage !== stage.id ||
      row.requiredSeeds !== stage.certificationSeeds ||
      row.warmStartFrom !== stage.warmStartFrom
    )
      return null;
    // Marine results are pinned with the training catalog. The public
    // response cannot add a passing seed or change an eligible swim task.
    if (model.workflow === 'swim') {
      const local = assess({model, stage}, null);
      if (
        row.hubRevision !== null ||
        row.verdict !== local.evidence.status ||
        row.passingSeeds !== (local.evidence.passingSeeds ?? null)
      )
        return null;
      assessments.push(local);
      continue;
    }
    const {hubRevision} = row;
    if (hubRevision !== null) {
      if (typeof hubRevision !== 'string' || !/^[0-9a-f]{40}$/.test(hubRevision)) return null;
      if (revisions.has(model) && revisions.get(model) !== hubRevision) return null;
      revisions.set(model, hubRevision);
    }
    const evidence = readEvidence(row);
    if (!evidence) return null;
    assessments.push({model, stage, hubRevision, evidence});
  }
  // Recheck prerequisite and action decisions using the same rules as the Worker.
  const rows = behaviorRows(assessments);
  if (rows.some((row, i) => row.status !== data.behaviors[i].status || row.action !== data.behaviors[i].action))
    return null;
  return {rows, checkedAt: data.checkedAt, unavailable: data.unavailable};
}
