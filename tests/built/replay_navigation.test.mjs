// Inspect the static output too. A rotating specimen is not a player for a recorded trial.
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {test} from 'node:test';
import catalog from '../../src/data/species.generated.json' with {type: 'json'};

const build = new URL('../../build/', import.meta.url);
const profiles = new URL('animals/', build);
const walks = {
  triceratops: '/videos/triceratops_horridus_anatomical_reference_walk.mp4',
  stegosaurus: '/videos/stegosaurus_stenops_anatomical_reference_walk.mp4',
};
const land = catalog.models.filter(
  model =>
    model.workflow === 'curriculum' && model.embodiment === 'anatomical' && model.species !== 'triceratops_horridus',
);
const balanceTrial =
  'https://media.mesozoiclabs.com/replays/compsognathus_longipes/anatomical/ppo/hold/6eb08e88306817077efc6bda7fae30995351d8b0d20b2f5fceb63eeaad219160/clean.mp4';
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

test('the species training repositories follow the results on simulations pages', () => {
  for (const {species: slug} of land) {
    assert.deepEqual(repositories(mainContent(slug + '.html')), [], slug);
    assert.deepEqual(repositories(mainContent(slug + '/fossils.html')), [], slug);
    const simulations = mainContent(slug + '/simulations.html');
    const links = repositories(simulations);
    const repository = `https://huggingface.co/mesozoic-labs/${slug.replaceAll('_', '-')}-anatomical-ppo`;
    const expected = [repository];
    if (slug === 'compsognathus_longipes') {
      expected.unshift(repository + '/blob/f0e728e4ac036633fcd1a5c5876e5d23195bec39/hold/README.md');
    }
    assert.deepEqual(
      links.map(match => match[1]),
      expected,
      slug,
    );
    assert.ok(links.at(-1).index > simulations.lastIndexOf('data-status='), slug);
  }
});

test('Triceratops links to its standing episode and repository, while Stegosaurus has a scripted study', () => {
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
  return media;
}

test('Triceratops and Stegosaurus profiles offer one walk and keep trial results on simulations', () => {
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

test('Quetzalcoatlus features the same glide on both pages and keeps the bank comparison closed', () => {
  const slug = 'quetzalcoatlus_northropi';
  const profile = mainContent(slug + '.html');
  const file = slug + '/simulations.html';
  const simulations = mainContent(file);
  const glide = `/videos/${slug}_anatomical_reference_glide.mp4`;
  assert.deepEqual(recordings(profile), [glide]);
  const bank = `/videos/${slug}_anatomical_bank_recovery.mp4`;
  assert.deepEqual(recordings(simulations), [glide, bank]);
  assert.match(simulations, /id="glide"[\s\S]*?<noscript><video\b/);
  assert.deepEqual(checkClosedChoices(simulations.replace(/<noscript>[\s\S]*?<\/noscript>/g, ''), file), [bank]);
  assert.ok(simulations.includes('href="/docs/flight-models#run-the-experiment"'));
  assert.ok(
    simulations.includes(
      'href="https://github.com/mesozoic-labs/website/blob/fe7439ec7770eaddbf7ce40d008c3a1fd5b0272d/static' +
        glide +
        '"',
    ),
  );
  for (const html of [profile, mainContent(slug + '/fossils.html'), simulations]) {
    assert.deepEqual(repositories(html), [], 'The scripted flight study has no published training repository');
  }
});

test('each land model features the same trial on both pages and keeps archival recordings with results', () => {
  const credits = readFileSync(new URL('licenses/animal-media.txt', build), 'utf8');
  for (const {species, stages} of land) {
    const balance = species === 'compsognathus_longipes';
    const src = balance ? balanceTrial : `/videos/${species}_anatomical_reference_walk.mp4`;
    const profile = mainContent(species + '.html');
    const file = species + '/simulations.html';
    const simulations = mainContent(file);
    for (const html of [profile, simulations]) {
      checkPlayers(html, [src], species);
      assert.ok(html.includes(`data-simulation="${species}"`), species);
      assert.ok(html.includes('href="/licenses/animal-media.txt"'), species);
    }
    assert.ok(profile.includes(`href="/animals/${species}/simulations#measurements"`), species);
    assert.deepEqual(recordings(profile), [src], species);
    assert.doesNotMatch(profile, /id="movements"|data-status=/, species);
    assert.match(simulations, /id="movements"/, file);
    assert.match(simulations, /data-status="[^"]+">(Preview|Ready)<\/span>/, file);
    const docs = `/docs/models/${species}/anatomical`;
    assert.ok(simulations.includes(`href="${docs}"`), file);
    const notes = readFileSync(new URL(docs.slice(1) + '.html', build), 'utf8');
    const section = simulations.match(new RegExp(`href="${docs}#([^"]+)"`))?.[1];
    assert.ok(section && notes.includes(`id="${section}"`), 'Missing linked model notes for ' + species);
    if (balance) {
      assert.match(simulations, /Trained preview/, file);
      assert.ok(credits.includes(repositories(simulations)[0][1]), file);
    } else {
      assert.match(simulations, /href="#simulation">See the scripted walk<\/a>/, file);
      assert.match(simulations, /id="anatomical-locomote-reference"/, file);
      assert.ok(simulations.includes(`href="https://github.com/mesozoic-labs/website/blob/main/static${src}"`), file);
      assert.ok(credits.includes(src), file);
    }
    const archive = checkClosedChoices(simulations.replace(/<noscript>[\s\S]*?<\/noscript>/g, ''), file);
    assert.deepEqual(
      archive,
      stages.flatMap(stage => (stage.video ? [stage.video.path] : [])),
      file,
    );
  }
});

test('the Compsognathus robot retains its attribution and Apache license', () => {
  const credits = readFileSync(new URL('licenses/animal-media.txt', build), 'utf8');
  for (const [file, expected] of [
    ['open-duck-mini-notice.txt', /Open Duck Mini v2.*apirrone/],
    ['open-duck-mini-apache-2.0.txt', /Apache License\s+Version 2\.0/],
  ]) {
    const path = 'licenses/' + file;
    assert.ok(credits.includes('https://mesozoiclabs.com/' + path), path);
    assert.match(readFileSync(new URL(path, build), 'utf8'), expected, path);
  }
});

test('the Triceratops training alias keeps both panels and a shared repository link', () => {
  const file = 'triceratops_horridus.html';
  const main = mainContent(file);
  assert.equal(main.match(/role="tab"/g)?.length, 2, file);
  const [beforePanels, overview, behaviors] = main.split('role="tabpanel"');
  assert.deepEqual(recordings(beforePanels), [], file);
  assert.deepEqual(recordings(overview), [], file);
  assert.match(behaviors, /data-status="[^"]+">(Preview|Ready)<\/span>/, file);
  checkClosedChoices(behaviors, file);
  const links = repositories(main);
  assert.deepEqual(
    links.map(match => match[1]),
    ['https://huggingface.co/mesozoic-labs/triceratops-horridus-anatomical-ppo'],
  );
  assert.ok(links[0].index > main.lastIndexOf('</div>'), file);
});
