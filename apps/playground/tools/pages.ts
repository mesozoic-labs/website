// Gives every animal a page of its own: the same index.html with its name, its facts and its first picture.
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {crc32} from 'node:zlib';
import type {Plugin} from 'vite';
import {consentHeadScript, measurementIdFor} from '../../../src/components/CookieConsent/headScript.ts';
import menu from '../../../src/data/navigation.json' with {type: 'json'};
import type {Place} from '../src/places.ts';
import {scenes} from '../src/scenes.ts';
import type {About, Measured} from '../src/walkers.ts';
import {description, facts, profileLabel, robotLine, title, walks} from '../src/words.ts';

const colorMode = readFileSync('../../src/colorMode.js', 'utf8');
const measurementId = measurementIdFor(process.env);
const analytics = measurementId ? `<script>${consentHeadScript(measurementId)}</script>` : '';
/** Shared website icons. Inline so they follow the color of the scene. */
const wordmark = readFileSync('../../static/img/mesozoic-labs.svg', 'utf8').trim();
const cookie = readFileSync('../../static/img/cookie.svg', 'utf8').trim();
const icons = new Map([
  ['favicon.ico', readFileSync('../../static/favicon.ico')],
  ['apple-touch-icon.png', readFileSync('../../static/apple-touch-icon.png')],
]);
const favicon = `favicon.ico?v=${crc32(icons.get('favicon.ico')!).toString(16)}`;
/** The pictures that show before the 3D view is there, and the one for shared links. `npm run pictures` makes them. */
const PICTURES = ['wide.webp', 'middle.webp', 'tall.webp', 'share.jpg'];

/** What the site hands out of others. Their licenses ask to go with it. */
const OTHERS = ['three/LICENSE', 'meshoptimizer/LICENSE.md', '@fontsource-variable/mona-sans/LICENSE'];

function read<T>(path: string) {
  if (!existsSync(path)) throw new Error(`${path} is missing. README.md says what makes it.`);
  try {
    return JSON.parse(readFileSync(path, 'utf8')) as T;
  } catch (reason) {
    throw new Error(`${path}: ${(reason as Error).message}`, {cause: reason});
  }
}
const walkers = readdirSync('walkers')
  .filter(id => existsSync(`walkers/${id}/about.json`))
  .map(id => ({
    id,
    about: read<About>(`walkers/${id}/about.json`),
    measured: read<Measured>(`walkers/${id}/measured.json`),
  }));
const robot = walkers.find(({about}) => about.kind === 'robot')!.about;
const animals = scenes.map(scene => {
  const animal = walkers.find(({id}) => id === scene.id);
  if (animal?.about.kind !== 'animal') throw new Error(`Missing animal in walkers/${scene.id}`);
  const place = read<Place>(`places/${animal.about.place}/place.json`);
  return {
    ...animal,
    ...scene,
    place,
    swims: place.ground.water > 0,
    pictures: PICTURES.filter(name => existsSync(`walkers/${animal.id}/${name}`)),
  };
});
type Animal = (typeof animals)[number];

const escape = (text: string) => text.replace(/[&<>"]/g, sign => `&#${sign.charCodeAt(0)};`);

// Build the shared menu into each page, including the version without JavaScript.
const navigation = menu.items
  .map(item => {
    const label = escape(item.label);
    if (item.playground) return `<a class="here" aria-current="page">${label}</a>`;
    if (!item.path) throw new Error(`Missing navigation path for ${item.label}`);
    const shortcut = item.mobileShortcut ? ' class="nav-animals"' : '';
    return `<a${shortcut} href="${escape(new URL(item.path, menu.website).href)}">${label}</a>`;
  })
  .join('\n');

/** Long names have a short form for narrow windows. */
const nameOf = ({name, short}: About) =>
  short ? `<span class="long">${escape(name)}</span><span class="short">${escape(short)}</span>` : escape(name);

function fill(html: string, animal: Animal) {
  const home = '/play/';
  const {id, about, place, address, pictures, profile, canonical, image} = animal;
  const folder = `${home}${address}/`;
  const alone = !walks(about, animal.swims);
  const words: Record<string, string> = {
    website: menu.website,
    preferences: menu.preferences,
    id,
    home,
    name: about.name,
    title: title(about),
    description: description(animal),
    facts: facts(animal),
    sources: about.sources,
    robot: robotLine(robot, alone),
    profile,
    profileLabel: profileLabel(about),
    profileText: about.study ?? 'Animal profile',
    hideRobot: alone ? 'hidden' : '',
    hideProfile: profile ? '' : 'hidden',
    dark: place.dark ? 'data-dark' : '',
    color: place.air.high,
  };
  const parts: Record<string, string> = {
    navigation,
    wordmark,
    cookie,
    colorMode: `<script>${colorMode}</script>` + analytics,
    links: [
      `<link rel="icon" href="${home}${favicon}">`,
      `<link rel="apple-touch-icon" sizes="180x180" href="${home}apple-touch-icon.png">`,
      `<link rel="canonical" href="${canonical}">`,
      ...Object.entries({
        type: 'website',
        url: canonical,
        title: words.title,
        description: words.description,
        ...(pictures.includes('share.jpg') && {image}),
      }).map(([name, text]) => `<meta property="og:${name}" content="${escape(text)}">`),
      '<meta name="twitter:card" content="summary_large_image">',
    ].join('\n'),
    picture: pictures.includes('wide.webp')
      ? `<picture><source media="(max-aspect-ratio: 5/6)" srcset="${folder}tall.webp"><source media="(max-aspect-ratio: 3/2)" srcset="${folder}middle.webp"><img src="${folder}wide.webp" alt="${escape(about.picture)}" fetchpriority="high"></picture>`
      : '',
    animals: animals
      .map(
        other =>
          `<a href="${home}${other.address}/" data-id="${other.id}"${other.id === id ? ' aria-current="page"' : ''}>${nameOf(other.about)}</a>`,
      )
      .join('\n      '),
  };
  return html
    .replace(/^<!-- .*-->\n/m, '')
    .replace(/<!--\{\{(\w+)\}\}-->/g, (_, name) => parts[name])
    .replace(/\{\{(\w+)\}\}/g, (_, name) => escape(words[name]));
}

export function pages(): Plugin {
  let page = '';
  return {
    name: 'a page for each animal',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, {originalUrl}) {
        page = html;
        const asked = animals.find(({address}) => originalUrl?.startsWith(`/play/${address}/`));
        return fill(html, asked ?? animals[0]);
      },
    },
    // While one works on it, `npm start` answers for all these addresses.
    configureServer(server) {
      // The folders are read once. When somebody changes the words in them or adds one, the server starts again.
      server.watcher.on('all', (_, path) => {
        if (/[\\/](walkers|places)[\\/][^\\/]+[\\/](about|measured|place)\.json$/.test(path)) void server.restart();
      });
      server.middlewares.use((request, response, next) => {
        const path = (request.url ?? '').split('?')[0];
        const icon = icons.get(path.slice('/play/'.length));
        if (path.startsWith('/play/') && icon) {
          response.setHeader('Content-Type', path.endsWith('.ico') ? 'image/x-icon' : 'image/png');
          response.end(icon);
          return;
        }
        const [, address, name] = /^\/play\/([^/]+)\/([^/]*)$/.exec(path) ?? [],
          animal = animals.find(other => other.address === address);
        if (animal && !name) request.url = '/play/index.html';
        else if (animal?.pictures.includes(name)) {
          response.end(readFileSync(`walkers/${animal.id}/${name}`));
          return;
        }
        next();
      });
    },
    generateBundle() {
      for (const [fileName, source] of icons) this.emitFile({type: 'asset', fileName, source});
      this.emitFile({
        type: 'asset',
        fileName: 'licenses.txt',
        source: [
          ...walkers
            .map(({id}) => `walkers/${id}/NOTICE`)
            .filter(path => existsSync(path))
            .map(path => readFileSync(path, 'utf8')),
          ...OTHERS.map(
            path => `${path.replace(/\/[^/]*$/, '')}\n\n${readFileSync(`node_modules/${path}`, 'utf8').trim()}\n`,
          ),
        ].join(`\n${'-'.repeat(80)}\n\n`),
      });
      for (const animal of animals) {
        this.emitFile({
          type: 'asset',
          fileName: `${animal.address}/index.html`,
          source: fill(page, animal),
        });
        for (const name of animal.pictures)
          this.emitFile({
            type: 'asset',
            fileName: `${animal.address}/${name}`,
            source: readFileSync(`walkers/${animal.id}/${name}`),
          });
      }
    },
  };
}
