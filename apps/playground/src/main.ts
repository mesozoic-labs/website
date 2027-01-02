// The page around the 3D view: the animal's name and facts, the way to the others, and the buttons.
import {setupCookieBanner} from './cookieBanner';
import {TURN_STEP} from './look';
import {findPlace, isSea} from './places';
import {sceneFor, scenes} from './scenes';
import {setupTheme} from './theme';
import {makeView} from './view';
import {animals, robot, type Entry} from './walkers';
import {description, facts, robotLine, title, walks} from './words';

const find = <E extends Element = HTMLElement>(name: string) => document.querySelector<E>(name)!;
const {who, home = './'} = document.documentElement.dataset,
  ask = new URLSearchParams(location.search),
  root = new URL(home, location.href);
const [host, tools, note, loaded] = [
  find('#view'),
  find('.tools'),
  find('.note'),
  find<HTMLProgressElement>('progress'),
];
const pause = find<HTMLButtonElement>('[data-does=pause]'),
  links = [...document.querySelectorAll<HTMLAnchorElement>('.animals a')];
const byId = (id?: string | null) => animals.find(entry => entry.id === id);
const NO_VIEW = 'Still image · 3D unavailable in this browser.';
const profile = find<HTMLAnchorElement>('.profile'),
  simulations = find<HTMLAnchorElement>('.simulations'),
  sources = find<HTMLAnchorElement>('.sources');
const feedback = find('.feedback');
const stage = find('.stage');

// The drawer shows the very same links. A native dialog handles Escape, focus and the page behind it.
const menu = find<HTMLDialogElement>('#menu');
find('#menu form').prepend(find('header .brand').cloneNode(true));
find('#menu nav').append(find('header .links').cloneNode(true));
find('#menu .links a[href]').autofocus = true;
const mobile = matchMedia('(max-width: 996px)');
const setSkyColor = setupTheme(menu, mobile);
setupCookieBanner(menu);
find('header .open-menu').addEventListener('click', () => menu.showModal());
if (typeof menu.showModal === 'function') find('header').setAttribute('data-ready', '');
menu.addEventListener('click', event => {
  if (event.target === menu && event.clientX > menu.getBoundingClientRect().right) menu.close();
});
mobile.addEventListener('change', event => {
  if (!event.matches) menu.close();
});

// The address changes with the animal, but the links in the page start from where it was opened.
document.head.prepend(Object.assign(document.createElement('base'), {href: location.href}));

// Keep a single profile link, beside the still-image notice when 3D is unavailable.
function say(text = '') {
  feedback.hidden = !text;
  note.textContent = text;
  if (text && tools.hidden) feedback.append(profile);
  else if (feedback.contains(profile)) simulations.before(profile);
}
/** Shows which animal is coming, while the old one still walks. */
function choose(id?: string) {
  for (const link of links)
    if (link.dataset.id === id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
}
/** Every animal has its own address, so links to it can be shared and the browser's way back works. */
function name({id}: Entry, how: 'pushState' | 'replaceState') {
  const {href} = new URL(`${sceneFor(id).address}/`, root);
  try {
    if (href !== location.href) history[how](null, '', href);
  } catch {
    /* Some places that show the page don't allow it. */
  }
}
/** Whether the last choice didn't load. */
let missed = false;

function start(first: Entry) {
  const view = makeView(
    host,
    {
      shown(entry) {
        const {id, about, measured} = entry;
        if (missed) {
          choose(id);
          name(entry, 'replaceState');
          missed = false;
        } // This one is here instead.
        if (document.documentElement.dataset.who !== id) {
          const scene = sceneFor(id),
            {place} = findPlace(about.place),
            swims = isSea(place),
            alone = !walks(about, swims);
          find('h1').textContent = about.name;
          find('.facts').textContent = facts({about, measured, swims});
          profile.hidden = !scene.profile;
          profile.href = scene.profile;
          profile.setAttribute('aria-label', `Animal profile for ${about.name}`);
          simulations.hidden = !scene.simulations;
          simulations.href = scene.simulations;
          simulations.setAttribute('aria-label', `Simulations for ${about.name}`);
          sources.href = about.sources;
          find('.robot').hidden = alone;
          find('.robot span').textContent = robotLine(robot!.about, alone);
          document.documentElement.toggleAttribute('data-dark', Boolean(place.dark));
          setSkyColor(place.air.high);
          find<HTMLLinkElement>('[rel=canonical]').href = scene.canonical;
          find<HTMLMetaElement>('meta[property="og:url"]').content = scene.canonical;
          const image = document.querySelector<HTMLMetaElement>('meta[property="og:image"]');
          if (image) image.content = scene.image;
          for (const meta of document.querySelectorAll<HTMLMetaElement>(
            'meta[name="description"], meta[property="og:description"]',
          ))
            meta.content = description({about, measured, swims});
        }
        // The first picture shows the animal whose page was opened. From now on the view itself says what there is to see.
        if (id !== who) document.querySelector('#view picture')?.remove();
        else document.querySelector<HTMLImageElement>('#view img')?.setAttribute('alt', '');
        document.title = title(about);
        find<HTMLMetaElement>('meta[property="og:title"]').content = document.title;
        view.canvas.setAttribute('aria-label', about.picture);
        view.canvas.classList.remove('waits');
        tools.hidden = false;
        loaded.hidden = true;
        say();
        document.documentElement.dataset.who = id;
        if (ask.has('still')) Object.assign(window, {playground: {view, ready: true}});
      },
      loading(share) {
        loaded.hidden = false;
        loaded.value = share;
        say();
      },
      paused(now) {
        const action = now ? 'Play' : 'Pause';
        pause.querySelector('span')!.textContent = action;
        pause.title = `${action} animation`;
        pause.setAttribute('aria-label', pause.title);
      },
      failed(reason, lost) {
        console.warn(reason);
        loaded.hidden = true;
        view.canvas.classList.toggle('waits', Boolean(lost || tools.hidden));
        if (lost) {
          tools.hidden = true;
          say('The 3D view has stopped. If it doesn’t come back, please load the page again.');
          return;
        } // When it comes back, it shows the last choice.
        choose(document.documentElement.dataset.who);
        missed = true; // This one is still here.
        say(
          'DecompressionStream' in window
            ? 'Something didn’t load. Please check your connection and load the page again.'
            : NO_VIEW,
        ); // Browsers before 2023 can't unpack the plants.
      },
      words() {
        const origin = stage.getBoundingClientRect().top; // Exclude the banner and account for scrolling.
        return [
          // On phones the whole bar is opaque, including the gap between the logo and Animals.
          ...(mobile.matches ? [find('header nav')] : document.querySelectorAll('header a, header .cookie-settings')),
          ...document.querySelectorAll('.kind, h1, .title p, .robot, .animals a, .hint, .tools button'),
        ].flatMap(words => {
          const range = document.createRange();
          range.selectNodeContents(words);
          const areas = words.matches('header nav') ? [words.getBoundingClientRect()] : [...range.getClientRects()];
          return areas.map(({left, top, right, bottom}) => ({
            left,
            top: top - origin,
            right,
            bottom: bottom - origin,
          }));
        });
      },
    },
    ask.has('still'),
  );
  view.canvas.classList.add('waits');
  const does: Record<string, () => void> = {
    left: () => view.look.turn(-TURN_STEP),
    right: () => view.look.turn(TURN_STEP),
    above: () => view.look.nod(),
    closer: () => view.look.zoom(1.35),
    away: () => view.look.zoom(1 / 1.35),
    pause: () => view.pause(),
  };
  for (const button of tools.querySelectorAll('button')) button.addEventListener('click', does[button.dataset.does!]);

  function go(entry: Entry) {
    choose(entry.id);
    missed = false;
    void view.show(entry);
  }
  for (const link of links)
    link.addEventListener('click', event => {
      const entry = byId(link.dataset.id);
      if (!entry || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (link.getAttribute('aria-current') && feedback.hidden) return; // If something didn't load, another click tries again.
      name(entry, 'pushState');
      go(entry);
    });
  addEventListener('popstate', () => {
    const route = scenes.find(({address}) => location.pathname.endsWith(`/${address}/`));
    go(byId(route?.id) ?? animals[0]);
  });
  go(first);
}

// Where the words don't fit into the window, as with large letters, the page scrolls. Then moving up and down must not turn the view.
const page = document.documentElement;
new ResizeObserver(() => {
  if (document.body.scrollHeight > innerHeight + 1)
    page.dataset.scrolls = stage.scrollHeight > innerHeight + 48 ? 'far' : '';
  else delete page.dataset.scrolls;
}).observe(document.body);
visualViewport?.addEventListener('resize', () => page.toggleAttribute('data-enlarged', visualViewport!.scale > 1.01));

try {
  start(byId(ask.get('who')) ?? byId(who) ?? animals[0]);
} catch (reason) {
  console.warn(reason);
  say(NO_VIEW);
}
