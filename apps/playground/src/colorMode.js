// Inlined before the first paint on both sites. Docusaurus already sets the
// two theme attributes on the website. Playground uses the same local key.
(() => {
  const root = document.documentElement;
  const modes = ['system', 'light', 'dark'];
  const system = matchMedia('(prefers-color-scheme: dark)');
  const website = 'https://mesozoiclabs.com';
  const playground = 'https://play.mesozoiclabs.com';
  const otherSite = root.hasAttribute('data-who') ? website : playground;

  // Only a link between the two sites carries the choice. Keep it out of
  // requests, preserve section links and restore the canonical URL at once.
  const incoming = /^#ml-theme=(system|light|dark)(#.*)?$/.exec(location.hash);
  if (incoming) {
    const url = new URL(location.href);
    url.hash = incoming[2] || '';
    history.replaceState(history.state, '', url);
  }
  if (incoming || !root.dataset.themeChoice) {
    let choice = incoming?.[1];
    try {
      if (!choice) choice = localStorage.getItem('theme');
      else if (choice === 'system') localStorage.removeItem('theme');
      else localStorage.setItem('theme', choice);
    } catch {
      /* A blocked preference still works on this page. */
    }
    if (!modes.includes(choice)) choice = 'system';
    root.dataset.themeChoice = choice;
    root.dataset.theme = choice === 'system' ? (system.matches ? 'dark' : 'light') : choice;
  }

  function carryMode(event) {
    if (event.defaultPrevented || event.button > 1) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.origin !== otherSite || !modes.includes(root.dataset.themeChoice)) return;
    const href = link.href;
    link.hash = 'ml-theme=' + root.dataset.themeChoice + link.hash;
    const temporary = link.href;
    setTimeout(() => {
      if (link.href === temporary) link.href = href;
    }, 0);
  }
  document.addEventListener('click', carryMode);
  document.addEventListener('auxclick', carryMode);
})();
