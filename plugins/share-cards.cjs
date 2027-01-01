// Root supplies route-specific image URLs. Render only those that survived page overrides.
const {mkdir, readFile, readdir} = require('node:fs/promises');
const {join, dirname} = require('node:path');
const sharp = require('sharp');
const fossilCards = require('../src/data/fossil-cards.json');

function specimen(route, files) {
  if (route === 'animals/stegosaurus/simulations') return 'stegosaurus_stenops-anatomical.webp';
  const species = route.split('/').find(part => files.some(file => file.startsWith(part + '-')));
  const variant = route.endsWith('/robot') ? 'robot' : 'anatomical';
  if (species) {
    if (species === 'keuppia_levante') return 'keuppia_levante-robot.webp';
    const preferred = species + '-' + variant + '.webp';
    if (files.includes(preferred)) return preferred;
    if (species === 'triceratops_horridus' && route.endsWith('/anatomical')) return 'triceratops-anatomical.webp';
    return files.find(file => file.startsWith(species + '-') && file.endsWith('.webp'));
  }
  if (route === 'docs/aquatic-models') return 'nanaimoteuthis_haggarti-anatomical.webp';
  if (route === 'docs/flight-models') return 'quetzalcoatlus_northropi-anatomical.webp';
  if (route.startsWith('blog')) return 'tyrannosaurus_rex-anatomical.webp';
  if (route.startsWith('docs')) return 'brachiosaurus_altithorax-anatomical.webp';
  return 'velociraptor_mongoliensis-anatomical.webp';
}

async function render(outDir, route, title, files) {
  const folder = join(outDir, 'img');
  const file = join(folder, 'cards', route + '.jpg');
  const study = fossilCards['/' + route];
  const image = study
    ? join(folder, 'fossils', study.image + '.webp')
    : join(folder, 'animals', specimen(route, files));
  const picture = await sharp(image).resize(1020, 393, {fit: 'inside'}).png().toBuffer({resolveWithObject: true});
  const section = {animals: 'Animals', docs: 'Documentation', blog: 'Lab notes'}[route.split('/')[0]];
  const size = Math.min(76, Math.floor(1600 / title.length));
  const label = Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
    <rect x="64" y="52" width="56" height="9" fill="#fa791b"/>
    <g font-family="DejaVu Sans, sans-serif" font-weight="bold" fill="#111">
      <text x="142" y="67" font-size="29">Mesozoic Labs · ${section}</text>
      <text x="60" y="164" font-size="${size}">${title}</text>
      ${study ? `<text x="60" y="606" font-size="18" font-weight="normal">${study.credit.replaceAll('&', '&amp;')}</text>` : ''}
    </g></svg>`);
  await mkdir(dirname(file), {recursive: true});
  await sharp({create: {width: 1200, height: 630, channels: 3, background: '#ebedec'}})
    .composite([
      {
        input: picture.data,
        left: Math.floor((1200 - picture.info.width) / 2),
        top: Math.floor(394 - picture.info.height / 2),
      },
      {input: label},
    ])
    .jpeg({quality: 90})
    .toFile(file);
}

module.exports = () => ({
  name: 'share-cards',
  async postBuild({outDir}) {
    const files = await readdir(join(outDir, 'img', 'animals'));
    for (const path of await readdir(outDir, {recursive: true})) {
      if (!path.endsWith('.html')) continue;
      const html = await readFile(join(outDir, path), 'utf8');
      const route = path.slice(0, -5);
      if (!html.includes('/img/cards/' + route + '.jpg')) continue;
      const title = html.match(/<title[^>]*>([^<]+) \| Mesozoic Labs<\/title>/)?.[1];
      if (!title) throw new Error('Missing share card title for ' + route);
      await render(outDir, route, title.replaceAll('&quot;', '"').replaceAll('&#x27;', "'"), files);
    }
  },
});
