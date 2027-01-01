import {replayDescriptions} from '@site/src/data/replayDescriptions';
import type {RecordedPlant} from '@site/src/data/species';

const ROOT = 'https://media.mesozoiclabs.com/replays';
const STAGES = ['hold', 'recover', 'locomote', 'follow_direction'];

export type Replay = {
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

function revision(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function plainText(value: unknown) {
  return typeof value === 'string' ? value.trim() || undefined : undefined;
}

/** A release is optional. Resolve every asset from the expected identity and the same content digest. */
export async function loadReplay(
  species: string,
  embodiment: string,
  stage: string,
  signal: AbortSignal,
): Promise<Replay | null> {
  if (
    signal.aborted ||
    !/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/.test(species) ||
    embodiment !== 'anatomical' ||
    !STAGES.includes(stage)
  )
    return null;
  const base = `${ROOT}/${species}/${embodiment}/ppo/${stage}/`;
  try {
    const response = await fetch(base + 'latest.json', {
      signal,
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
    });
    if (response.status !== 200) return null;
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
      return null;
    const replay: Replay = {
      clean: base + data.videos.clean,
      dashboard: base + data.videos.dashboard,
      poster: base + data.poster,
    };
    // Early v1 releases omit the recorded plant. New ones supply all three revisions.
    if (data.plant !== undefined) {
      if (!object(data.plant)) return null;
      const {physics_revision, policy_interface_revision, visual_revision} = data.plant;
      if (!revision(physics_revision) || !revision(policy_interface_revision) || !revision(visual_revision))
        return null;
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
    return null;
  }
}
