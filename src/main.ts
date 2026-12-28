// The page around the 3D view: the animal's name and facts, the way to the others, and the buttons.
import {findPlace, isSea} from './places';
import {makeView} from './view';
import {animals, type Entry} from './walkers';
import {address, facts, robotLine, title} from './words';

const find = <E extends Element = HTMLElement>(name: string) => document.querySelector<E>(name)!;
const {who, home = './'} = document.documentElement.dataset, ask = new URLSearchParams(location.search), root = new URL(home, location.href);
const [host, tools, note, loaded] = [find('#view'), find('.tools'), find('.note'), find<HTMLProgressElement>('progress')];
const pause = find<HTMLButtonElement>('[data-does=pause]'), links = [...document.querySelectorAll<HTMLAnchorElement>('.animals a')];
const byId = (id?: string | null) => animals.find(entry => entry.id === id);

function say(text = '') { note.hidden = !text; note.textContent = text; }
/** Shows which animal is coming, while the old one still walks. */
function choose({id}: Entry) { for (const link of links) if (link.dataset.id === id) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current'); }

function start(first: Entry) {
  const view = makeView(host, {
    shown({id, about, measured}) {
      if (find('h1').textContent !== about.name) {
        const {place} = findPlace(about.place), swims = isSea(place);
        find('h1').textContent = about.name; find('.facts').textContent = facts({about, measured, swims});
        find<HTMLAnchorElement>('.sources').href = about.sources; find('.robot span').textContent = robotLine(swims);
        document.documentElement.toggleAttribute('data-dark', Boolean(place.dark)); find<HTMLMetaElement>('[name=theme-color]').content = place.air.high;
      }
      if (id !== who) document.querySelector('#view picture')?.remove(); // It shows the animal whose page was opened.
      document.title = title(about);
      view.canvas.setAttribute('aria-label', `${about.picture} Arrow keys turn the view, plus and minus change the distance.`);
      view.canvas.classList.remove('waits'); tools.hidden = false; loaded.hidden = true; say();
      document.documentElement.dataset.who = id;
      if (ask.has('still')) Object.assign(window, {playground: {view, ready: true}});
    },
    loading(share) { loaded.hidden = false; loaded.value = share; },
    paused(now) { pause.setAttribute('aria-label', now ? 'Continue' : 'Pause'); },
    failed(reason, lost) {
      console.warn(reason);
      loaded.hidden = true; view.canvas.classList.toggle('waits', Boolean(lost || tools.hidden));
      say(lost ? 'The 3D view has stopped. If it doesn’t come back, please load the page again.' : 'Something didn’t load. Please check your connection and load the page again.');
    },
  }, ask.has('still'));
  view.canvas.classList.add('waits');
  // Where the words don't fit into the window, as with large letters, the page scrolls. Then moving up and down must not turn the view.
  new ResizeObserver(() => view.canvas.classList.toggle('scrolls', document.body.scrollHeight > innerHeight + 1)).observe(document.body);

  const does: Record<string, () => void> = {
    left: () => view.look.turn(-30), right: () => view.look.turn(30), closer: () => view.look.zoom(1.35), away: () => view.look.zoom(1 / 1.35), pause: () => view.pause(),
  };
  for (const button of tools.querySelectorAll('button')) button.addEventListener('click', does[button.dataset.does!]);

  // Every animal has its own address, so links to it can be shared and the browser's way back works.
  function go(entry: Entry) { choose(entry); void view.show(entry); }
  for (const link of links) link.addEventListener('click', event => {
    const entry = byId(link.dataset.id);
    if (!entry || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.getAttribute('aria-current')) return;
    try { history.pushState(null, '', new URL(`${address(entry.about)}/`, root)); } catch { /* Some places that show the page don't allow it. */ }
    go(entry);
  });
  addEventListener('popstate', () => {
    const entry = animals.find(({about}) => location.pathname.endsWith(`/${address(about)}/`)) ?? animals[0];
    go(entry);
  });
  go(first);
}

try { start(byId(ask.get('who')) ?? byId(who) ?? animals[0]); }
catch (reason) { console.warn(reason); say('This browser can’t show the 3D view, so here is a picture of it.'); }
