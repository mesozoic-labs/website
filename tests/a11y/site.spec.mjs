// Run on the production build. See ACCESSIBILITY.md for setup and manual checks.
import {readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test, expect} from '@playwright/test';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const pages = readdirSync(new URL('../../build/', import.meta.url), {recursive: true})
  .filter(path => path.endsWith('.html'))
  .map(path => path === 'index.html' ? '/' : '/' + path.slice(0, -5).replaceAll('\\', '/'));

async function visit(page, path) {
  const response = await page.goto(path);
  expect(response.ok()).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-has-hydrated', 'true', {timeout: 15_000});
}

async function menuLink(page, name) {
  const nav = page.getByRole('navigation', {name: 'Main', exact: true});
  const item = nav.getByRole('link', {name, exact: true});
  if (await item.isVisible()) return item;
  await nav.getByRole('button', {name: 'Toggle navigation bar'}).press('Enter');
  return page.getByRole('dialog', {name: 'Navigation'}).getByRole('link', {name, exact: true});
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
  const explore = page.getByRole('link', {name: 'Explore animals'});
  await expect(explore).toBeFocused();
  await expect(explore).toHaveAttribute('href', '/animals');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', {name: 'Help build it'})).toBeFocused();
  // Two links lead to the same section. The second one brings the focus there too.
  await page.keyboard.press('Enter');
  await expect(page.locator('#join')).toBeFocused();
  await (await menuLink(page, 'Join in')).press('Enter');
  await expect(page.locator('#join')).toBeFocused();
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
  await (await menuLink(page, 'Robot')).click();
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
  await page.getByRole('link', {name: 'Write to us'}).click();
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

test('home and collection grids link only to animal profiles', async ({page, viewport}) => {
  for (const path of ['/', '/animals']) {
    await visit(page, path);
    const nav = page.getByRole('navigation', {name: 'Main', exact: true});
    await expect(nav.getByRole('link', {name: 'Animals', exact: true})).toBeVisible();
    await expect(page.locator('a[href^="/replays"]')).toHaveCount(0);
    const cards = page.getByRole('main').getByRole('article');
    if (path === '/') await expect(cards).toHaveCount(3);
    else expect(await cards.count()).toBeGreaterThan(3);
    const links = await cards.evaluateAll(items =>
      items.map(card => [...card.querySelectorAll('a')].map(a => a.getAttribute('href'))));
    for (const routes of links) expect(routes).toEqual([expect.stringMatching(/^\/animals\/[\w-]+$/)]);

    // Count the cards in the first row at the project's desktop or phone size, plus tablet.
    const columns = () => cards.evaluateAll(items =>
      items.filter(item => item.getBoundingClientRect().top === items[0].getBoundingClientRect().top).length);
    expect(await columns()).toBe(viewport.width <= 640 ? 1 : viewport.width <= 960 ? 2 : 3);
    if (viewport.width > 960) {
      await page.setViewportSize({width: 800, height: 900});
      expect(await columns()).toBe(2);
      await page.setViewportSize(viewport);
    }
  }
});

test('choose Tyrannosaurus before opening its walking replay', async ({page}) => {
  await visit(page, '/');
  await page.getByRole('link', {name: 'Explore animals', exact: true}).press('Enter');
  await expect(page).toHaveURL('/animals');
  await page.getByRole('link', {name: /^Tyrannosaurus/}).press('Enter');
  await expect(page).toHaveURL('/animals/tyrannosaurus_rex');
  const overview = page.getByRole('tab', {name: /^Overview/});
  const replays = page.getByRole('tab', {name: /^Replays/});
  const player = page.locator('main video[controls]:visible');
  await expect(overview).toHaveAttribute('aria-selected', 'true');
  await expect(player).toHaveCount(0);
  await overview.press('ArrowRight');
  await expect(replays).toBeFocused();
  await expect(replays).toHaveAttribute('aria-selected', 'true');
  const choices = page.locator('main details > summary');
  await expect(choices.filter({hasText: 'Standing'})).toBeVisible();
  await expect(player).toHaveCount(0);
  await choices.filter({hasText: 'Walking'}).press('Enter');
  await expect(player).toHaveAttribute('src', /tyrannosaurus_rex.*reference_walk/);
  await audit(page);
  await choices.filter({hasText: 'Standing'}).press('Enter');
  await expect(player).toHaveCount(1);
  await expect(player).toHaveAttribute('src', /tyrannosaurus_rex.*stage1/);
  await replays.press('ArrowLeft');
  await expect(overview).toBeFocused();
  await expect(player).toHaveCount(0);
  await replays.click();
  await expect(player).toHaveCount(0);
});

test('each marine animal has one replay and profiles without recordings omit the tab', async ({page}) => {
  const replays = page.getByRole('tab', {name: /^Replays/});
  for (const slug of ['keuppia_levante', 'nanaimoteuthis_haggarti']) {
    await visit(page, '/animals/' + slug);
    const trial = page.locator('main img[src$=".gif"]');
    await expect(trial).toBeHidden();
    await replays.click();
    const choice = page.locator('main details > summary:visible');
    await expect(choice).toHaveCount(1);
    await choice.press('Enter');
    await expect(trial).toBeVisible();
  }
  await visit(page, '/animals/compsognathus_longipes');
  await expect(replays).toHaveCount(0);
});

test('the Triceratops profile distinguishes the two training models', async ({page}) => {
  for (const [label, model] of [['Adult', 'Anatomical'], ['Robot', 'Robot']]) {
    await visit(page, '/animals/triceratops');
    await page.getByRole('link', {name: label + ' behaviors'}).click();
    const versions = page.getByRole('navigation', {name: 'Choose a model'});
    await expect(versions.getByRole('link', {name: model + ' model'})).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#movements')).toBeInViewport();
    await expect(page).toHaveURL('/animals/triceratops_horridus?version=' + model.toLowerCase() + '#movements');
  }
});
