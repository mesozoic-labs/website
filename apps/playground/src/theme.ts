// The inline script supplies the initial choice before the first paint.
// Match Docusaurus's System → Light → Dark → System cycle in both menus.
export function setupTheme(menu: HTMLDialogElement, mobile: MediaQueryList) {
  const page = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const bar = document.querySelector<HTMLMetaElement>('meta[name=theme-color]')!;
  let sky = bar.content;
  function setSkyColor(color: string) {
    sky = color;
    // The browser chrome meets the solid menu on phones and the sky on desktop.
    bar.content = mobile.matches
      ? getComputedStyle(page).getPropertyValue('--ml-surface').trim()
      : page.dataset.theme === 'dark'
        ? '#101b24'
        : sky;
  }
  mobile.addEventListener('change', () => setSkyColor(sky));
  const toggle = document.querySelector<HTMLElement>('header .ml-mode')!;
  menu.querySelector('form button')!.before(toggle.cloneNode(true));
  const toggles = document.querySelectorAll<HTMLElement>('.ml-mode');

  function apply(choice?: string | null) {
    const mode = choice === 'light' || choice === 'dark' ? choice : 'system';
    page.dataset.themeChoice = mode;
    page.dataset.theme = mode === 'system' ? (system.matches ? 'dark' : 'light') : mode;
    setSkyColor(sky);
    for (const control of toggles) {
      const button = control.querySelector('button')!;
      button.title = mode + ' mode';
      button.setAttribute('aria-label', `Switch between dark and light mode (currently ${button.title})`);
    }
  }

  function cycle() {
    const current = page.dataset.themeChoice;
    const next = current === 'system' ? 'light' : current === 'light' ? 'dark' : 'system';
    apply(next);
    try {
      if (next === 'system') localStorage.removeItem('theme');
      else localStorage.setItem('theme', next);
    } catch {
      /* Storage can be disabled. Keep this page usable. */
    }
  }

  apply(page.dataset.themeChoice);
  for (const control of toggles) {
    control.querySelector('button')!.addEventListener('click', cycle);
    control.hidden = false;
  }
  system.addEventListener('change', () => apply(page.dataset.themeChoice));
  window.addEventListener('storage', event => {
    if (event.key === 'theme' || event.key === null) apply(event.newValue);
  });
  return setSkyColor;
}
