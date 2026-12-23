// The program that lets browsers jump inside a video on Cloudflare (worker/videos.ts).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import worker from '../worker/videos.ts';

const VIDEO = '0123456789';
const SENT = {'Content-Type': 'video/mp4', 'Content-Length': '10', ETag: '"v1"'};

/** The answer to a request with these headers. Like Cloudflare's file server, the stand-in ignores Range. */
async function ask(headers = {}, {method = 'GET', file = () => new Response(method === 'HEAD' ? null : VIDEO, {headers: SENT})} = {}) {
  const request = new Request('https://site.test/videos/walk.mp4', {method, headers});
  const response = await worker.fetch(request, {ASSETS: {fetch: async () => file()}});
  return {status: response.status, body: await response.text(), header: (name) => response.headers.get(name)};
}

test('a request for a part gets that part', async () => {
  for (const [range, body, sent] of [
    ['bytes=0-1', '01', 'bytes 0-1/10'],
    ['bytes=0-0', '0', 'bytes 0-0/10'],
    ['bytes=4-', '456789', 'bytes 4-9/10'],
    ['bytes=0-', VIDEO, 'bytes 0-9/10'],
    ['bytes=8-99', '89', 'bytes 8-9/10'],
    ['bytes=-3', '789', 'bytes 7-9/10'],
    ['bytes=-99', VIDEO, 'bytes 0-9/10'],
  ]) {
    const answer = await ask({Range: range});
    assert.equal(answer.status, 206, range);
    assert.equal(answer.body, body, range);
    assert.equal(answer.header('Content-Range'), sent, range);
    assert.equal(answer.header('Content-Length'), String(body.length), range);
    assert.equal(answer.header('Content-Type'), 'video/mp4', range);
    assert.equal(answer.header('ETag'), '"v1"', range);
  }
  assert.equal((await ask({Range: 'bytes=4-', 'If-Range': '"v1"'})).status, 206);
});

test('every other request gets the whole file', async () => {
  for (const headers of [
    {},
    {Range: 'bytes=4-', 'If-Range': '"v0"'},
    {Range: 'bytes=5-2'},
    {Range: 'bytes=-'},
    {Range: 'bytes=0-1,4-5'},
    {Range: 'seconds=0-1'},
  ]) {
    const answer = await ask(headers);
    assert.equal(answer.status, 200, JSON.stringify(headers));
    assert.equal(answer.body, VIDEO, JSON.stringify(headers));
    assert.equal(answer.header('Accept-Ranges'), 'bytes');
    assert.equal(answer.header('Content-Range'), null);
  }
  const head = await ask({Range: 'bytes=0-1'}, {method: 'HEAD'});
  assert.equal(head.status, 200);
  assert.equal(head.header('Content-Length'), '10');
});

test('a part behind the end of the file is refused with the size', async () => {
  for (const range of ['bytes=10-', 'bytes=10-20', 'bytes=-0']) {
    const answer = await ask({Range: range});
    assert.equal(answer.status, 416, range);
    assert.equal(answer.header('Content-Range'), 'bytes */10', range);
  }
});

test('a missing or unchanged file is passed on as it is', async () => {
  const missing = await ask({Range: 'bytes=0-1'}, {file: () => new Response('Page not found', {status: 404})});
  assert.deepEqual([missing.status, missing.body], [404, 'Page not found']);
  const unchanged = await ask({'If-None-Match': '"v1"'}, {file: () => new Response(null, {status: 304})});
  assert.equal(unchanged.status, 304);
});

test('it runs for the videos and nothing else', () => {
  const text = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  const {config, error} = ts.parseConfigFileTextToJson('wrangler.jsonc', text);
  assert.equal(error, undefined);
  assert.equal(config.main, './worker/videos.ts');
  assert.deepEqual(config.assets.run_worker_first, ['/videos/*.mp4']);
});
