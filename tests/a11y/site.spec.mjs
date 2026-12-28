// Run on the production build. See ACCESSIBILITY.md for setup and manual checks.
import {readFileSync, readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import loadMujoco from '@mujoco/mujoco';
import {test, expect} from '@playwright/test';
import sharp from 'sharp';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const pages = readdirSync(new URL('../../build/', import.meta.url), {recursive: true})
  .filter(path => path.endsWith('.html'))
  .map(path => path === 'index.html' ? '/' : '/' + path.slice(0, -5).replaceAll('\\', '/'));

async function visit(page, path) {
  const response = await page.goto(path);
  expect(response.ok()).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-has-hydrated', 'true', {timeout: 15_000});
}

/** The cookie question shows only in builds with analytics (see ACCESSIBILITY.md). */
async function requireAnalytics(page) {
  const measurementId = await page.evaluate(() => window.mzAnalytics?.id);
  if (process.env.CI) expect(measurementId).toBe('G-A11YTEST');
  else test.skip(!measurementId, 'Analytics are disabled in this build');
}

async function audit(page) {
  await page.addScriptTag({path: axePath});
  // While the dark colors still fade in, axe would compare the light theme's text with the dark background.
  await page.waitForFunction(() => !document.getAnimations().some(animation => animation instanceof CSSTransition));
  const findings = await page.evaluate(async () => {
    const {violations} = await window.axe.run({
      runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']},
      resultTypes: ['violations'],
    });
    return violations.flatMap(rule => rule.nodes.map(node => ({
      rule: rule.id, element: node.target, problem: node.failureSummary,
    })));
  });
  expect(findings).toEqual([]);
}

for (const path of [...pages, '/animals?habitat=marine&sort=za', '/animals/triceratops?version=75-cm',
  '/animals/triceratops_horridus?version=anatomical', '/animals/compsognathus_longipes?version=robot']) {
  test(`scan ${path}`, {tag: '@scan'}, async ({page, colorScheme}) => {
    await visit(page, path);
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('heading', {level: 1})).toHaveCount(1);
    await audit(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
}

test('skip link bypasses navigation and preferences', async ({page}) => {
  await visit(page, '/?utm_source=x'); // Shared links often carry such a mark.
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', {name: 'Skip to main content'});
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', {name: 'Help build it'})).toBeFocused();
  // Two links lead to the same section. The second one brings the focus there too.
  for (const name of ['Help build it', 'Join in']) {
    await page.getByRole('link', {name}).press('Enter');
    await expect(page.locator('#join')).toBeFocused();
  }
});

test('the living animal on the front page turns into the robot once visitors see it', {tag: '@safari'}, async ({page}) => {
  await visit(page, '/#join');
  const robot = page.getByRole('img', {name: 'its rear half is a robot'});
  await page.waitForTimeout(2000);
  expect(await robot.evaluate(picture => picture.style.getPropertyValue('--x')), 'The change has not started.').toBe('');
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.getByText('body and tail are stand-ins')).toHaveCSS('opacity', '1', {timeout: 15_000});
  await expect(robot).toHaveCSS('mask-image', 'none');
  await expect(robot).toHaveJSProperty('complete', true);
  expect(await robot.evaluate(picture => picture.naturalWidth)).toBeGreaterThan(1000);

  // From another page, where the menu takes room, a link leads exactly to the top of the section.
  await visit(page, '/timeline');
  await page.getByRole('navigation').getByRole('link', {name: 'Robot', exact: true}).click();
  await expect(page.locator('html')).toHaveClass(/front/);
  expect(Math.abs(await page.locator('#robot').evaluate(section => section.getBoundingClientRect().top))).toBeLessThan(2);
});

test('filters keep focus and announce results, manual turns pause rotation', async ({page, reducedMotion}) => {
  await visit(page, '/animals');
  const action = reducedMotion === 'reduce' ? 'Play rotations' : 'Pause rotations';
  await expect(page.getByRole('button', {name: action})).toBeVisible();
  const marine = page.getByRole('link', {name: 'Marine', exact: true});
  await marine.press('Enter');
  await expect(marine).toHaveAttribute('aria-current', 'page');
  await expect(marine).toBeFocused();
  const sort = page.getByRole('combobox', {name: 'Sort by name'});
  await sort.press('ArrowDown');
  await expect(page.getByRole('status').filter({hasText: 'marine animals'})).toContainText('Z to A');
  await expect(sort).toBeFocused();
  const card = page.getByRole('article').filter({hasText: 'Keuppia'});
  await card.getByRole('button', {name: 'Turn Keuppia left'}).press('Enter');
  await expect(page.getByRole('button', {name: 'Play rotations'})).toBeVisible();
  await expect(card.getByRole('status')).toContainText('Keuppia');
  await expect(card.locator('video')).toHaveJSProperty('paused', true);
});

test('arrow buttons turn an animal by mouse', {tag: '@safari'}, async ({page}) => {
  for (const path of ['/animals', '/animals/tyrannosaurus_rex']) {
    await visit(page, path);
    const turn = page.getByRole('button', {name: /^Turn .+ left$/}).first();
    // Safari once drew the video over the buttons, so clicks opened the animal instead.
    await turn.click();
    // With reduced motion, the video replaces the picture only after the first turn.
    await turn.click();
    await expect(page.getByRole('status').filter({hasText: 'starting view'})).toHaveCount(1);
    await expect(page).toHaveURL(path);
  }
});

/** The 3D view. Chromium always has to draw it. The questions also have to work in a browser that can't, and there it is null. */
async function drawnView(page, browserName) {
  const draws = browserName === 'chromium' || await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')));
  return draws ? page.locator('[data-drawn="true"] canvas') : null;
}

/** Presses a button and expects the 3D view to change clearly. Small movements change a few of its pixels all the time. */
async function changes(view, button) {
  const picture = async () => sharp(await view.screenshot()).greyscale().raw().toBuffer();
  await button.focus(); // The ring around it doesn't count.
  const before = await picture();
  await button.press('Enter');
  await expect.poll(async () => {
    const after = await picture();
    return after.filter((shade, i) => Math.abs(shade - before[i]) > 25).length / after.length;
  }, {message: 'The 3D view has to change.', timeout: 20_000}).toBeGreaterThan(0.005);
}

test('a guess takes the tail off, and the sliders change the animal', {tag: '@safari'}, async ({page, browserName}) => {
  // Software WebGL and the axe scan share CPU on hosted runners.
  test.setTimeout(120_000);
  // The first try to load the model fails, as on a bad connection.
  await page.route('**/model.glb', route => route.abort(), {times: 1});
  await visit(page, '/play/tyrannosaurus_rex');
  await page.getByRole('button', {name: 'Try again'}).press('Enter');
  const says = text => expect(page.getByRole('status').filter({hasText: text})).toBeVisible({timeout: 60_000});
  await says('Guess first');
  const guess = page.getByRole('button', {name: 'On its face'});
  await guess.press('Enter');
  await says('You guessed right. It falls on its face.');
  const answer = page.getByRole('status').filter({hasText: 'You guessed right'}), first = await answer.innerText();
  await expect(guess).toHaveAttribute('aria-pressed', 'true');
  await expect(guess).toBeFocused();
  const view = await drawnView(page, browserName), back = page.getByRole('button', {name: 'Give the tail back'});
  await (view ? changes(view, back) : back.press('Enter'));
  await says('It stands.');
  if (view) await changes(view, page.getByRole('button', {name: 'Turn left'}));
  await page.getByRole('slider', {name: 'Tail length'}).press('Home');
  await expect(answer, 'The answer must not depend on how the animal stood when the guess came.').toHaveText(first);
  await audit(page);
});

test('the robot falls from a push, and visitors can help it up', {tag: '@safari'}, async ({page, browserName}) => {
  test.setTimeout(120_000);
  await visit(page, '/play/triceratops_robot');
  const says = text => expect(page.getByRole('status').filter({hasText: text})).toBeVisible({timeout: 60_000});
  await expect(page.getByText('Simulation. Not built yet.')).toBeVisible();
  await says('It stands on its own.');
  const view = await drawnView(page, browserName), side = page.getByRole('button', {name: 'From the side'});
  // The first push may also come from a finger on the robot. The buttons that appear then have to stay.
  if (view) {
    const {width, height} = await view.boundingBox();
    await view.click({position: {x: width / 2, y: 0.62 * height}});
  } else await side.press('Enter');
  await says(/It fell|stayed up/);
  const help = page.getByRole('button', {name: 'Help it up'}), force = page.getByRole('slider', {name: 'How hard'});
  await help.press('Enter');
  await says('It stands on its own.');
  await expect(help).toBeFocused();
  // The hardest push from the side tips every design over, and the gentlest from behind none.
  await force.press('End');
  await side.press('Enter');
  await says('It fell.');
  if (view) {
    await view.press('Enter');
    await says('It stands on its own.');
  }
  await force.press('Home');
  await page.getByRole('button', {name: 'From behind'}).press('Enter');
  await says('stayed up');
  const skin = page.getByRole('button', {name: 'Show skin'}), other = page.getByRole('group', {name: 'Design'}).getByRole('button', {pressed: false});
  if (await skin.count()) await changes(view, skin);
  if (await other.count()) {
    // The oldest design comes last. Its own file says how much it weighs, so the page can't only claim that it changed.
    const folder = new URL('../../static/exhibits/triceratops_robot/designs/', import.meta.url), [oldest] = readdirSync(folder).filter(file => !file.startsWith('.')).sort();
    const {body_mass: masses} = (await loadMujoco()).MjModel.from_xml_string(readFileSync(new URL(oldest, folder), 'utf8'));
    const name = await other.last().innerText();
    await other.last().press('Enter');
    await says(`The ${name} weighs ${Number(masses.reduce((sum, mass) => sum + mass, 0).toPrecision(4))} kg.`);
  }
  await audit(page);
});

test('mobile menu and table of contents expose their state', async ({page}) => {
  await page.setViewportSize({width: 320, height: 640});
  await visit(page, '/docs');
  const toggle = page.getByRole('button', {name: 'Toggle navigation bar'});
  await toggle.press('Enter');
  const menu = page.getByRole('dialog', {name: 'Navigation'});
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('button', {name: 'Close navigation bar'})).toBeFocused();
  const training = menu.getByRole('listitem').filter({
    has: page.getByRole('button', {name: 'Training', exact: true}),
  });
  const category = training.getByRole('button');
  await category.press('Space');
  await expect(category).toHaveAttribute('aria-expanded', 'true');
  // Docusaurus sets aria-expanded before animating the submenu height.
  // Audit the links once the transition has stopped clipping their targets.
  await expect(training.getByRole('list')).toHaveCSS('overflow', 'visible');
  await audit(page);
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const toc = page.getByRole('button', {name: 'On this page'});
  await toc.press('Enter');
  await expect(toc).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('navigation', {name: 'On this page'}).getByRole('link', {name: 'Key Features'}).press('Enter');
  await expect(page.locator('#key-features')).toBeFocused();
});

test('wide tables scroll by keyboard', async ({page}) => {
  await page.setViewportSize({width: 320, height: 640});
  await visit(page, '/docs/models/triceratops_horridus/robot');
  const table = page.getByRole('table', {name: 'Current curriculum configuration'});
  await expect(table).toHaveAttribute('tabindex', '0');
  await table.press('ArrowRight');
  await expect.poll(() => table.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
});

test('3D explorer has single-pointer controls and restores focus', async ({page}) => {
  // Software WebGL and the axe scan share CPU on hosted runners.
  test.setTimeout(120_000);
  await visit(page, '/animals/brachiosaurus_altithorax');
  const open = page.getByRole('button', {name: /Explore in 3D/});
  await open.press('Enter');
  const dialog = page.getByRole('dialog', {name: /3D explorer.*Brachiosaurus/});
  await expect(dialog.getByRole('button', {name: 'Close 3D explorer'})).toBeFocused();
  await dialog.getByRole('button', {name: 'Rotate up'}).click();
  await dialog.getByRole('combobox').selectOption({label: 'Pan'});
  await dialog.getByRole('button', {name: 'Pan right'}).click();
  await dialog.getByRole('button', {name: 'Reset view'}).click();
  await dialog.getByLabel('Estimated life size').check();
  await expect(dialog.getByText('Estimated dimensions')).toBeVisible();
  await audit(page);
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
});

test('the cookie question is there from the start and moves nothing', async ({page}) => {
  // Hold the scripts back, as a slow connection does.
  let release;
  const released = new Promise(resolve => { release = resolve; });
  await page.route('**/assets/js/*', async route => {
    await released;
    await route.continue();
  });
  await page.goto('/', {waitUntil: 'commit'});
  await page.getByRole('contentinfo').waitFor();
  await requireAnalytics(page);
  const decline = page.getByRole('button', {name: 'Decline cookies'});
  await expect(decline).toBeVisible();
  await expect(decline).toBeDisabled();
  const heading = page.getByRole('heading', {level: 1});
  const position = await heading.boundingBox();
  release();
  await expect(decline).toBeEnabled();
  expect(await heading.boundingBox()).toEqual(position);
  // The first screen leaves room for it, so that visitors see at once that nothing is built yet.
  await page.setViewportSize({width: 390, height: 844});
  const caption = await page.getByText('body and tail are stand-ins').boundingBox();
  expect(caption.y + caption.height).toBeLessThan(844);
  // Once answered, it stays away even before the scripts run.
  await decline.click();
  await page.route('**/assets/js/*', route => route.abort());
  await page.goto('/');
  await expect(heading).toBeVisible();
  await expect(decline).toBeHidden();
});

test('cookie preferences dismiss and reopen by keyboard', async ({page}) => {
  await visit(page, '/docs/privacy');
  await requireAnalytics(page);
  const decline = page.getByRole('button', {name: 'Decline cookies'});
  await decline.press('Enter');
  await expect(page.getByRole('link', {name: 'Skip to main content'})).toBeFocused();
  await expect(decline).toHaveCount(0);
  await page.getByRole('button', {name: 'Reset Cookie Preferences'}).press('Enter');
  await expect(decline).toBeInViewport({timeout: 15000});
});

test('Google alone counts the pages, and a reset stops it in every open tab', async ({page, context}) => {
  // A stand-in for Google's script, so that nothing is counted. It sets a cookie as well.
  await context.route('https://www.googletagmanager.com/**', route => route.fulfill({
    contentType: 'text/javascript', body: "document.cookie = '_ga=test; Path=/'",
  }));
  await visit(page, '/');
  await requireAnalytics(page);
  await page.getByRole('button', {name: 'Accept cookies'}).click();
  await expect.poll(() => page.evaluate(() => document.cookie)).toContain('_ga=test');
  // Most visitors accepted on an earlier page.
  await visit(page, '/');
  await page.getByRole('link', {name: 'Open the playground'}).click();
  await expect(page).not.toHaveURL('/');

  const policy = await context.newPage();
  await visit(policy, '/docs/privacy');
  await policy.getByRole('button', {name: 'Reset Cookie Preferences'}).click();
  await expect(policy.getByRole('button', {name: 'Decline cookies'})).toBeEnabled({timeout: 15000});

  // Google's script checks this switch before it records anything.
  expect(await page.evaluate(() => window[`ga-disable-${window.mzAnalytics.id}`])).toBe(true);
  expect(await context.cookies()).toEqual([]);
  // It notices page changes by itself. Another command here would count them twice.
  expect(await page.evaluate(() => window.dataLayer.map(([command]) => command)))
    .toEqual(['consent', 'consent', 'js', 'config', 'consent']);
});

test('word wrapping reports whether it is active', async ({page}) => {
  await page.setViewportSize({width: 320, height: 640});
  await visit(page, '/docs/getting-started/quick-start');
  const wrap = page.getByRole('button', {name: 'Toggle word wrap'}).first();
  await expect(wrap).toHaveAttribute('aria-pressed', 'false');
  await wrap.press('Space');
  await expect(wrap).toHaveAttribute('aria-pressed', 'true');
});
