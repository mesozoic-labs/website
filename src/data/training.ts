// Validate the same training contract before importing a catalog and before rendering it.
interface TrainingConfig {
  workflow: string;
  model: {plant_contract: unknown};
  stages: Array<{
    id: string;
    position: number;
    warm_start_from: string | null;
    deliverable: boolean;
    certification_seeds: number;
    advancement_gate: Record<string, unknown>;
  }>;
  screen_budgets: Partial<Record<string, number>>;
}

export function validateTraining(
  row: TrainingConfig,
  allowLegacy = false,
): asserts row is TrainingConfig & {screen_budgets: Record<string, number>} {
  const {workflow, stages, screen_budgets: budgets} = row;
  if (!Array.isArray(stages)) throw new Error('Missing model stages in the species catalog.');
  if (!['curriculum', 'swim', 'walk', 'glide'].includes(workflow)) {
    throw new Error(`Unsupported training workflow: ${workflow}`);
  }
  const land = workflow === 'curriculum';
  // Early schema 7 pins offered swimming screens alone.
  const swimming = workflow === 'swim' && !(allowLegacy && !stages.length);
  const hasStages = stages.length > 0;
  if ((land || swimming) !== hasStages) throw new Error(`Stages disagree with the ${workflow} workflow.`);
  if (
    !budgets ||
    typeof budgets !== 'object' ||
    Array.isArray(budgets) ||
    (Object.keys(budgets).length === 0) !== land ||
    Object.entries(budgets).some(([id, steps]) => !id.trim() || !Number.isSafeInteger(steps) || !steps || steps < 1)
  )
    throw new Error(`Invalid screen budgets for the ${workflow} workflow.`);
  const plant = row.model?.plant_contract;
  if (land ? !plant : plant !== null) throw new Error(`Invalid plant contract for the ${workflow} workflow.`);
  if (!swimming) return;

  // The catalog owns the order. A screen is available for each stage, but
  // only its paired certification gate can unlock the next stage.
  const remaining = new Set(Object.keys(budgets));
  for (const [i, stage] of stages.entries()) {
    if (
      !remaining.delete(stage.id) ||
      stage.position !== i + 1 ||
      stage.warm_start_from !== (i ? stages[i - 1].id : null) ||
      stage.deliverable !== true ||
      !Number.isSafeInteger(stage.certification_seeds) ||
      stage.certification_seeds < 1 ||
      stage.advancement_gate?.gate_kind !== 'swim_paired_v1' ||
      stage.advancement_gate.swim_behavior !== stage.id
    )
      throw new Error('Invalid swimming curriculum.');
  }
  if (remaining.size) throw new Error('Incomplete swimming curriculum.');
}
