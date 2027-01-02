import type {Species, SpeciesStage} from './species';
import type {Replay} from '../components/AnimalPage/replays';

export const labels = {
  certified: 'Certified in simulation',
  replicated: 'Certified in simulation · replicated',
  preview: 'Published without certification',
  provisional: 'Provisional',
  missing: 'No certification on record',
  historical: 'Historical result only',
  unverified: 'Certification unverified',
  scripted: 'Scripted study',
  training: 'Training only',
};
type Verdict = Exclude<keyof typeof labels, 'scripted' | 'training'>;
export type Evidence = {status: Verdict; note?: string; passingSeeds?: number};
type Target = {model: Species; stage: SpeciesStage};
type Assessment = Target & {hubRevision: string | null; evidence: Evidence};
type TrainingAction = 'replicate' | 'train' | 'recertify';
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
  return {...target, hubRevision: release?.hubRevision ?? null, evidence: releaseEvidence(target, release)};
}

function passed({status}: Evidence) {
  return status === 'certified' || status === 'replicated';
}

// A missing result alone says nothing about work in progress. Offer the next
// stage only after its model has a certified parent at the same Hub commit.
export function behaviorRows(assessments: Assessment[]): BehaviorRow[] {
  return assessments.map(assessment => {
    const {model, stage, evidence, hubRevision} = assessment;
    const row = {...assessment, passingSeeds: evidence.passingSeeds ?? null};
    if (passed(evidence)) return {...row, status: 'certified', action: null};
    const parent = assessments.find(other => other.model === model && other.stage.id === stage.warmStartFrom);
    if (stage.warmStartFrom && (!parent || !passed(parent.evidence))) {
      return {...row, status: 'blocked', action: null};
    }
    if (!hubRevision || (parent && parent.hubRevision !== hubRevision))
      return {...row, status: 'unknown', action: null};
    switch (evidence.status) {
      case 'preview':
        return {...row, status: 'preview', action: 'review'};
      case 'provisional':
        return {...row, status: 'replicate', action: 'replicate'};
      case 'historical':
        return {...row, status: 'recertify', action: 'recertify'};
      case 'missing':
        if (parent) return {...row, status: 'train', action: 'train'};
    }
    return {...row, status: 'unknown', action: null};
  });
}

export const schema = 'mesozoic-certification/v2';
export const source = 'huggingface';

// Return aggregate verdicts and immutable public revisions. Never return a run,
// checkpoint, seed ID, remote URL or free text from the publisher.
export function publicRow({model, stage, status, action, passingSeeds, hubRevision, evidence}: BehaviorRow) {
  return {
    species: model.species,
    habitat: 'land',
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
    source: string;
    catalogCommit: string;
    checkedAt: string;
    unavailable: boolean;
    behaviors: PublicRow[];
  };
  const expected = targets(models);
  if (
    !data ||
    data.schema !== schema ||
    data.source !== source ||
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
      row.habitat !== 'land' ||
      row.embodiment !== model.embodiment ||
      row.stage !== stage.id ||
      row.requiredSeeds !== stage.certificationSeeds ||
      row.warmStartFrom !== stage.warmStartFrom
    )
      return null;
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
