// Run after Docusaurus builds the site. Follow the public links and read the files a
// visitor receives, including the replay asset with its webpack-generated name.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import catalog from '../../src/data/species.generated.json' with {type: 'json'};
import labs from '../../labs-data.json' with {type: 'json'};

const build = new URL('../../build/', import.meta.url);
const studies = new URL('../../src/data/studies/', import.meta.url);

function page(path) {
  const html = readFileSync(new URL(path + '.html', build), 'utf8');
  const main = html.match(/<main\b[^>]*>[\s\S]*?<\/main>/);
  assert.ok(main, `${path} has no main content`);
  return main[0];
}

// The guide's numbers are typed by hand.
for (const [slug, recording, label, reportedDistances] of [
  [
    'keuppia_levante',
    'arm.gif',
    'Play arm curl',
    result => [
      (1000 * result.tip_displacement_m).toFixed(1),
      (1000 * result.line_A_shortening_m).toFixed(2),
      (1000 * result.tip_return_error_m).toFixed(2),
    ],
  ],
  ['nanaimoteuthis_haggarti', 'swim.gif', 'Play swim', result => [result.metrics.straight.forward_m.toFixed(3)]],
]) {
  test(`the collection and guide lead to the verified ${slug} replay`, () => {
    const route = '/animals/' + slug;
    assert.ok(page('animals').includes(`href="${route}"`), `missing collection entry for ${slug}`);
    const guide = page('docs/aquatic-models');
    const profile = page('animals/' + slug);
    const simulations = page('animals/' + slug + '/simulations');
    assert.ok(guide.includes('href="' + route + '/simulations#replay"'));
    assert.ok(profile.includes('href="' + route + '/simulations#measurements"'));
    assert.ok(guide.includes('id="reproduce-the-trials"'));
    assert.ok(simulations.includes('href="/docs/aquatic-models#reproduce-the-trials"'));
    assert.ok(simulations.includes('id="replay"'));
    assert.doesNotMatch(simulations, /data-status="scripted"|arm_curl|fin_trials/);
    const swimmer = catalog.models.find(model => model.species === slug);
    assert.ok(simulations.includes('href="/collaborate#certification"'));
    assert.equal((simulations.match(/data-status="/g) ?? []).length, swimmer.stages.length);
    for (const {id, title, pass_criteria} of swimmer.stages) {
      assert.ok(simulations.includes(`id="movements-${id}"`));
      assert.ok(simulations.includes(title) && simulations.includes(pass_criteria), id);
    }
    assert.doesNotMatch(profile, /id="replay"|data-status=/);
    const repo = 'https://github.com/mesozoic-labs/mesozoic-labs';
    const study = `${labs.commit}/environments/${slug}/anatomical/`;
    assert.ok(simulations.includes(`href="${repo}/blob/${study}assets/validation.json"`));
    assert.ok(simulations.includes(`href="${repo}/tree/${study}">View code on GitHub</a>`));
    // These trials have source and validation data but no published policy repository.
    for (const html of [profile, page('animals/' + slug + '/fossils'), simulations]) {
      assert.doesNotMatch(html, /href="https:\/\/huggingface\.co\//, slug);
    }

    const result = JSON.parse(readFileSync(new URL(`${slug}/validation.json`, studies), 'utf8'));
    for (const distance of reportedDistances(result)) {
      assert.ok(
        simulations.includes(distance) && guide.includes(distance),
        `missing measured distance ${distance} for ${slug}`,
      );
    }
    const detail = `img/animals/${slug}-detail.webp`;
    assert.ok(profile.includes(`src="/${detail}"`), `no anatomical close-up on ${slug}`);
    assert.ok(existsSync(new URL(detail, build)), `unpublished close-up: ${detail}`);

    // The initial HTML offers the GIF as a direct link. Loading the image
    // eagerly would start an animation even with reduced motion enabled.
    const assets = new Set();
    for (const content of [profile, simulations]) {
      assert.doesNotMatch(content, /<img\b[^>]*src="[^"]+\.gif"/);
      assert.ok(content.includes('href="/licenses/animal-media.txt"'));
      const links = [...content.matchAll(/<a\b[^>]*href="(\/[^"]+\.gif)"[^>]*>([\s\S]*?)<\/a>/g)];
      assert.equal(links.filter(([, , text]) => text.includes(label)).length, 1, slug);
      for (const [, href] of links) assets.add(href);
    }
    assert.equal(assets.size, 1, `Expected one bundled GIF for ${slug}`);
    const [asset] = assets;
    const replay = readFileSync(new URL(asset.slice(1), build));
    const original = readFileSync(new URL(`${slug}/${recording}`, studies));
    assert.ok(replay.equals(original), `served replay differs from src/data/studies/${slug}/${recording}`);
  });
}
