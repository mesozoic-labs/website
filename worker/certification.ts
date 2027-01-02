import catalog from '../labs-data.json' with {type: 'json'};
import {ALL_MODELS} from '../src/data/species.ts';
import {STUDIES} from '../src/data/studies.ts';
import {assess, behaviorRows, publicRow, schema, source, targets} from '../src/data/certification.ts';
import {hubReader, type Check} from './hub.ts';

const {commit} = catalog;

export async function generateStatus(check?: Check) {
  const read = check ?? (await hubReader(AbortSignal.timeout(8000)));
  const pending = targets(ALL_MODELS);
  const assessments = [];
  // Stay below the Worker's simultaneous outbound connection limit.
  for (let index = 0; index < pending.length; index += 5) {
    const batch = pending.slice(index, index + 5);
    assessments.push(
      ...(await Promise.all(
        batch.map(async target => {
          const {model, stage} = target;
          return assess(target, model.workflow === 'curriculum' ? await read(model, stage) : null);
        }),
      )),
    );
  }
  return {
    schema,
    source,
    catalogCommit: commit,
    checkedAt: new Date().toISOString(),
    unavailable: assessments.some(row => row.model.workflow === 'curriculum' && row.evidence.status === 'unverified'),
    behaviors: behaviorRows(assessments).map(publicRow),
    studies: STUDIES.map(({species, embodiment, habitat, stage, status, validationPassed, guide, title, budget}) => ({
      species,
      embodiment,
      habitat,
      stage,
      title,
      status,
      validationPassed,
      budget,
      guide,
      action: status === 'training' ? 'train' : 'review',
    })),
  };
}

export async function certificationFile(request: Request, cache: Cache) {
  if (request.method !== 'GET' && request.method !== 'HEAD')
    return new Response(null, {status: 405, headers: {Allow: 'GET, HEAD'}});
  // All visitors share the same release check at this edge. Ignore user
  // parameters, but never reuse a snapshot across catalog revisions.
  const key = new URL('/certification-status.json', request.url);
  key.searchParams.set('catalog', commit);
  key.searchParams.set('schema', schema);
  let response = await cache.match(key.href);
  if (!response) {
    const data = await generateStatus();
    response = Response.json(data, {headers: {'Cache-Control': 'public, max-age=' + (data.unavailable ? 60 : 900)}});
    await cache.put(key.href, response.clone());
  }
  return request.method === 'HEAD' ? new Response(null, response) : response;
}
