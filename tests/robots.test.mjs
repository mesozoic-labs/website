// The website's list of robots, and the addresses that lead to it.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';

const here = path => new URL('../' + path, import.meta.url);
const {address, robots} = JSON.parse(readFileSync(here('src/data/robots.json'), 'utf8'));
const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

test('each robot stands in the list once, with everything that its kind of entry needs', () => {
  assert.match(address, /^\/[a-z]+$/);
  for (const key of ['id', 'letters', 'repository']) {
    const values = robots.map(robot => robot[key]).filter(Boolean);
    assert.equal(new Set(values).size, values.length, `Two robots have the same ${key}`);
  }
  for (const {id, name, repository, letters, toy, plan} of robots) { // The build itself notices when there is no such animal.
    assert.match(id, NAME);
    assert.ok(name, `${id} needs a name`);
    assert.equal(Boolean(repository), Boolean(letters), `${id} needs repository and letters, or none of them`);
    assert.equal(Boolean(repository), !plan, `${id} needs a repository, or a plan that says how far it is`);
    assert.match(repository ?? 'a/b', /^[\w.-]+\/[\w.-]+$/);
    assert.match(letters ?? 'AB', /^[A-Z]{2,4}$/);
    if (toy) assert.ok(existsSync(here(`static/exhibits/${toy}/exhibit.json`)), `There is no ${toy} under /play`);
  }
});

test('no two robots have the same name', () => {
  const names = robots.flatMap(({id, also}) => [id, ...also]);
  assert.equal(new Set(names).size, names.length);
});

test('what comes from the repository of a robot can run nothing', () => {
  const rules = {};
  let place;
  for (const line of readFileSync(here('static/_headers'), 'utf8').split('\n').filter(line => line && !line.startsWith('#'))) {
    if (/^\//.test(line)) rules[place = line] = {}; else { const [, name, value = null] = /^ +(! [\w-]+|[\w-]+(?=:))(?:: (.+))?$/.exec(line); rules[place][name] = value; }
  }
  const files = `${address}/:robot/files/*`, both = ['/assets/images/*', files];
  assert.deepEqual(Object.keys(rules), [...both, `${files}.pdf`], 'Cloudflare takes one star in a rule');
  for (const place of both) {
    assert.equal(rules[place]['X-Content-Type-Options'], 'nosniff');
    const policy = rules[place]['Content-Security-Policy'].split('; ');
    assert.deepEqual(policy.slice(0, 2), ['sandbox', "default-src 'none'"]);
    for (const line of policy.slice(2)) assert.match(line, /^(style|img|font)-src( 'self'| 'unsafe-inline'| data:)+$/);
  }
  assert.deepEqual(rules[`${files}.pdf`], {'! Content-Security-Policy': null});
});
