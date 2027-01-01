// The picture of each animal that shows until the 3D view is there, and the one for shared links:
//   npm run pictures                      all animals
//   npm run pictures -- triceratops_horridus velociraptor_mongoliensis
// It needs no graphics chip. Run it again after every change of an animal, its place or its first view.
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';
import sharp from 'sharp';
import {createServer} from 'vite';

/**
 * Name, width, height. The first is wide enough for a phone held sideways, where the animal stands right of the middle. The second is for tablets held sideways
 * and for windows that are about as wide as high. The third has the shape of the tallest window that sees its whole width, but phones are narrower and cut its
 * sides, so the robot stands in it where it stands on a phone.
 */
const SHAPES = [
    ['wide.webp', 2880, 900],
    ['middle.webp', 1440, 1080],
    ['tall.webp', 868, 1400, true],
    ['share.jpg', 1200, 630],
  ],
  PHONE = [390, 844];
const {positionals} = parseArgs({allowPositionals: true});
const isAnimal = id =>
  existsSync(`walkers/${id}/about.json`) &&
  JSON.parse(readFileSync(`walkers/${id}/about.json`, 'utf8')).kind === 'animal';
const ids = positionals.length ? positionals : readdirSync('walkers').filter(isAnimal);
for (const id of ids) if (!isAnimal(id)) throw new Error(`There is no animal walkers/${id}.`);

const server = await createServer({server: {port: 0, host: '127.0.0.1'}, logLevel: 'error'});
await server.listen();
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
try {
  for (const id of ids) {
    const page = await browser.newPage({viewport: {width: 640, height: 400}, screen: {width: 1920, height: 1080}}); // Small screens would get coarser skins and ground.
    page.on('pageerror', reason => {
      throw reason;
    });
    await page.goto(`${server.resolvedUrls.local[0]}?still&who=${id}`);
    await page.waitForFunction(() => window.playground?.ready, null, {timeout: 120_000});
    await page.addStyleTag({content: 'header, main { display: none !important; }'}); // The view makes room for words, and on a picture there are none.
    const resize = async (width, height) => {
      await page.setViewportSize({width, height});
      await page.waitForFunction(
        size => {
          const {width, height} = document.querySelector('canvas');
          return width === size[0] && height === size[1];
        },
        [width, height],
      );
    };
    for (const [name, width, height, onPhones] of SHAPES) {
      let robotAt;
      if (onPhones) {
        await resize(...PHONE);
        robotAt = await page.evaluate(() => {
          const {view} = window.playground;
          view.still(0);
          return view.inside.lane.x;
        });
      }
      await resize(width, height);
      // Drawn twice as large and made smaller, so that every edge is soft.
      const picture = await page.evaluate(place => {
        const {view} = window.playground;
        view.inside.renderer.setPixelRatio(2);
        return view.still(0, place);
      }, robotAt);
      const image = sharp(Buffer.from(picture.split(',')[1], 'base64')).resize(width, height, {kernel: 'lanczos3'});
      const {size} = await (
        name.endsWith('.jpg')
          ? image.jpeg({quality: 84, mozjpeg: true})
          : image.webp({quality: 74, effort: 6, smartSubsample: true})
      ).toFile(`walkers/${id}/${name}`);
      console.log(`walkers/${id}/${name}  ${width} x ${height}, ${Math.round(size / 1000)} kB`);
    }
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
