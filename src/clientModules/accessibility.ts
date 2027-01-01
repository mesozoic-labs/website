import type {ClientModule} from '@docusaurus/types';
import nprogress from 'nprogress';

// NProgress appends its template directly to the body, outside the page
// landmarks. Give the indicator its own region and use a class for its selector.
nprogress.configure({
  barSelector: '.bar',
  template: `<div role="region" aria-label="Page navigation">
    <div class="bar" role="progressbar" aria-label="Loading page"><div class="peg"></div></div>
  </div>`,
});

// Infima gives wide tables their own horizontal scrollbar. Only add a tab
// stop when there is actually something to scroll, including after zoom.
function watchTables() {
  const tables = document.querySelectorAll<HTMLTableElement>('main table');
  if (!tables.length) return;
  const observer = new ResizeObserver(entries => {
    for (const {target} of entries) {
      if (target.scrollWidth > target.clientWidth) target.setAttribute('tabindex', '0');
      else target.removeAttribute('tabindex');
    }
  });
  tables.forEach(table => observer.observe(table));
  return observer;
}

let tableObserver: ResizeObserver | undefined;

// Collapsible sidebar categories without a URL are rendered as links with
// role="button". The browser already handles Enter, but not Space.
function activateCategory(event: KeyboardEvent) {
  if (
    event.key === ' ' &&
    event.target instanceof HTMLAnchorElement &&
    event.target.matches('.menu__link[role="button"]')
  ) {
    event.preventDefault();
    if (!event.repeat) event.target.click();
  }
}

const accessibility: ClientModule = {
  onRouteDidUpdate({location, previousLocation}) {
    if (!previousLocation) document.addEventListener('keydown', activateCategory);
    tableObserver?.disconnect();
    tableObserver = watchTables();

    if (!previousLocation) return;
    const pageChanged = location.pathname !== previousLocation.pathname;
    // Two links can lead to one section, so the second one leaves the address as it is. A new filter only changes the part after "?".
    const sectionChosen =
      location.hash && (location.hash !== previousLocation.hash || location.search === previousLocation.search);
    if (!pageChanged && !sectionChosen) return;

    // Docusaurus scrolls the new route before this callback. Keep the next
    // Tab at that destination, including for same-page section links.
    const anchor = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const destination = anchor ?? document.querySelector('main');
    if (destination) {
      if (destination.tabIndex < 0) destination.tabIndex = -1;
      destination.focus({preventScroll: true});
    }
  },
};

export default accessibility;
