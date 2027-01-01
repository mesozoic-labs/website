// Inspect the static output too. A rotating specimen is not a player for a recorded trial.
import assert from 'node:assert/strict';
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {test} from 'node:test';

const build = new URL('../../build/', import.meta.url);
const profiles = new URL('animals/', build);
const profilePages = readdirSync(profiles).filter(name => name.endsWith('.html') && name !== 'fossil-record.html');
const walks = {
  'triceratops.html': '/videos/triceratops_horridus_anatomical_reference_walk.mp4',
  'stegosaurus.html': '/videos/stegosaurus_stenops_anatomical_reference_walk.mp4',
};
const standingTrial =
  'https://media.mesozoiclabs.com/replays/triceratops_horridus/anatomical/ppo/hold/e3b8b6c755ba632affda9f5785b99b8d5934b9d7e4d7583047eac1f0f20f6484/clean.mp4';

test('each profile links to the species repository outside both panels, even before a release', () => {
  const aliases = {stegosaurus: 'stegosaurus_stenops', triceratops: 'triceratops_horridus'};
  for (const file of profilePages) {
    const slug = file.slice(0, -5);
    const species = aliases[slug] ?? slug;
    const html = readFileSync(new URL(file, profiles), 'utf8');
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
    assert.ok(main, file);
    const links = [...main.matchAll(/href="(https:\/\/huggingface\.co\/[^"]+)"/g)];
    const repository = `https://huggingface.co/mesozoic-labs/${species.replaceAll('_', '-')}-anatomical-ppo`;
    const expected = [repository];
    if (slug === 'triceratops') {
      expected.unshift(repository + '/blob/1127355d6d693aeea395deeb2af5f90da65ef38c/hold/README.md');
    }
    assert.deepEqual(
      links.map(match => match[1]),
      expected,
      file,
    );
    const hub = links.at(-1);
    assert.ok(hub.index > main.lastIndexOf('role="tabpanel"') && hub.index > main.lastIndexOf('</div>'), file);
  }
});

function recordings(html) {
  return [...html.matchAll(/<(?:video\b(?=[^>]*\scontrols\b)|img\b)[^>]*\ssrc="([^"]+\.(?:mp4|gif))"/g)].map(
    ([, src]) => src,
  );
}

function checkAsset(src) {
  const asset = statSync(new URL(src.slice(1), build));
  assert.ok(asset.isFile() && asset.size > 0, src);
}

test('only the featured simulations appear before the panels, with a native player when scripts are disabled', () => {
  for (const [file, walk] of Object.entries(walks)) {
    const html = readFileSync(new URL(file, profiles), 'utf8');
    const beforePanels = html.split('role="tabpanel"')[0];
    const simulation = beforePanels.split('id="simulation"')[1];
    assert.ok(simulation, file);
    const expected = file === 'triceratops.html' ? [walk, standingTrial] : [walk];
    assert.deepEqual(recordings(beforePanels), expected, file);
    assert.deepEqual(recordings(beforePanels.replace(/<noscript>[\s\S]*?<\/noscript>/g, '')), [], file);
    for (const src of expected) {
      const player = simulation.match(/<video\b[^>]*>/g)?.find(tag => tag.includes(`src="${src}"`));
      assert.ok(player, file);
      assert.match(player, /\scontrols\b/, file);
      assert.match(player, /\splaysinline\b/i, file);
      assert.match(player, /\spreload="none"/, file);
      assert.doesNotMatch(player, /\sautoplay\b/i, file);
      const poster = player.match(/\sposter="([^"]+)"/)?.[1];
      assert.ok(poster, file);
      if (src.startsWith('/')) checkAsset(src);
      if (poster.startsWith('/')) checkAsset(poster);
      assert.equal(recordings(html).filter(url => url === src).length, 1, file);
    }
  }
});

test('recordings in movement tests stay inside closed replay choices', () => {
  let count = 0;
  for (const file of profilePages) {
    const html = readFileSync(new URL(file, profiles), 'utf8');
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
    assert.ok(main, file);
    assert.doesNotMatch(main, /href="\/videos\/[^"]+\.mp4"/, 'A profile bypasses its behavior: ' + file);
    assert.equal(main.match(/role="tab"/g)?.length, 2, file);
    const [beforePanels, overview, behaviors] = main.split('role="tabpanel"');
    if (!walks[file]) assert.deepEqual(recordings(beforePanels), [], file);
    assert.deepEqual(recordings(overview), [], file);
    const media = recordings(behaviors);
    assert.match(behaviors, /data-status="[^"]+">(Preview|Ready)<\/span>/, file);
    const choices = [...behaviors.matchAll(/<details\b([^>]*)>([\s\S]*?)<\/details>/g)];
    const enclosed = [];
    for (const [, attributes, contents] of choices) {
      const sources = recordings(contents);
      if (!sources.length) continue;
      assert.doesNotMatch(attributes, /\sopen\b/, file);
      assert.match(contents, /<summary\b/, file);
      for (const src of sources) {
        if (src.startsWith('/')) checkAsset(src);
      }
      enclosed.push(...sources);
    }
    assert.deepEqual(enclosed, media, `Recording outside a closed choice in ${file}`);
    count += media.length;
  }
  assert.ok(count > 0, 'No recordings found on animal profiles');
});
