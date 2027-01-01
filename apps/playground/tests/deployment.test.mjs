import assert from 'node:assert/strict';
import {test} from 'node:test';
import config from '../cloudflare.config.ts';

// The CLI's preview dry run only parses its arguments. Exercise the actual configuration for both builds.
test('only the production Playground takes over the website route', async () => {
  const {worker: production} = await config({isPreview: false});
  const {worker: preview} = await config({isPreview: true});
  assert.deepEqual(production.triggers, [
    {type: 'fetch', pattern: 'mesozoiclabs.com/play/*', zone: 'mesozoiclabs.com'},
  ]);
  assert.equal(preview.triggers, undefined);
  assert.equal(preview.name, production.name);
  assert.deepEqual(preview.assets, production.assets);
});
