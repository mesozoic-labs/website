// Inspect the static output too. A rotating specimen is not a player for a recorded trial.
import assert from 'node:assert/strict';
import {readdirSync, readFileSync, statSync} from 'node:fs';
import {test} from 'node:test';

const build = new URL('../../build/', import.meta.url);

test('each profile links to the species repository outside both panels, even before a release', () => {
  const profiles = new URL('animals/', build);
  const aliases = {stegosaurus: 'stegosaurus_stenops', triceratops: 'triceratops_horridus'};
  for (const file of readdirSync(profiles).filter(name => name.endsWith('.html'))) {
    const slug = file.slice(0, -5);
    const species = aliases[slug] ?? slug;
    const html = readFileSync(new URL(file, profiles), 'utf8');
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
    assert.ok(main, file);
    const links = [...main.matchAll(/href="(https:\/\/huggingface\.co\/[^"]+)"/g)];
    assert.deepEqual(
      links.map(match => match[1]),
      [`https://huggingface.co/mesozoic-labs/${species.replaceAll('_', '-')}-anatomical-ppo`],
      file,
    );
    assert.ok(
      links[0].index > main.lastIndexOf('role="tabpanel"') && links[0].index > main.lastIndexOf('</div>'),
      file,
    );
  }
});

function recordings(html) {
  return [...html.matchAll(/<(?:video\b(?=[^>]*\scontrols\b)|img\b)[^>]*\ssrc="([^"]+\.(?:mp4|gif))"/g)].map(
    ([, src]) => src,
  );
}

test('recordings on animal profiles are inside closed replay choices', () => {
  const profiles = new URL('animals/', build);
  let count = 0;
  for (const file of readdirSync(profiles).filter(name => name.endsWith('.html'))) {
    const html = readFileSync(new URL(file, profiles), 'utf8');
    const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
    assert.ok(main, file);
    assert.doesNotMatch(main, /href="\/videos\/[^"]+\.mp4"/, 'A profile bypasses its behavior: ' + file);
    assert.equal(main.match(/role="tab"/g)?.length, 2, file);
    const media = recordings(main);
    const [overview, behaviors] = main.split('role="tabpanel"').slice(1);
    assert.deepEqual(recordings(overview), [], file);
    assert.deepEqual(recordings(behaviors), media, file);
    assert.match(behaviors, /data-status="[^"]+">(Preview|Ready)<\/span>/, file);
    const choices = [...main.matchAll(/<details\b([^>]*)>([\s\S]*?)<\/details>/g)];
    const enclosed = [];
    for (const [, attributes, contents] of choices) {
      const sources = recordings(contents);
      if (!sources.length) continue;
      assert.doesNotMatch(attributes, /\sopen\b/, file);
      assert.match(contents, /<summary\b/, file);
      for (const src of sources) {
        if (src.startsWith('/')) {
          const asset = statSync(new URL(src.slice(1), build));
          assert.ok(asset.isFile() && asset.size > 0, src);
        }
      }
      enclosed.push(...sources);
    }
    assert.deepEqual(enclosed, media, `Recording outside a closed choice in ${file}`);
    count += media.length;
  }
  assert.ok(count > 0, 'No recordings found on animal profiles');
});
