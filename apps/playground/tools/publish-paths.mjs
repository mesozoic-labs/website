// Cloudflare serves dist/ on two routes. The apex sends only /play/* here.
// Old bookmarks on play.mesozoiclabs.com arrive without the prefix.
import {copyFileSync, readFileSync, writeFileSync} from 'node:fs';
import catalog from '../../../src/data/scenes.json' with {type: 'json'};

const {animals, playground} = catalog;
const rules = [readFileSync('public/_redirects', 'utf8').trimEnd(), `/ ${playground} 301`];
for (const {slug} of animals) {
  rules.push(`/${slug} ${playground}${slug}/ 301`, `/${slug}/ ${playground}${slug}/ 301`);
}
for (const {slug} of animals) rules.push(`/${slug}/* ${playground}${slug}/:splat 301`);
writeFileSync('dist/_redirects', rules.join('\n') + '\n');
copyFileSync('public/404.html', 'dist/404.html');
