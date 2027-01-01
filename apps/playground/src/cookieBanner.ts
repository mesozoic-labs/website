import {
  acceptAnalytics,
  declineAnalytics,
  followStoredConsent,
  isAnalyticsEnabled,
} from '../../../src/components/CookieConsent/consent';

export function setupCookieBanner(menu: HTMLDialogElement) {
  if (!isAnalyticsEnabled()) return;
  const page = document.documentElement;
  const banner = document.querySelector<HTMLElement>('.cookies')!;
  const show = (visible: boolean) => page.toggleAttribute('data-ask-cookies', visible);
  followStoredConsent(choice => show(choice === null));

  for (const button of banner.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      if (button.value === 'granted') acceptAnalytics();
      else declineAnalytics();
      show(false); // Also dismiss for this visit when storage is unavailable.
      document.querySelector<HTMLElement>('header .brand')!.focus({preventScroll: true});
    });
    button.disabled = false;
  }

  // Review the choice without changing it until the visitor answers.
  for (const button of document.querySelectorAll<HTMLButtonElement>('.cookie-settings')) {
    button.addEventListener('click', () => {
      if (menu.open) menu.close();
      show(true);
      banner.scrollIntoView();
      banner.querySelector('button')!.focus();
    });
  }
  document.querySelector<HTMLButtonElement>('header .ml-cookie-icon')!.hidden = false;
  menu.querySelector<HTMLElement>('.ml-cookie-section')!.hidden = false;
}
