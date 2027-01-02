import {test, expect} from '@playwright/test';
import {mockCertification} from './certification.mjs';

const media = 'https://media.mesozoiclabs.com/replays/';
const localWalk = 'triceratops_horridus_anatomical_reference_walk';

// Exercise the native player against local media. CI does not need the replay host.
test.beforeEach(async ({page}) => {
  await mockCertification(page);
  await page.route(media + '**', route => {
    const url = route.request().url();
    if (url.endsWith('.webp')) return route.fulfill({path: 'static/img/posters/' + localWalk + '.webp'});
    if (url.endsWith('.mp4')) return route.fulfill({path: 'static/videos/' + localWalk + '.mp4'});
    return route.fulfill({status: 404, headers: {'Access-Control-Allow-Origin': '*'}});
  });
});

async function start(page, label, video, keyboard = false, profile = false) {
  const cover = page.getByRole('button', {name: (profile ? 'Play walk · ' : 'Play ') + label, exact: true});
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
  test(name + ' walk plays from the profile, simulations and model notes', {tag: '@safari'}, async ({page}) => {
    const requested = [];
    page.on('request', req => {
      if (req.url().endsWith('_reference_walk.mp4') || (req.url().startsWith(media) && req.url().endsWith('.mp4')))
        requested.push(req.url());
    });
    const slug = name.toLowerCase();
    const profile = '/animals/' + slug;
    await page.goto(profile + '#simulation');
    const preview = page.locator('[data-simulation="' + slug + '"]');
    const walk = preview.locator('video[aria-label*="walking on level ground"]');
    await expect(page.locator('html')).toHaveAttribute('data-has-hydrated', 'true');
    await expect(page.locator('main #simulation')).toBeInViewport();
    await expect(page.locator('main #standing-trial')).toHaveCount(0);
    await expect(walk).toBeHidden();
    const results = preview.getByRole('link', {name: /Explore results/});
    const target = profile + '/simulations' + (slug === 'stegosaurus' ? '#walk' : '#measurements');
    await expect(results).toHaveAttribute('href', target);
    const inspect = page.getByRole('button', {name: 'Inspect in 3D'});
    await expect(inspect).toBeVisible();
    expect(requested).toEqual([]);
    await start(page, name + ' walking on level ground', walk, false, true);
    const src = '/videos/' + species + '_anatomical_reference_walk.mp4';
    await expect(walk).toHaveAttribute('src', src);
    await expect(walk).toBeVisible();
    await expect(results).toBeVisible();
    await page.getByRole('button', {name: 'Back to model'}).click();
    await expect(walk).toBeHidden();
    await expect(walk).toHaveJSProperty('paused', true);
    await expect(inspect).toBeVisible();
    await expect(page.getByRole('button', {name: 'Play walk · ' + name + ' walking on level ground'})).toBeVisible();

    const nav = page.getByRole('navigation', {name: name + ' pages'});
    await results.click();
    await expect(page).toHaveURL(target);
    await expect(page.getByRole('region', {name: 'Trial measurements'}).locator('dl')).toBeInViewport({ratio: 1});
    await nav.getByRole('link', {name: 'Animal profile', exact: true}).click();
    await nav.getByRole('link', {name: 'Simulations', exact: true}).click();
    await expect(page).toHaveURL(profile + '/simulations');
    await expect(preview.locator('#simulation')).toBeVisible();
    await expect(preview.locator('#standing-trial')).toHaveCount(slug === 'triceratops' ? 1 : 0);
    await start(page, name + ' walking on level ground', walk);
    await expect(walk).toHaveAttribute('src', src);
    await preview.getByRole('link', {name: 'Run this walk'}).click();
    await expect(page).toHaveURL('/docs/models/' + species + '/anatomical#run-the-simulation');
    await expect(page.locator('#run-the-simulation')).toBeInViewport();
    await expect(page.locator('main')).toContainText('python -m environments.' + species + '.anatomical');
    await expect(walk).toHaveCount(1);
    await expect(preview.locator('video[autoplay]')).toHaveCount(0);
    await start(page, name + ' walking on level ground', walk, true);
    await expect(walk).toHaveAttribute('src', src);
    await page.getByRole('link', {name: 'Animal profile', exact: true}).click();
    await expect(page).toHaveURL(profile);
    await expect(page.getByRole('button', {name: 'Play walk · ' + name + ' walking on level ground'})).toBeVisible();
  });
}

test('standing and the reconstructed dashboard stay separate from the scripted walk', async ({page}) => {
  await page.goto('/animals/triceratops/simulations');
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
