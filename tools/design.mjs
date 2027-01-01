// Vendor the shared files so builds still work offline and from a single checkout.
import {copyFileSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

const [mode, website = '../website'] = process.argv.slice(2);
if (!['--check', '--write'].includes(mode))
  throw new Error('Expected --check or --write and an optional website directory');
for (const file of [
  'src/css/mesozoic.css',
  'src/colorMode.js',
  'static/img/mesozoic-labs.svg',
  'src/components/CookieConsent/headScript.ts',
  'src/components/CookieConsent/consent.ts',
]) {
  const source = join(website, file),
    target = join('src', file.split('/').at(-1));
  if (mode === '--write') copyFileSync(source, target);
  if (!readFileSync(source).equals(readFileSync(target))) {
    console.error(`${target} differs from website/${file}. Run npm run sync:design.`);
    process.exitCode = 1;
  }
}
