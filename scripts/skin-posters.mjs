// Render all profile skins, or just the ones named, e.g. node scripts/skin-posters.mjs quetzalcoatlus
// Requires npx playwright install chromium. The same viewer runs in the browser on the profile.
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import sharp from 'sharp';
import catalog from '../src/data/scenes.json' with {type: 'json'};
import cards from '../src/data/fossil-cards.json' with {type: 'json'};

const skins = catalog.animals.map(({profile}) => cards['/animals/' + profile]?.image).filter(Boolean);
if (new Set(skins).size !== skins.length) throw new Error('Each profile needs a unique skin image key');
const selected = process.argv.slice(2);
for (const name of selected) if (!skins.includes(name)) throw new Error('Unknown skin: ' + name);

const local = path => fileURLToPath(new URL('..' + path, import.meta.url));
const viewer = '/src/components/FossilStudy/viewer.ts';
const width = 1440,
  height = 720,
  scale = 2;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
});
try {
  const page = await browser.newPage({viewport: {width, height}, deviceScaleFactor: scale});
  // Serve just the viewer and its dependencies from this checkout, without a site build.
  await page.route('**/*', route => {
    const {hostname, pathname} = new URL(route.request().url());
    if (hostname !== 'viewer.test') return route.abort();
    if (pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><style>body{margin:0;height:100vh}</style>
        <script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><body>`,
      });
    if (pathname === viewer)
      return route.fulfill({
        contentType: 'text/javascript',
        body: stripTypeScriptTypes(readFileSync(local(viewer), 'utf8')),
      });
    if (pathname.startsWith('/node_modules/three/') || pathname.startsWith('/apps/playground/walkers/'))
      return route.fulfill({path: local(pathname)});
    return route.abort();
  });
  await page.goto('https://viewer.test/');
  for (const name of selected.length ? selected : skins) {
    const png = await page.evaluate(
      async ({viewer, name}) => {
        const {openViewer} = await import(viewer);
        const host = globalThis.document.body;
        const model = await openViewer(name, host, new AbortController().signal);
        try {
          return host.querySelector('canvas').toDataURL();
        } finally {
          model.dispose();
        }
      },
      {viewer, name},
    );
    const image = sharp(Buffer.from(png.split(',')[1], 'base64'));
    const {info} = await image.clone().trim().toBuffer({resolveWithObject: true});
    const x = -info.trimOffsetLeft,
      y = -info.trimOffsetTop;
    if (Math.min(x, y, width * scale - x - info.width, height * scale - y - info.height) < 16 * scale)
      throw new Error(name + ' needs more space around the model');
    await image
      .resize(width, height)
      .webp({quality: 94, effort: 6})
      .toFile(local('/static/img/fossils/' + name + '.webp'));
  }
} finally {
  await browser.close();
}
