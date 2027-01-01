// Vendor the shared files so builds still work offline and from a single checkout.
import {copyFileSync, readFileSync} from 'node:fs';
import {basename, join} from 'node:path';

const [mode, website = '../website'] = process.argv.slice(2);
if (!['--check', '--write'].includes(mode))
  throw new Error('Expected --check or --write and an optional website directory');
for (const [file, folder] of [
  ['src/css/mesozoic.css', 'src'],
  ['src/colorMode.js', 'src'],
  ['src/data/navigation.json', 'src'],
  ['static/img/mesozoic-labs.svg', 'src'],
  ['static/img/cookie.svg', 'src'],
  ['static/favicon.ico', 'public'],
  ['static/apple-touch-icon.png', 'public'],
  ['src/components/CookieConsent/headScript.ts', 'src'],
  ['src/components/CookieConsent/consent.ts', 'src'],
]) {
  const source = join(website, file),
    target = join(folder, basename(file));
  if (mode === '--write') copyFileSync(source, target);
  if (!readFileSync(source).equals(readFileSync(target))) {
    console.error(`${target} differs from website/${file}. Run npm run sync:design.`);
    process.exitCode = 1;
  }
}
