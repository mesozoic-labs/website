import {test, expect} from '@playwright/test';
import {mockCertification} from './certification.mjs';

test.beforeEach(async ({context}) => {
  await mockCertification(context);
  // Keep the real consent script and gtag queue, but never load Google or leave the test site.
  await context.route('https://www.googletagmanager.com/**', route =>
    route.fulfill({contentType: 'text/javascript', body: ''}),
  );
  await context.route('https://github.com/**', route => route.fulfill({status: 204}));
  await context.route('https://media.mesozoiclabs.com/replays/**', route =>
    route.fulfill({status: 404, headers: {'Access-Control-Allow-Origin': '*'}}),
  );
});

async function visit(page, path) {
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-has-hydrated', 'true');
  const id = await page.evaluate(() => window.mzAnalytics?.id);
  if (process.env.CI) expect(id).toBe('G-A11YTEST');
  else test.skip(!id, 'Analytics are disabled in this build');
}

function events(page) {
  return page.evaluate(() =>
    window.dataLayer.filter(([command]) => command === 'event').map(([, name, params]) => [name, params]),
  );
}

// Media events do not bubble. Simulate them even on runners without H.264.
// The native playback checks live in simulation.spec.mjs.
async function playing(page, label) {
  await page.locator(`[data-simulation] video[aria-label*="${label}"]`).dispatchEvent('playing', {bubbles: false});
}

for (const [animal, species] of [
  ['triceratops', 'triceratops_horridus'],
  ['stegosaurus', 'stegosaurus_stenops'],
]) {
  test(
    `${animal} fossil readers can reach the walk, project code and robot build`,
    {tag: '@safari'},
    async ({page}) => {
      await visit(page, `/animals/${animal}/fossils`);
      await page.getByRole('button', {name: 'Accept cookies'}).click();
      await page.locator('a[data-fossil-walk]').press('Enter');
      await expect(page).toHaveURL(`/animals/${animal}/simulations#simulation`);
      await expect(page.locator('#simulation')).toBeInViewport();
      const expected = [['fossil_walk_click', {animal}]];
      await page.locator('[data-simulation] video[aria-label*="walking"]').dispatchEvent('play', {bubbles: false});
      expect(await events(page)).toMatchObject(expected);
      await playing(page, 'walking');
      await playing(page, 'walking'); // A resume after buffering is still the same play.
      expected.push(['simulation_play', {animal, clip: 'walk'}]);
      if (animal === 'triceratops') {
        await playing(page, 'standing and balancing');
        await page.locator('#standing-trial summary').click();
        await playing(page, 'with dashboard');
        expected.push(['simulation_play', {animal, clip: 'balance'}], ['simulation_play', {animal, clip: 'dashboard'}]);
      }
      // The website's recording credit is not a click through to the engineering project.
      await page.getByRole('link', {name: /Original recording of .* walking/}).click();
      expect(await events(page)).toMatchObject(expected);
      const code = page.getByRole('link', {name: /View code on GitHub/});
      await expect(code).toHaveAttribute(
        'href',
        'https://github.com/mesozoic-labs/mesozoic-labs/tree/main/environments/' +
          species +
          (animal === 'triceratops' ? '/anatomical/reference' : '/anatomical'),
      );
      await code.click();
      await page.locator('main a[href="/robot"]').first().click();
      await expect(page).toHaveURL('/robot');
      await page.getByRole('link', {name: /Read the build guide/}).click();
      expect(await events(page)).toMatchObject([
        ...expected,
        ['project_github_click', {repository: 'mesozoic-labs'}],
        ['project_github_click', {repository: 'triceratops-robot'}],
      ]);
    },
  );
}

test('a refusal or withdrawal stops all project events without blocking the walk', async ({page}) => {
  await visit(page, '/animals/stegosaurus');
  await playing(page, 'walking');
  await page.getByRole('button', {name: 'Decline cookies'}).click();
  // Simulate a change in a second tab, as observed by the consent provider.
  const change = choice =>
    page.evaluate(value => {
      window.mzAnalytics.save(value);
      window.dispatchEvent(new Event('storage'));
    }, choice);
  const nav = page.getByRole('navigation', {name: 'Stegosaurus pages'});
  for (const decision of ['declined', 'withdrawn']) {
    if (decision === 'withdrawn') {
      await change('granted');
      await nav.getByText('Animal profile').click();
      await expect(page.locator('#simulation[data-simulation]')).toBeVisible();
      await playing(page, 'walking');
      await change('denied');
    }
    await nav.getByText('Fossil record').click();
    await page.locator('a[data-fossil-walk]').click();
    await expect(page).toHaveURL('/animals/stegosaurus/simulations#simulation');
    await playing(page, 'walking');
    await page.getByRole('link', {name: /View code on GitHub/}).click();
    expect(await events(page)).toMatchObject(
      decision === 'declined' ? [] : [['simulation_play', {animal: 'stegosaurus', clip: 'walk'}]],
    );
  }
});

for (const [animal, clip, anchor, button] of [
  ['allosaurus_fragilis', 'walk', 'simulation'],
  ['compsognathus_longipes', 'balance', 'simulation'],
  ['keuppia_levante', 'arm', 'replay', 'Play arm curl'],
  ['nanaimoteuthis_haggarti', 'swim', 'replay', 'Play swim'],
  ['quetzalcoatlus_northropi', 'glide', 'glide'],
]) {
  test(animal + ' measures the right trial and counts playback only once', async ({page}) => {
    await visit(page, '/animals/' + animal + '/fossils');
    await page.getByRole('button', {name: 'Accept cookies'}).click();
    const walk = clip === 'walk';
    await page.locator(walk ? 'a[data-fossil-walk]' : 'a[data-fossil-trial]').click();
    await expect(page).toHaveURL('/animals/' + animal + '/simulations#' + anchor);
    const expected = [[walk ? 'fossil_walk_click' : 'fossil_trial_click', {animal}]];
    expect(await events(page)).toMatchObject(expected);
    const player = page.locator('[data-simulation="' + animal + '"]');
    for (let i = 0; i < 2; i++) {
      if (button) {
        await player.getByRole('button', {name: button}).click();
        await expect.poll(() => player.locator('img[data-clip]').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
        await player.getByRole('button', {name: 'Stop replay'}).click();
      } else {
        await player.locator(`video[data-clip="${clip}"]`).dispatchEvent('playing', {bubbles: false});
      }
    }
    expected.push(['simulation_play', {animal, clip}]);
    await expect.poll(() => events(page)).toMatchObject(expected);
    if (clip === 'glide') {
      const bank = page.getByRole('article', {name: 'Correcting a bank'});
      await bank.locator('summary').click();
      await bank.locator('video[data-clip="bank"]').dispatchEvent('playing', {bubbles: false});
      await expect.poll(() => events(page)).toMatchObject([...expected, ['simulation_play', {animal, clip: 'bank'}]]);
    }
  });
}

for (const [slug, oldHash, destination] of [
  ['brachiosaurus_altithorax', '#fossil-evidence', '/fossils#fossil-evidence'],
  ['quetzalcoatlus_northropi', '#flight', '/simulations#glide'],
]) {
  test(slug + ' preserves a bookmark moved off the profile', async ({page}) => {
    const path = '/animals/' + slug;
    await page.goto('/animals');
    await page.goto(path + oldHash);
    await expect(page).toHaveURL(path + destination);
    await expect(page.locator(destination.slice(destination.indexOf('#')))).toBeInViewport();
    await page.goBack();
    await expect(page).toHaveURL('/animals');
  });
}
