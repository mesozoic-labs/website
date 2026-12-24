// Take the still pictures of the exhibits under /play: what visitors see while a 3D model loads (poster.webp, and
// poster-dark.webp for the dark theme), and what appears when someone shares a link (share.jpg).
//
//   node scripts/exhibit-pictures.mjs             of every exhibit
//   node scripts/exhibit-pictures.mjs NAME...     only of these folders in static/exhibits
//
// It runs the site by itself for a moment. It needs a browser once: npx playwright install chromium
import {spawn} from 'node:child_process';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import sharp from 'sharp';

const root = fileURLToPath(new URL('..', import.meta.url)), port = 4174, site = `http://127.0.0.1:${port}`;
const folder = name => `${root}static/exhibits/${name}/`;
const names = process.argv.length > 2 ? process.argv.slice(2) : readdirSync(root + 'static/exhibits').filter(name => existsSync(folder(name) + 'exhibit.json'));

const server = spawn(process.execPath, ['node_modules/@docusaurus/core/bin/docusaurus.mjs', 'start', '--no-open', '--host', '127.0.0.1', '--port', String(port)], {cwd: root, stdio: ['ignore', 'ignore', 'inherit']});
process.on('exit', () => server.kill());
process.on('SIGINT', () => process.exit(1));

for (let tries = 0; ; tries++) {
  if (server.exitCode !== null || tries > 240) throw new Error('The site did not start.');
  if (await fetch(site).then(answer => answer.ok, () => false)) break;
  await new Promise(done => setTimeout(done, 500));
}

const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader']});
/** The first moment of an exhibit, in a window of the given size. Everything is drawn at twice that size. */
async function take(name, colorScheme, width, height, hide) {
  const page = await browser.newPage({viewport: {width: 1600, height: 900}, deviceScaleFactor: 2, colorScheme}), errors = [];
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  // The page's clock stands still, so that the exhibit waits at its first moment.
  await page.clock.install({time: 0});
  await page.clock.pauseAt(1000);
  await page.goto(`${site}/play/${name}`);
  await page.addStyleTag({content: `
    div:has(> [data-drawn]) { position: fixed !important; inset: 0 auto auto 0 !important; width: ${width}px !important; height: ${height}px !important; margin: 0 !important; border-radius: 0 !important; z-index: 9999 !important; }
    ${hide} { visibility: hidden !important; }`});
  const failed = page.locator('div:has(> [data-drawn]) > [role="alert"]');
  await page.locator('[data-drawn="true"]').or(failed).first().waitFor({state: 'attached', timeout: 120_000});
  if (await failed.count()) throw new Error(`The 3D model of ${name} didn’t load.\n${errors.join('\n')}`);
  await page.clock.runFor(100);
  await page.waitForTimeout(1500);
  const picture = await page.screenshot({clip: {x: 0, y: 0, width, height}});
  await page.close();
  return sharp(picture);
}
// The page cuts off what doesn't fit into a window. A long animal is as wide in every window, so its picture is square and
// loses strips above and below. A robot or a short animal is as tall in every window, so its picture is wide and loses strips
// at the sides.
const everything = 'div:has(> [data-drawn]) > :not([data-drawn])', buttons = 'div:has(> [data-drawn]) > [role="group"]';
await Promise.all(names.flatMap(name => {
  const body = folder(name) + 'body.json', {front, back} = existsSync(body) ? JSON.parse(readFileSync(body, 'utf8')).size : {front: 0, back: 0};
  const width = front - back > 2.5 ? 600 : 1600, small = {quality: 78, effort: 6};
  return [
    take(name, 'light', width, 600, everything).then(picture => picture.webp(small).toFile(folder(name) + 'poster.webp')),
    take(name, 'dark', width, 600, everything).then(picture => picture.webp(small).toFile(folder(name) + 'poster-dark.webp')),
    take(name, 'light', 600, 315, buttons).then(picture => picture.jpeg({quality: 86, mozjpeg: true}).toFile(folder(name) + 'share.jpg')),
  ];
}));
await browser.close();
console.log(`Took the pictures of ${names.join(', ')}. Look at them before you commit them.`);
process.exit();
