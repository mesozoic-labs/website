// Inspect the static output too. A rotating specimen is not a player for a recorded trial.
import assert from 'node:assert/strict';
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {test} from 'node:test';

const build = new URL('../../build/', import.meta.url);
const profiles = new URL('animals/', build);
const walks = {
  triceratops: '/videos/triceratops_horridus_anatomical_reference_walk.mp4',
  stegosaurus: '/videos/stegosaurus_stenops_anatomical_reference_walk.mp4',
};
const tabbedProfiles = readdirSync(profiles).filter(
  name => name.endsWith('.html') && name !== 'fossil-record.html' && !Object.hasOwn(walks, name.slice(0, -5)),
);
const standingTrial =
  'https://media.mesozoiclabs.com/replays/triceratops_horridus/anatomical/ppo/hold/e3b8b6c755ba632affda9f5785b99b8d5934b9d7e4d7583047eac1f0f20f6484/clean.mp4';

function mainContent(file) {
  const html = readFileSync(new URL(file, profiles), 'utf8');
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main, file);
  assert.doesNotMatch(main, /href="\/videos\/[^"]+\.mp4"/, 'A page bypasses its player: ' + file);
  return main;
}

function repositories(main) {
  return [...main.matchAll(/href="(https:\/\/huggingface\.co\/[^"]+)"/g)];
}

test('each tabbed profile links to the species repository outside both panels, even before a release', () => {
  for (const file of tabbedProfiles) {
    const species = file.slice(0, -5);
    const main = mainContent(file);
    const links = repositories(main);
    const repository = `https://huggingface.co/mesozoic-labs/${species.replaceAll('_', '-')}-anatomical-ppo`;
    assert.deepEqual(
      links.map(match => match[1]),
      [repository],
      file,
    );
    const hub = links[0];
    assert.ok(hub.index > main.lastIndexOf('role="tabpanel"') && hub.index > main.lastIndexOf('</div>'), file);
  }
});

test('among the featured animals, only Triceratops simulations link to a training repository and episode', () => {
  const repository = 'https://huggingface.co/mesozoic-labs/triceratops-horridus-anatomical-ppo';
  for (const slug of Object.keys(walks)) {
    assert.deepEqual(repositories(mainContent(slug + '.html')), [], slug);
    assert.deepEqual(repositories(mainContent(slug + '/fossils.html')), [], slug);
    const simulations = mainContent(slug + '/simulations.html');
    const links = repositories(simulations);
    if (slug === 'triceratops') {
      assert.deepEqual(
        links.map(match => match[1]),
        [repository + '/blob/1127355d6d693aeea395deeb2af5f90da65ef38c/hold/README.md', repository],
      );
      assert.ok(links[1].index > simulations.lastIndexOf('data-status='), slug);
    } else {
      assert.deepEqual(links, [], slug);
    }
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

function checkPlayers(main, expected, file) {
  assert.equal(main.match(/id="simulation"/g)?.length, 1, file);
  const simulation = main.split('id="simulation"')[1];
  const fallback = [...simulation.matchAll(/<noscript>([\s\S]*?)<\/noscript>/g)].map(match => match[1]).join('');
  assert.deepEqual(recordings(fallback), expected, file);
  for (const src of expected) {
    const player = fallback.match(/<video\b[^>]*>/g)?.find(tag => tag.includes(`src="${src}"`));
    assert.ok(player, file);
    assert.match(player, /\scontrols\b/, file);
    assert.match(player, /\splaysinline\b/i, file);
    assert.match(player, /\spreload="none"/, file);
    assert.doesNotMatch(player, /\sautoplay\b/i, file);
    const poster = player.match(/\sposter="([^"]+)"/)?.[1];
    assert.ok(poster, file);
    if (src.startsWith('/')) checkAsset(src);
    if (poster.startsWith('/')) checkAsset(poster);
    assert.equal(recordings(main).filter(url => url === src).length, 1, file);
  }
}

function checkClosedChoices(behaviors, file) {
  const media = recordings(behaviors);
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
  return media.length;
}

test('featured profiles offer one walk and keep trials, measurements and training on simulations', () => {
  for (const [slug, walk] of Object.entries(walks)) {
    const profile = mainContent(slug + '.html');
    checkPlayers(profile, [walk], slug);
    assert.deepEqual(recordings(profile), [walk], slug);
    assert.doesNotMatch(
      profile,
      /id="(?:standing-trial|walk|movements|robot-movements|robot-heading)"|data-status=/,
      slug,
    );
    const file = slug + '/simulations.html';
    const simulations = mainContent(file);
    const trike = slug === 'triceratops';
    checkPlayers(simulations, trike ? [walk, standingTrial] : [walk], file);
    checkClosedChoices(simulations.replace(/<noscript>[\s\S]*?<\/noscript>/g, ''), file);
    if (trike) {
      for (const id of ['standing-trial', 'movements', 'robot-movements', 'robot-heading']) {
        assert.ok(simulations.includes(`id="${id}"`), 'Missing Triceratops bookmark #' + id);
      }
      assert.match(simulations, /data-status="[^"]+">(Preview|Ready)<\/span>/);
      assert.match(simulations, /href="#standing-trial"/);
    } else {
      assert.match(simulations, /id="walk"/);
      assert.match(simulations, /0\.46 m/);
      assert.match(simulations, /65\.8%/);
      assert.doesNotMatch(simulations, /id="standing-trial"/);
    }
  }
});

test('recordings in tabbed movement tests stay inside closed replay choices', () => {
  let count = 0;
  for (const file of tabbedProfiles) {
    const main = mainContent(file);
    assert.equal(main.match(/role="tab"/g)?.length, 2, file);
    const [beforePanels, overview, behaviors] = main.split('role="tabpanel"');
    assert.deepEqual(recordings(beforePanels), [], file);
    assert.deepEqual(recordings(overview), [], file);
    assert.match(behaviors, /data-status="[^"]+">(Preview|Ready)<\/span>/, file);
    count += checkClosedChoices(behaviors, file);
  }
  assert.ok(count > 0, 'No recordings found on animal profiles');
});
