// Gives every animal a page of its own: the same index.html with its name, its facts and its first picture.
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import type {Plugin} from 'vite';
import type {Place} from '../src/places.ts';
import type {About, Measured} from '../src/walkers.ts';
import {address, description, facts, robotLine, title} from '../src/words.ts';

/** Where the playground is published. Shared links and search engines need the full address. */
const SITE = 'https://play.mesozoiclabs.com/';
/** The pictures that show before the 3D view is there, and the one for shared links. `npm run pictures` makes them. */
const PICTURES = ['wide.webp', 'tall.webp', 'share.jpg'];

const read = <T>(path: string) => JSON.parse(readFileSync(path, 'utf8')) as T;
const animals = readdirSync('walkers').filter(id => existsSync(`walkers/${id}/about.json`))
  .map(id => ({id, about: read<About>(`walkers/${id}/about.json`), measured: read<Measured>(`walkers/${id}/measured.json`)}))
  .filter(({about}) => about.kind === 'animal').sort((a, b) => a.about.order - b.about.order)
  .map(animal => ({...animal, place: read<Place>(`places/${animal.about.place}/place.json`)}))
  .map(animal => ({...animal, swims: animal.place.ground.water > 0, address: address(animal.about), pictures: PICTURES.filter(name => existsSync(`walkers/${animal.id}/${name}`))}));
type Animal = typeof animals[number];

const escape = (text: string) => text.replace(/[&<>"]/g, sign => `&#${sign.charCodeAt(0)};`);

/** Long names have a short form for narrow windows. */
const nameOf = ({name, short}: About) => short ? `<span class="long">${escape(name)}</span><span class="short">${escape(short)}</span>` : escape(name);

/** `home` leads from the page to the first page: './', '../' or, where nobody knows how deep the address is, '/'. */
function fill(html: string, animal: Animal, home: string) {
  const {id, about, place, swims, address, pictures} = animal;
  const page = animals[0].id === id ? SITE : `${SITE}${address}/`, folder = `${home}${address}/`;
  const words: Record<string, string> = {
    id, home, name: about.name, title: title(about), description: description(animal), facts: facts(animal), sources: about.sources, robot: robotLine(swims),
    dark: place.dark ? ' data-dark' : '', color: place.air.high,
  };
  const parts: Record<string, string> = {
    links: [
      `<link rel="icon" href="${home}favicon.ico">`, `<link rel="canonical" href="${page}">`,
      ...Object.entries({type: 'website', url: page, title: words.title, description: words.description, ...pictures.includes('share.jpg') && {image: `${SITE}${address}/share.jpg`}})
        .map(([name, text]) => `<meta property="og:${name}" content="${escape(text)}">`),
      '<meta name="twitter:card" content="summary_large_image">',
    ].join('\n'),
    picture: pictures.includes('wide.webp') ? `<picture><source media="(max-aspect-ratio: 1/1)" srcset="${folder}tall.webp"><img src="${folder}wide.webp" alt="${escape(about.picture)}" fetchpriority="high"></picture>` : '',
    animals: animals.map(other => `<a href="${home}${other.address}/" data-id="${other.id}"${other.id === id ? ' aria-current="page"' : ''}>${nameOf(other.about)}</a>`).join('\n      '),
  };
  return html.replace(/<!--\{\{(\w+)\}\}-->/g, (_, name) => parts[name]).replace(/\{\{(\w+)\}\}/g, (_, name) => escape(words[name]));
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
        const asked = animals.find(({address}) => originalUrl?.startsWith(`/${address}/`));
        return fill(html, asked ?? animals[0], asked ? '../' : './');
      },
    },
    // While one works on it, `npm start` answers for all these addresses.
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const [, address, name] = /^\/([^/?]+)\/([^/?]*)(\?.*)?$/.exec(request.url ?? '') ?? [], animal = animals.find(other => other.address === address);
        if (animal && !name) request.url = '/index.html';
        else if (animal?.pictures.includes(name)) { response.end(readFileSync(`walkers/${animal.id}/${name}`)); return; }
        next();
      });
    },
    generateBundle() {
      // Whoever asks for a page that doesn't exist sees the first animal.
      this.emitFile({type: 'asset', fileName: '404.html', source: fill(page.replaceAll('="./assets/', '="/assets/'), animals[0], '/')});
      for (const animal of animals) {
        this.emitFile({type: 'asset', fileName: `${animal.address}/index.html`, source: fill(page.replaceAll('="./assets/', '="../assets/'), animal, '../')});
        for (const name of animal.pictures) this.emitFile({type: 'asset', fileName: `${animal.address}/${name}`, source: readFileSync(`walkers/${animal.id}/${name}`)});
      }
    },
  };
}
