import {parseReplay, type Replay} from '../src/components/AnimalPage/replays.ts';
import type {Species, SpeciesStage} from '../src/data/species.ts';

export type HubEvidence = Pick<Replay, 'verdict' | 'plant'> & {gateKind?: string};

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// The Hub keeps older seed files. Only the group selected in release.json counts.
function validSeeds(seeds: unknown, primary: unknown, count: number) {
  if (!record(seeds) || typeof primary !== 'number' || !Number.isSafeInteger(primary) || !Object.hasOwn(seeds, primary))
    return false;
  const entries = Object.entries(seeds);
  return (
    entries.length === count &&
    new Set(Object.values(seeds)).size === count &&
    entries.every(
      ([seed, run]) =>
        /^(0|[1-9]\d*)$/.test(seed) &&
        Number.isSafeInteger(Number(seed)) &&
        typeof run === 'string' &&
        run !== 'auto' &&
        /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,249}$/.test(run),
    )
  );
}

/** Both files must come from the same Hub revision. Never return run IDs, seed IDs or replay text. */
export function hubEvidence(
  model: Species,
  stage: SpeciesStage,
  group: unknown,
  replay: unknown,
): HubEvidence | undefined {
  if (!record(replay) || !stage.deliverable) return;
  const parsed = parseReplay(model.species, model.embodiment, stage.id, replay);
  if (!parsed?.plant || replay.certified !== undefined || replay.provisional !== undefined) return;
  const {plant, verdict} = parsed;
  if (verdict.status === 'preview' && group === undefined && replay.certification === undefined)
    return {plant, verdict};
  if (
    !('passingSeeds' in verdict) ||
    !record(replay.certification) ||
    !record(group) ||
    group.schema !== 'mesozoic.hub-seeds/v1' ||
    group.species !== model.species ||
    group.embodiment !== model.embodiment ||
    group.algorithm !== 'PPO' ||
    group.behavior !== stage.id ||
    group.status !== verdict.status ||
    group.provisional !== undefined ||
    group.certified !== undefined ||
    group.reconstruction !== undefined ||
    group.required_seeds !== replay.certification.required_seeds ||
    typeof group.gate_kind !== 'string' ||
    !/^[a-z][a-z0-9_]*\/v[1-9]\d*$/.test(group.gate_kind) ||
    !validSeeds(group.seeds, group.default_seed, verdict.passingSeeds)
  )
    return;
  return {plant, verdict, gateKind: group.gate_kind};
}
