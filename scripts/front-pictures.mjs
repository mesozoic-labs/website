// Put a new picture on the front page, and take the pictures again that appear when someone shares a link.
//
//   node scripts/front-pictures.mjs leg=../new-leg.png     a new picture of the leg. README.md lists the names
//   node scripts/front-pictures.mjs                        only the pictures for shared links
//
// It needs a browser once: npx playwright install chromium
import {existsSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import sharp from 'sharp';

const images = fileURLToPath(new URL('../static/img/', import.meta.url));
const home = readFileSync(new URL('../src/pages/index.tsx', import.meta.url), 'utf8');

for (const [name, file] of process.argv.slice(2).map(pair => pair.split('='))) {
  const tall = name.endsWith('-tall'),
    needed = tall ? 1060 : 2880; // 2880 for screens with fine pixels
  const known = existsSync(`${images}front/${name}${tall ? '' : '-large'}.webp`) || home.includes(` picture="${name}"`); // or a new section asks for it
  if (!known) throw new Error(`There is no picture called ${name}. README.md lists the names.`);
  const picture = sharp(file),
    {width} = await picture.metadata();
  if (width < needed) throw new Error(`${file} is ${width} pixels wide. It needs ${needed}.`);
  const save = (size, ending, quality) =>
    picture.clone().resize(size).webp({quality, effort: 6}).toFile(`${images}front/${name}${ending}.webp`);
  await Promise.all(tall ? [save(1060, '', 80)] : [save(1920, '', 84), save(2880, '-large', 72)]);
}

/* What each shared page shows: a picture, and few words on its left. */
const shared = {
  home: [
    'front/half-wide-large.webp',
    'We’re building a Triceratops',
    'A walking robot, 60 cm tall and open source.',
    'Design, not built yet',
    'mist',
  ],
  triceratops: [
    'front/scale-large.webp',
    'Triceratops',
    'The animal, and the 60 cm robot that we’re building.',
    'Simulation',
  ],
  robot: [
    'front/leg-large.webp',
    'The Triceratops robot',
    'Inside the leg design and the first hardware tests we’re planning.',
    'In simulation',
    'night',
  ],
  timeline: ['front/rig-large.webp', 'Project timeline', 'Next, we measure two motors on a test table.', 'Design'],
  collaborate: [
    'front/head-large.webp',
    'Join in',
    'Review a design, test a simulation or help us interpret the fossil record.',
    'Open source',
    'night',
  ],
  brachiosaurus: [
    'animals/brachiosaurus_altithorax-anatomical.webp',
    'Brachiosaurus',
    'Which parts come from fossils, and which are inferred?',
    'Reconstruction',
    'model',
  ],
};
const data = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`;
const font = data(
  fileURLToPath(
    new URL(
      '../node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-standard-normal.woff2',
      import.meta.url,
    ),
  ),
  'font/woff2',
);
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
await Promise.all(
  Object.entries(shared).map(async ([name, [file, title, text, label, look = '']]) => {
    const page = await browser.newPage({viewport: {width: 1200, height: 630}});
    await page.setContent(`<!doctype html><style>
    @font-face { font-family: Mona; font-weight: 200 900; font-stretch: 75% 125%; src: url(${font}); }
    body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 48px 56px; display: flex; flex-direction: column; background: #e3e4e4; color: #0b0c0d; font: 500 30px/1.35 Mona; }
    img { position: absolute; z-index: -2; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 100% 60%; }
    b, h1 { font-stretch: 118%; }
    b { font-size: 26px; font-weight: 700; }
    h1 { margin: auto 0 18px; max-width: 9em; font-size: 68px; font-weight: 640; line-height: 1; letter-spacing: -.022em; text-wrap: balance; }
    p { margin: 0 0 auto; max-width: 15em; text-wrap: balance; }
    small { font-size: 22px; font-weight: 450; }
    .mist h1 { margin-top: 26px; } .mist small { color: #fff; }
    .mist::before { content: ''; position: absolute; z-index: -1; inset: 0; background: linear-gradient(transparent 80%, #0b0c0da6), linear-gradient(100deg, #e6ebedd9, #e6ebed00 60%); }
    .night { background: #000; color: #fff; }
    .model img { left: auto; right: 24px; width: 760px; object-fit: contain; }
  </style><body class="${look}"><b>Mesozoic Labs</b><h1>${title}</h1><p>${text}</p><small>${label}</small><img src="${data(images + file, 'image/webp')}">`);
    await page.evaluate(() => Promise.all([document.fonts.ready, document.images[0].decode()]));
    await sharp(await page.screenshot())
      .jpeg({quality: 86, mozjpeg: true})
      .toFile(`${images}share/${name}.jpg`);
  }),
);
await browser.close();
console.log('Done. Look at the pictures before you commit them.');
