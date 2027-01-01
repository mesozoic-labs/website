import {test, expect} from '@playwright/test';

test.use({reducedMotion: 'reduce'});

test('buttons and arrow keys turn the animal in the advertised 15° steps', async ({page}) => {
  for (const path of ['/animals?habitat=marine', '/animals/keuppia_levante']) {
    await page.goto(path);
    const left = page.getByRole('button', {name: 'Turn Keuppia left'});
    await expect(left).toHaveAttribute('title', 'Turn left 15° (←)');
    await expect(page.getByText(/left and right arrow keys for 15° steps/)).toBeVisible();
    await expect(left).toHaveCSS('width', '44px');
    await expect(left).toHaveCSS('height', '44px');
    await left.press('Enter');
    await expect(page.getByRole('status').filter({hasText: 'Keuppia turned 15 degrees left'})).toBeAttached();
    await left.press('ArrowRight');
    await expect(page.getByRole('status').filter({hasText: 'Keuppia at the starting view'})).toBeAttached();
  }
});

test('a failed rotation leaves a still image and an accessible way to the scene', async ({page}) => {
  await page.route('**/videos/turntables/*.mp4', route => route.abort());
  await page.goto('/animals/keuppia_levante');
  await page.getByRole('button', {name: 'Turn Keuppia left'}).click();
  await expect(page.getByRole('status').filter({hasText: 'Rotation unavailable'})).toBeVisible();
  const panel = page.getByRole('tabpanel', {name: /Overview/});
  await expect(panel.locator('img[src*="/videos/turntables/"]')).toBeVisible();
  await expect(panel.getByRole('button', {name: /^Turn Keuppia|rotation/})).toHaveCount(0);
  await expect(panel.locator('[aria-keyshortcuts]')).toHaveCount(0);
  await expect(page.getByRole('link', {name: /^View in 3D/})).toHaveAttribute(
    'href',
    'https://play.mesozoiclabs.com/keuppia/',
  );
});
