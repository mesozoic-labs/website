// The website and /play/ share localStorage. Docusaurus sets both theme
// attributes on the website, and this script sets them before Playground paints.
(() => {
  const root = document.documentElement;

  // Older links carried the choice in a fragment. Restore the section anchor
  // on arrival, including when following a redirect from the old subdomain.
  const incoming = /^#ml-theme=(system|light|dark)(#.*)?$/.exec(location.hash);
  if (!incoming && root.dataset.themeChoice) return;
  if (incoming) {
    const url = new URL(location.href);
    url.hash = incoming[2] || '';
    history.replaceState(history.state, '', url);
  }

  let choice = incoming?.[1];
  try {
    if (!choice) choice = localStorage.getItem('theme');
    else if (choice === 'system') localStorage.removeItem('theme');
    else localStorage.setItem('theme', choice);
  } catch {
    /* A blocked preference still works on this page. */
  }
  if (choice !== 'light' && choice !== 'dark') choice = 'system';
  root.dataset.themeChoice = choice;
  const system = matchMedia('(prefers-color-scheme: dark)');
  root.dataset.theme = choice === 'system' ? (system.matches ? 'dark' : 'light') : choice;
})();
