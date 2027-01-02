import {replayDescriptions} from '../../data/replayDescriptions.ts';
import type {RecordedPlant} from '@site/src/data/species';

const ROOT = 'https://media.mesozoiclabs.com/replays';
const STAGES = ['hold', 'recover', 'locomote', 'follow_direction'];

type Verdict = {status: 'preview' | 'unverified'} | {status: 'certified' | 'replicated'; passingSeeds: number};

export type Replay = {
  verdict: Verdict;
  clean: string;
  dashboard: string;
  poster: string;
  plant?: RecordedPlant;
  description?: string;
  dashboardSummary?: string;
};

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function positiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

// Only Training Ops' certified publisher emits these counts. A preview can
// have perfect evaluation scores, and older releases lack a group verdict.
function verdict(data: Record<string, unknown>): Verdict {
  const {status, certification} = data;
  if (status === 'preview') return {status};
  if (
    (status === 'certified' || status === 'replicated') &&
    object(certification) &&
    data.plant !== undefined &&
    data.reconstruction === undefined &&
    data.certified === undefined
  ) {
    const {passing_seeds: passed, required_seeds: required} = certification;
    if (
      positiveInteger(passed) &&
      positiveInteger(required) &&
      passed >= required &&
      (status === 'replicated') === passed > 1
    ) {
      return {status, passingSeeds: passed};
    }
  }
  return {status: 'unverified'};
}

function plainText(value: unknown) {
  return typeof value === 'string' ? value.trim() || undefined : undefined;
}

/** A release is optional. Resolve every asset from the expected identity and the same content digest. */
export async function loadReplay(species: string, embodiment: string, stage: string, signal: AbortSignal) {
  return (await checkReplay(species, embodiment, stage, signal)) ?? null;
}

// A 404 (null) and an unavailable or malformed pointer (undefined) both
// fall back to the catalog, but only a 404 can suggest a new training task.
export async function checkReplay(
  species: string,
  embodiment: string,
  stage: string,
  signal: AbortSignal,
): Promise<Replay | null | undefined> {
  if (!/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/.test(species) || embodiment !== 'anatomical' || !STAGES.includes(stage))
    return null;
  if (signal.aborted) return undefined;
  const base = `${ROOT}/${species}/${embodiment}/ppo/${stage}/`;
  try {
    const response = await fetch(base + 'latest.json', {
      signal,
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
    });
    if (response.status !== 200) {
      await response.body?.cancel();
      return response.status === 404 ? null : undefined;
    }
    const data: unknown = await response.json();
    if (
      signal.aborted ||
      !object(data) ||
      data.schema !== 'mesozoic-replay/v1' ||
      data.species !== species ||
      data.embodiment !== embodiment ||
      data.algorithm !== 'ppo' ||
      data.stage !== stage ||
      typeof data.release !== 'string' ||
      !/^[a-f0-9]{64}$/.test(data.release) ||
      !object(data.videos) ||
      data.videos.clean !== data.release + '/clean.mp4' ||
      data.videos.dashboard !== data.release + '/dashboard.mp4' ||
      data.poster !== data.release + '/poster.webp'
    )
      return undefined;
    const replay: Replay = {
      clean: base + data.videos.clean,
      dashboard: base + data.videos.dashboard,
      poster: base + data.poster,
      verdict: verdict(data),
    };
    // Early v1 releases omit the recorded plant. New ones supply all three revisions.
    if (data.plant !== undefined) {
      if (!object(data.plant)) return undefined;
      const {physics_revision, policy_interface_revision, visual_revision} = data.plant;
      if (
        !positiveInteger(physics_revision) ||
        !positiveInteger(policy_interface_revision) ||
        !positiveInteger(visual_revision)
      )
        return undefined;
      replay.plant = {physics_revision, policy_interface_revision, visual_revision};
    }
    // Older manifests can be annotated on the site without republishing the videos.
    const local = replayDescriptions[data.release];
    const description = plainText(data.description) ?? plainText(local?.description);
    const dashboardSummary = plainText(data.dashboard_summary) ?? plainText(local?.dashboardSummary);
    if (description) replay.description = description;
    if (dashboardSummary) replay.dashboardSummary = dashboardSummary;
    return replay;
  } catch {
    // Offline, invalid JSON or a page change. The built-in study remains available.
    return undefined;
  }
}
