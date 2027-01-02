import Link from '@docusaurus/Link';
import React from 'react';
import {catalogStatus, labels} from '../../data/certification';
import {
  backendLabel,
  successMetricForBackend,
  type HeadlineMetric,
  type PublishedResult,
  type ResultDeliverable,
  type ResultStage,
  type Species,
  type SpeciesStage,
} from '@site/src/data/species';

function formatMillions(value: number): string {
  return `${(value / 1_000_000).toLocaleString(undefined, {maximumFractionDigits: 1})}M`;
}

function formatNumber(value: number | null, digits = 2): string {
  return value === null ? '—' : value.toFixed(digits);
}

function formatPercent(value: number | null): string {
  return value === null ? '—' : `${(value * 100).toFixed(1)}%`;
}

function formatCourse(stage: ResultStage): string {
  const starts = stage.courseEligibleStarts;
  const rate = formatPercent(stage.successRate);
  if (starts === null) return stage.successRate === null ? '—' : `legacy ${rate} (eligibility unrecorded)`;
  if (starts === 0) return '— (0 eligible starts)';
  return `${stage.courseCompletions}/${starts} (${rate})`;
}

function resultLabel(result: PublishedResult): string {
  return `${result.algorithm} · ${backendLabel(result.backend)} · ${result.date}`;
}

function provenanceLabel(result: PublishedResult): string {
  const model = result.provenance.modelRevisionStatus === 'historical' ? 'Historical model' : 'Current model';
  const verification = result.provenance.verificationStatus === 'verified' ? 'verified' : 'unverified';
  const episodes =
    result.provenance.evaluationEpisodes === null
      ? 'evaluation episode count not recorded'
      : `${result.provenance.evaluationEpisodes} evaluation episodes`;
  const backend =
    result.backendVersion === null
      ? `${backendLabel(result.backend)} (version not recorded)`
      : `${backendLabel(result.backend)} ${result.backendVersion}`;
  return `${model} · ${verification} · ${episodes} · ${backend}`;
}

function formatVerdict(stage: ResultStage): string {
  // A verdict earned under a gate the species no longer declares -- or under
  // no recorded gate, which every pre-provenance summary is -- reads as a
  // pass/fail of that RETIRED gate, never as a bare "Yes" beneath the current
  // gate's description (same rule as _format_verdict in species_catalog.py).
  if (stage.passed === null) return '—';
  if (!stage.gateRetired) return stage.passed ? 'Yes' : 'No';
  const gate = stage.gateKind ?? 'reward gate';
  return `${stage.passed ? 'passed' : 'failed'} retired gate (${gate})`;
}

/** `1 — Hold` / `recover — Recover`: the label the tables address a stage by (_stage_heading). */
function stageHeading(stage: SpeciesStage): string {
  return `${stage.label} — ${stage.title}`;
}

/** The behavior label a stage belongs to, tagged when its checkpoint is published (_format_recipe). */
function formatRecipe(stage: SpeciesStage): string {
  if (stage.recipe === null) return '—';
  return stage.deliverable ? `${stage.recipe} (deliverable)` : stage.recipe;
}

/** The parent row's heading, or a dash for a root node (_format_warm_start). */
function formatWarmStart(stage: SpeciesStage, headings: Map<string, string>): string {
  if (stage.warmStartFrom === null) return '—';
  const heading = headings.get(stage.warmStartFrom);
  if (heading === undefined) {
    // The stage manifest only accepts edges to declared earlier entries, so
    // this is a catalog bug, not a manifest error.
    throw new Error(`stage ${stage.id} warm-starts from ${stage.warmStartFrom}, which the species does not list`);
  }
  return heading;
}

/** `clean hold episodes 96.7%` / `unsupported duty 95% UCB not recorded` (_format_headline_metric, D-A9). */
function formatHeadlineMetric(metric: HeadlineMetric): string {
  if (metric.value === null) return `${metric.label} not recorded`;
  if (metric.unit === 'percent') return `${metric.label} ${formatPercent(metric.value)}`;
  if (metric.unit === 'm/s') return `${metric.label} ${metric.value.toFixed(2)} m/s`;
  return `${metric.label} ${formatNumber(metric.value)}`;
}

function formatCertification(deliverable: ResultDeliverable, primary: boolean): string {
  const status = deliverable.replicated ? 'replicated' : deliverable.certified ? 'certified' : 'not certified';
  return primary ? `${status}, primary` : status;
}

function formatReplication(d: ResultDeliverable): string {
  // Mirrors _format_replication in species_catalog.py: the count AND the
  // current config's certification_seeds are always rendered, and a count
  // below the bar is labelled provisional (plan §4.5, decision D-B11);
  // tests/catalog_adapter.test.mjs pins the phrases.
  const runs = `${d.replicationCount} run${d.replicationCount === 1 ? '' : 's'}`;
  const seeds = `${d.certificationSeeds} seed${d.certificationSeeds === 1 ? '' : 's'}`;
  return `${runs} of ${seeds}${d.provisional ? '; provisional' : ''}`;
}

export function SpeciesSpecifications({species}: {species: Species}): React.JSX.Element {
  const plant = species.model.plantContract;
  return (
    <>
      <h2>Generated specifications</h2>
      <p>
        These values come from the environment and compiled MJCF model. Dynamic mass measures the moving parts of the
        simulation.
      </p>
      <table aria-label="Generated specifications">
        <tbody>
          <tr>
            <th scope="row">Gait</th>
            <td>{species.gait}</td>
          </tr>
          <tr>
            <th scope="row">Observation dimension</th>
            <td>{species.observationDim}</td>
          </tr>
          <tr>
            <th scope="row">Action dimension</th>
            <td>{species.actionDim}</td>
          </tr>
          <tr>
            <th scope="row">Actuators</th>
            <td>{species.actuators}</td>
          </tr>
          <tr>
            <th scope="row">Generalized coordinates (nq)</th>
            <td>{species.model.nq}</td>
          </tr>
          <tr>
            <th scope="row">Generalized velocities (nv)</th>
            <td>{species.model.nv}</td>
          </tr>
          <tr>
            <th scope="row">Compiled dynamic model mass</th>
            <td>{species.model.dynamicMassKg.toFixed(species.model.dynamicMassKg < 1 ? 3 : 1)} kg</td>
          </tr>
          {plant && (
            <tr>
              <th scope="row">Plant contract revisions</th>
              <td>
                Policy r{plant.policyInterface.revision} · physics r{plant.physics.revision} · visual r
                {plant.visual.revision}
              </td>
            </tr>
          )}
          <tr>
            <th scope="row">Model</th>
            <td>
              <code>{species.model.path}</code>
            </td>
          </tr>
        </tbody>
      </table>
    </>
  );
}

function TrainingLinks({species}: {species: Species}) {
  return (
    <p>
      Choose <code>{species.species}</code> and <code>{species.embodiment}</code> in{' '}
      <Link to="/docs/getting-started/quick-start#train-a-model-in-google-colab">Google Colab</Link> or{' '}
      <Link to="/docs/getting-started/quick-start#train-with-github-actions">GitHub Actions</Link>.
    </p>
  );
}

function ScreenTraining({species}: {species: Species}) {
  const metric = successMetricForBackend(species, 'stable-baselines3');
  return (
    <>
      {species.workflow === 'swim' ? (
        <>
          <h2>Independent PPO screens</h2>
          <p>
            Set <code>RUN_KIND = "screen"</code> to test a behavior without its prerequisite.
          </p>
        </>
      ) : (
        <>
          <h2>PPO training</h2>
          <TrainingLinks species={species} />
          <p>Each behavior trains independently. Leave the step count blank to use the default.</p>
        </>
      )}
      <table aria-label="PPO training budgets">
        <thead>
          <tr>
            <th scope="col">Behavior</th>
            <th scope="col">Default timesteps</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(species.screenBudgets).map(([id, steps]) => (
            <tr key={id}>
              <th scope="row">
                <code>{id}</code>
              </th>
              <td>{steps.toLocaleString('en-US')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h3>{metric.label}</h3>
      <p>{metric.definition}</p>
      <p>
        The trainer saves the evaluation in <code>ppo_screen</code>. These runs do not count toward curriculum
        certification.
      </p>
    </>
  );
}

export function SpeciesStages({species}: {species: Species}): React.JSX.Element {
  if (!species.stages.length) return <ScreenTraining species={species} />;
  const swimming = species.workflow === 'swim';
  const headings = new Map<string, string>(
    species.stages.map(stage => [stage.id, swimming ? stage.title : stageHeading(stage)]),
  );
  return (
    <>
      <h2>Current curriculum configuration</h2>
      <TrainingLinks species={species} />
      {swimming ? (
        <p>
          Start with <code>{species.stages[0].id}</code> and <code>RUN_KIND = "certify"</code>. One verified pass
          unlocks the next stage. Repeat with a different training seed to confirm the result.{' '}
          <Link to="/docs/aquatic-models#train-a-swimmer">How swimming certification works</Link>
        </p>
      ) : (
        <p>
          These budgets and pass criteria come from the current training settings and may differ from earlier runs. A
          stage can exhaust its budget without passing. The recipe identifies the behavior being trained. The warm-start
          column shows which stage supplies the starting checkpoint.
        </p>
      )}
      <table aria-label="Current curriculum configuration">
        <thead>
          <tr>
            <th scope="col">Stage</th>
            <th scope="col">{swimming ? 'Behavior ID' : 'Recipe'}</th>
            <th scope="col">Warm-start from</th>
            <th scope="col">Objective</th>
            <th scope="col">SB3 configured budget</th>
            {swimming && <th scope="col">Verified results</th>}
          </tr>
        </thead>
        <tbody>
          {species.stages.map(stage => (
            <tr key={stage.id}>
              <th scope="row">{swimming ? stage.title : stageHeading(stage)}</th>
              <td>{swimming ? <code>{stage.id}</code> : formatRecipe(stage)}</td>
              <td>{formatWarmStart(stage, headings)}</td>
              <td>{stage.description}</td>
              <td>{swimming ? stage.timesteps.toLocaleString('en-US') : formatMillions(stage.timesteps)}</td>
              {swimming && (
                <td>
                  <SwimmingResult species={species} stage={stage} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <details>
        <summary>Stage pass criteria and success metrics</summary>
        <h3>Stage pass criteria</h3>
        <ul>
          {species.stages.map(stage => (
            <li key={stage.id}>
              <strong>{headings.get(stage.id)}:</strong> {stage.passCriteria}
            </li>
          ))}
        </ul>
        {!swimming && (
          <>
            <h3>Backend-specific task-success semantics</h3>
            <ul>
              {species.successMetrics.map(metric => (
                <li key={metric.backends.join('-')}>
                  <strong>
                    {metric.backends.map(backendLabel).join(' / ')} — {metric.label}:
                  </strong>{' '}
                  {metric.definition}
                </li>
              ))}
            </ul>
            <h3>Per-deliverable success semantics</h3>
            <ul>
              {species.deliverableMetrics.map(metric => (
                <li key={`${metric.stageId}-${metric.backends.join('-')}`}>
                  <strong>
                    {metric.deliverable} ({headings.get(metric.stageId) ?? metric.stageId}) ·{' '}
                    {metric.backends.map(backendLabel).join(' / ')} — {metric.label}:
                  </strong>{' '}
                  {metric.definition}
                </li>
              ))}
            </ul>
          </>
        )}
      </details>
      {swimming && <ScreenTraining species={species} />}
    </>
  );
}

function SwimmingResult({species, stage}: {species: Species; stage: SpeciesStage}) {
  const evidence = catalogStatus(species, stage);
  return (
    <>
      {labels[evidence.status]}
      {evidence.note && ` · ${evidence.note}`}
    </>
  );
}

export function PublishedResults({species}: {species: Species}): React.JSX.Element {
  return (
    <>
      <h2>Published run summaries</h2>
      <p>
        These records describe earlier training runs. Look for “Current model” and “verified” together to identify
        results that apply to this model revision.
      </p>
      {species.historicalResults.length === 0 && <p>No run summary has been published for this model.</p>}
      {species.historicalResults.map(result => (
        <section key={result.summaryPath}>
          <h3>{resultLabel(result)}</h3>
          <p>
            <strong>Provenance:</strong> {provenanceLabel(result)}
          </p>
          <table aria-label={`Stage results for ${resultLabel(result)}`}>
            <thead>
              <tr>
                <th scope="col">Stage</th>
                <th scope="col">Trained steps</th>
                <th scope="col">Peak training eval reward</th>
                <th scope="col">Selected reward</th>
                <th scope="col">Final forward velocity</th>
                <th scope="col">Final course completions / eligible starts</th>
                <th scope="col">Stage gate passed</th>
              </tr>
            </thead>
            <tbody>
              {result.stages.map(stage => (
                <tr key={stage.id}>
                  <th scope="row">
                    {stage.label} — {stage.id === 'hold' ? 'Hold' : stage.name.replace('_', ' ')}
                  </th>
                  <td>{formatMillions(stage.timesteps)}</td>
                  <td>{formatNumber(stage.bestEvalReward)}</td>
                  <td>{formatNumber(stage.selectedModelReward)}</td>
                  <td>
                    {stage.averageForwardVelocity === null ? '—' : `${stage.averageForwardVelocity.toFixed(2)} m/s`}
                  </td>
                  <td>{formatCourse(stage)}</td>
                  <td>{formatVerdict(stage)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h4>Deliverables</h4>
          <table aria-label={`Deliverables for ${resultLabel(result)}`}>
            <thead>
              <tr>
                <th scope="col">Deliverable</th>
                <th scope="col">Behavior</th>
                <th scope="col">Status</th>
                <th scope="col">Gate</th>
                <th scope="col">Runs</th>
                <th scope="col">Headline</th>
              </tr>
            </thead>
            <tbody>
              {result.deliverables.map(deliverable => (
                <tr key={deliverable.stageId}>
                  <th scope="row">
                    {deliverable.label} — {deliverable.stageId}
                  </th>
                  <td>{deliverable.recipe ?? deliverable.stageId}</td>
                  <td>
                    {formatCertification(deliverable, deliverable.stageKey === result.primaryDeliverable.stageKey)}
                  </td>
                  <td>{deliverable.gateKind ?? 'not recorded'}</td>
                  <td>{formatReplication(deliverable)}</td>
                  <td>
                    {deliverable.headline.length === 0
                      ? '—'
                      : deliverable.headline.map(formatHeadlineMetric).join('; ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <strong>Current {backendLabel(result.backend)} definition for this task label:</strong>{' '}
            {successMetricForBackend(species, result.backend).definition}
          </p>
        </section>
      ))}
    </>
  );
}

export default function SpeciesCatalog({species}: {species: Species}): React.JSX.Element {
  return (
    <>
      <SpeciesSpecifications species={species} />
      <SpeciesStages species={species} />
      {(species.workflow === 'curriculum' || (species.workflow !== 'swim' && species.historicalResults.length > 0)) && (
        <PublishedResults species={species} />
      )}
    </>
  );
}
