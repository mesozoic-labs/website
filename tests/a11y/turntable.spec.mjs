import {test, expect} from '@playwright/test';

test.use({reducedMotion: 'reduce'});

test('buttons and arrow keys turn the animal in the advertised 15° steps', async ({page}) => {
  for (const [path, name] of [
    ['/animals?habitat=marine', 'Keuppia'],
    ['/animals/allosaurus_fragilis', 'Allosaurus'],
  ]) {
    await page.goto(path);
    const left = page.getByRole('button', {name: 'Turn ' + name + ' left'});
    await expect(left).toHaveAttribute('title', 'Turn left 15° (←)');
    await expect(page.getByText(/left and right arrow keys for 15° steps/)).toBeVisible();
    await expect(left).toHaveCSS('width', '44px');
    await expect(left).toHaveCSS('height', '44px');
    await left.press('Enter');
    await expect(page.getByRole('status').filter({hasText: name + ' turned 15 degrees left'})).toBeAttached();
    await left.press('ArrowRight');
    await expect(page.getByRole('status').filter({hasText: name + ' at the starting view'})).toBeAttached();
  }
});

test('a failed rotation leaves a still image and an accessible way to the scene', async ({page}) => {
  await page.route('**/img/fossils/keuppia.webp', route => route.abort());
  await page.route('**/videos/turntables/*.mp4', route => route.abort());
  await page.goto('/animals/keuppia_levante');
  await page.getByRole('button', {name: 'Turn Keuppia left'}).click();
  await expect(page.getByRole('status').filter({hasText: 'Rotation unavailable'})).toBeVisible();
  const panel = page.getByRole('main');
  await expect(panel.locator('img[src*="/videos/turntables/"]')).toBeVisible();
  await expect(panel.getByRole('button', {name: /^Turn Keuppia|rotation/})).toHaveCount(0);
  await expect(panel.locator('[aria-keyshortcuts]')).toHaveCount(0);
  await expect(panel.getByRole('link', {name: /^View in 3D/})).toHaveAttribute(
    'href',
    'https://mesozoiclabs.com/play/keuppia/',
  );
});

test('a missing skin poster falls back to the MuJoCo model with playback intact', async ({page}) => {
  await page.route('**/img/fossils/keuppia.webp', route => route.abort());
  await page.goto('/animals/keuppia_levante');
  await expect(page.getByRole('button', {name: 'Turn Keuppia left'})).toBeVisible();
  await expect(page.getByText('Robot simulation · Dry tabletop')).toBeVisible();
  await expect(page.getByRole('button', {name: 'Inspect in 3D'})).toHaveCount(0);
  await expect(page.getByRole('link', {name: /Explore results/})).toHaveAttribute(
    'href',
    '/animals/keuppia_levante/simulations#measurements',
  );
  await page.getByRole('button', {name: 'Play arm curl'}).click();
  await expect(page.locator('main img[data-clip="arm"]')).toBeVisible();
  await page.getByRole('button', {name: 'Stop replay'}).click();
  await expect(page.getByRole('button', {name: 'Turn Keuppia left'})).toBeVisible();
});

test('the skin is visible without 3D, and a replay replaces it until stopped', async ({page}) => {
  const models = [];
  page.on('request', request => {
    if (/\.(glb|wasm)$/.test(request.url())) models.push(request.url());
  });
  await page.route('**/*.glb', route => route.abort());
  await page.goto('/animals/nanaimoteuthis_haggarti');
  const poster = page.locator('main [data-model="nanaimoteuthis"] img');
  await expect(poster).toBeVisible();
  await expect(page.getByRole('button', {name: 'Inspect in 3D'})).toBeVisible();
  expect(models).toEqual([]);
  await page.getByRole('button', {name: 'Inspect in 3D'}).click();
  await expect(page.getByText(/3D model couldn’t load/)).toBeVisible();
  await expect(poster).toBeVisible();
  await page.getByRole('button', {name: 'Play swim'}).click();
  await expect(page.locator('main img[data-clip="swim"]')).toBeVisible();
  await expect(poster).not.toBeVisible();
  await page.getByRole('button', {name: 'Stop replay'}).click();
  await expect(poster).toBeVisible();
});
