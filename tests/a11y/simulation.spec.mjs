import {test, expect} from '@playwright/test';

const media = 'https://media.mesozoiclabs.com/replays/';
const localWalk = 'triceratops_horridus_anatomical_reference_walk';

// Exercise the native player against local media. CI does not need the replay host.
test.beforeEach(async ({page}) => {
  await page.route(media + '**', route => {
    const url = route.request().url();
    if (url.endsWith('.webp')) return route.fulfill({path: 'static/img/posters/' + localWalk + '.webp'});
    if (url.endsWith('.mp4')) return route.fulfill({path: 'static/videos/' + localWalk + '.mp4'});
    return route.fulfill({status: 404, headers: {'Access-Control-Allow-Origin': '*'}});
  });
});

async function start(page, label, video, keyboard = false) {
  const cover = page.getByRole('button', {name: 'Play ' + label, exact: true});
  await expect(cover).toBeVisible();
  await expect(video).toHaveAttribute('preload', 'none');
  await expect(video).not.toHaveAttribute('src');
  await expect.poll(() => video.evaluate(el => el.paused)).toBe(true);
  const supported = await video.evaluate(el => el.canPlayType('video/mp4; codecs="avc1.64001F"'));
  if (keyboard) await cover.press('Enter');
  else await cover.click();
  await expect(cover).toHaveCount(0);
  await expect(video).toHaveJSProperty('controls', true);
  if (supported) {
    await expect.poll(() => video.evaluate(el => el.currentTime)).toBeGreaterThan(0);
    if (keyboard) await expect(video).toBeFocused();
  }
}

for (const [name, species] of [
  ['Triceratops', 'triceratops_horridus'],
  ['Stegosaurus', 'stegosaurus_stenops'],
]) {
  test(name + ' simulation plays from both the animal profile and model notes', {tag: '@safari'}, async ({page}) => {
    const requested = [];
    page.on('request', req => {
      if (req.url().endsWith('_reference_walk.mp4') || (req.url().startsWith(media) && req.url().endsWith('.mp4')))
        requested.push(req.url());
    });
    await page.goto('/animals/' + name.toLowerCase());
    const preview = page.locator('[data-simulation]');
    const walk = preview.locator('video[aria-label*="walking on level ground"]');
    await expect(page.locator('html')).toHaveAttribute('data-has-hydrated', 'true');
    await page.getByRole('link', {name: 'Videos', exact: true}).click();
    await expect(page).toHaveURL(/#simulation$/);
    await expect(preview).toBeInViewport();
    expect(requested).toEqual([]);
    await start(page, name + ' walking on level ground', walk);
    const src = '/videos/' + species + '_anatomical_reference_walk.mp4';
    await expect(walk).toHaveAttribute('src', src);
    await preview.getByRole('link', {name: /Model notes and tests/}).click();
    await expect(page).toHaveURL('/docs/models/' + species + '/anatomical');
    await expect(walk).toHaveCount(1);
    await expect(preview.locator('video[autoplay]')).toHaveCount(0);
    await start(page, name + ' walking on level ground', walk, true);
    await expect(walk).toHaveAttribute('src', src);
    await page.getByRole('link', {name: 'Animal profile', exact: true}).click();
    await expect(page).toHaveURL('/animals/' + name.toLowerCase());
    await expect(page.getByRole('button', {name: 'Play ' + name + ' walking on level ground'})).toBeVisible();
  });
}

test('standing and the reconstructed dashboard stay separate from the scripted walk', async ({page}) => {
  await page.goto('/animals/triceratops');
  const preview = page.locator('[data-simulation]');
  const walk = preview.locator('video[aria-label*="walking on level ground"]');
  const standing = preview.locator('video[aria-label*="standing and balancing"]');
  const dashboard = preview.locator('video[aria-label*="with dashboard"]');
  await expect(dashboard).toHaveCount(0);
  await start(page, 'Triceratops walking on level ground', walk);
  await start(page, 'Triceratops standing and balancing', standing);
  await expect(walk).toHaveJSProperty('paused', true);
  const details = preview.locator('details summary');
  await details.press('Enter');
  await start(page, 'Triceratops standing with dashboard', dashboard);
  await expect(standing).toHaveJSProperty('paused', true);
  await details.press('Enter');
  await expect(dashboard).toHaveCount(0);
});
