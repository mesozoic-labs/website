// The picture of each animal that shows until the 3D view is there, and the one for shared links:
//   npm run pictures                      all animals
//   npm run pictures -- triceratops_horridus velociraptor_mongoliensis
// It needs no graphics chip. Run it again after every change of an animal, its place or its first view.
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';
import sharp from 'sharp';
import {createServer} from 'vite';

/** Name, width, height. The first is wide enough for a phone held sideways, where the animal stands right of the middle. The second has the shape of the tallest window that sees its whole width. */
const SHAPES = [['wide.webp', 2880, 900], ['tall.webp', 868, 1400], ['share.jpg', 1200, 630]];
const {positionals} = parseArgs({allowPositionals: true});
const isAnimal = id => existsSync(`walkers/${id}/about.json`) && JSON.parse(readFileSync(`walkers/${id}/about.json`, 'utf8')).kind === 'animal';
const ids = positionals.length ? positionals : readdirSync('walkers').filter(isAnimal);
for (const id of ids) if (!isAnimal(id)) throw new Error(`There is no animal walkers/${id}.`);

const server = await createServer({server: {port: 0, host: '127.0.0.1'}, logLevel: 'error'});
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
try {
  for (const id of ids) {
    const page = await browser.newPage({viewport: {width: 640, height: 400}});
    page.on('pageerror', reason => { throw reason; });
    await page.goto(`${server.resolvedUrls.local[0]}?still&who=${id}`);
    await page.waitForFunction(() => window.playground?.ready, null, {timeout: 120_000});
    for (const [name, width, height] of SHAPES) {
      await page.setViewportSize({width, height});
      await page.waitForFunction(size => document.querySelector('canvas').width === size, width);
      // Drawn twice as large and made smaller, so that every edge is soft.
      const picture = await page.evaluate(() => { const {renderer} = window.playground.view.inside; renderer.setPixelRatio(2); return window.playground.view.still(0); });
      const image = sharp(Buffer.from(picture.split(',')[1], 'base64')).resize(width, height, {kernel: 'lanczos3'});
      const {size} = await (name.endsWith('.jpg') ? image.jpeg({quality: 84, mozjpeg: true}) : image.webp({quality: 74, effort: 6, smartSubsample: true})).toFile(`walkers/${id}/${name}`);
      console.log(`walkers/${id}/${name}  ${width} x ${height}, ${Math.round(size / 1000)} kB`);
    }
    await page.close();
  }
} finally { await browser.close(); await server.close(); }
