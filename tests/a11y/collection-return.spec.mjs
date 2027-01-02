import {expect, test} from '@playwright/test';
import {mockCertification} from './certification.mjs';

const marine = '/animals?habitat=marine&sort=za&scenes=1';

test(
  'filtered results survive the fossil link, simulation and reload without changing species URLs',
  {tag: '@safari'},
  async ({page}) => {
    await page.goto(marine + '&utm_source=test');
    const main = page.getByRole('main');
    const back = main.getByRole('link', {name: 'Back to results'});
    await expect(main.getByRole('article')).toHaveCount(2);
    await main.getByRole('link', {name: /^Keuppia/}).click();
    await expect(page).toHaveURL('/animals/keuppia_levante');
    await expect(back).toHaveAttribute('href', marine);
    await main.getByRole('link', {name: 'Fossil record', exact: true}).click();
    await expect(back).toHaveAttribute('href', marine);
    await main.locator('[data-fossil-trial]').click();
    await expect(page).toHaveURL('/animals/keuppia_levante/simulations#replay');
    await expect(back).toHaveAttribute('href', marine);
    await page.reload();
    await back.click();
    await expect(page).toHaveURL(marine);
    await expect(main.getByRole('combobox')).toHaveValue('za');
    await expect(main.getByRole('checkbox', {name: /3D scenes/})).toBeChecked();
    await expect(main.getByRole('article')).toHaveCount(2);

    await page.goto('/animals/keuppia_levante');
    await expect(page.locator('html')).toHaveAttribute('data-has-hydrated', 'true');
    await expect(back).toHaveCount(0);
    await expect(main.getByRole('link', {name: 'Marine animals'})).toHaveAttribute('href', '/animals?habitat=marine');
  },
);

test('model version changes keep a separate link to the filtered collection', async ({page}) => {
  await mockCertification(page);
  await page.route('https://media.mesozoiclabs.com/**', route => route.abort());
  const results = '/animals?habitat=terrestrial&sort=za';
  await page.goto(results);
  const main = page.getByRole('main');
  await expect(main.getByRole('combobox')).toHaveValue('za');
  await main.getByRole('link', {name: /^Compsognathus/}).click();
  const robot = main.getByRole('navigation', {name: 'Choose a model'}).getByRole('link', {name: 'Robot simulation'});
  await robot.click();
  await expect(robot).toHaveAttribute('aria-current', 'true');
  await main.getByRole('link', {name: 'Simulations', exact: true}).click();
  await expect(page).toHaveURL('/animals/compsognathus_longipes/simulations?version=robot');
  await main.getByRole('link', {name: 'Back to results'}).click();
  await expect(page).toHaveURL(results);
});
