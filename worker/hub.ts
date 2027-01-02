import {hubId, type HubResult} from '../src/data/certification.ts';
import type {Species, SpeciesStage} from '../src/data/species.ts';
import {hubEvidence} from './hubEvidence.ts';

const hub = 'https://huggingface.co';
type Repository = {revision: string; files: Set<string>};
export type Check = (model: Species, stage: SpeciesStage) => Promise<HubResult>;

async function get(path: string, signal: AbortSignal) {
  const response = await fetch(hub + path, {signal, credentials: 'omit', redirect: 'error', cache: 'no-store'});
  if (response.status !== 200) {
    await response.body?.cancel();
    throw new Error('Hub lookup failed');
  }
  return response;
}

// One public listing pins every stage of a model to one commit and lets us
// distinguish a missing file from a failed request for a file that should exist.
async function inventory(signal: AbortSignal) {
  const response = await get('/api/models?author=mesozoic-labs&full=true', signal);
  const items: unknown = await response.json();
  if (!Array.isArray(items) || response.headers.get('link')?.includes('rel="next"'))
    throw new Error('Incomplete Hub listing');
  const repositories = new Map<string, Repository | undefined>();
  for (const item of items) {
    if (typeof item?.id !== 'string') throw new Error('Missing Hub repository identity');
    const {id, sha, siblings} = item;
    if (item.private !== false || item.gated) continue;
    if (
      repositories.has(id) ||
      typeof sha !== 'string' ||
      !/^[0-9a-f]{40}$/.test(sha) ||
      !Array.isArray(siblings) ||
      !siblings.every(file => typeof file?.rfilename === 'string')
    ) {
      repositories.set(id, undefined);
      continue;
    }
    repositories.set(id, {revision: sha, files: new Set(siblings.map(file => file.rfilename))});
  }
  return repositories;
}

export async function hubReader(signal: AbortSignal): Promise<Check> {
  const repositories = await inventory(signal).catch(() => undefined);
  return async (model, stage) => {
    if (!repositories || signal.aborted) return undefined;
    const id = hubId(model);
    if (!repositories.has(id)) return null;
    const repo = repositories.get(id);
    if (!repo) return undefined;
    const {revision: hubRevision, files} = repo;
    const group = stage.id + '/release.json';
    const replay = stage.id + '/replay.json';
    if (!files.has(replay)) return files.has(group) ? undefined : {hubRevision};
    // Paths come from the local catalog, never a Hub-supplied URL. No seed
    // archives, model weights, credentials or media are needed.
    const read = async (path: string) => (await get('/' + id + '/raw/' + hubRevision + '/' + path, signal)).json();
    try {
      const manifest = await read(replay);
      const release = files.has(group) ? await read(group) : undefined;
      const result = hubEvidence(model, stage, release, manifest);
      return result && !signal.aborted ? {...result, hubRevision} : undefined;
    } catch {
      return undefined;
    }
  };
}
