// Can everybody read and use the built page? Small windows, large letters, keyboard, and the rules of axe.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {after, before, test} from 'node:test';
import {scenes} from '../../src/scenes.ts';
import {launch, open, serve} from './open.mjs';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const navigation = JSON.parse(readFileSync('../../src/data/navigation.json', 'utf8'));
/** The pages of all animals, however many there are. */
const animals = scenes.map(({address}) => `${address}/`);
let server, browser;
before(async () => {
  server = await serve();
  browser = await launch();
});
after(async () => {
  await browser.close();
  server.close();
});
/** The words don't depend on the 3D view, so these tests don't wait for it. */
const plain = () => {
  HTMLCanvasElement.prototype.getContext = () => null;
};
async function read(address, options) {
  const opened = await open(browser, 'about:blank', options);
  await opened.page.addInitScript(plain);
  await opened.page.goto(address);
  // Exercise the interactive layout without waiting for WebGL. The still view moves the profile into the notice.
  await opened.page.evaluate(() => {
    document.querySelector('.simulations').before(document.querySelector('.profile'));
    document.querySelector('.feedback').hidden = true;
    document.querySelector('.tools').hidden = false;
    return document.fonts.ready;
  });
  return opened;
}

test('no window is too narrow and no letters are too large', async () => {
  for (const path of ['', ...animals])
    for (const [width, height, letters] of [
      [320, 568, 100],
      [360, 640, 100],
      [390, 844, 100],
      [390, 844, 200],
      [768, 1024, 100],
      [667, 375, 100],
      [844, 390, 100],
      [1024, 768, 100],
      [1133, 744, 100],
      [1180, 820, 100],
      [1280, 720, 200],
      [1440, 900, 100],
    ]) {
      const {page, close} = await read(server.address + path, {viewport: {width, height}}),
        where = `${path || 'first page'} at ${width} x ${height}, letters ${letters} %`;
      await (
        await page.context().newCDPSession(page)
      ).send('Page.setFontSizes', {fontSizes: {standard: (16 * letters) / 100}}); // As in the browser's settings.
      const {wide, hidden, over, small, rows} = await page.evaluate(() => {
        const box = element => element.getBoundingClientRect(),
          shown = [...document.querySelectorAll('header a, header button, main a, main button')].filter(
            element => box(element).width,
          );
        const [title, bar] = [box(document.querySelector('.title')), box(document.querySelector('.bar'))],
          robot = document.querySelector('.robot');
        return {
          wide: document.documentElement.scrollWidth - innerWidth,
          over: Math.round(title.bottom - bar.top),
          rows: Math.round(box(robot).height / parseFloat(getComputedStyle(robot).lineHeight)),
          hidden: shown
            .filter(element => box(element).left < 0 || box(element).right > innerWidth + 0.5)
            .map(element => element.textContent),
          small: [...document.querySelectorAll('header a, header button, .animals a, .tools button')]
            .filter(element => box(element).width && (box(element).width < 44 || box(element).height < 44))
            .map(element => element.textContent || element.ariaLabel),
        };
      });
      assert.ok(wide <= 0, `${where}: ${wide} pixels too wide`);
      assert.ok(over <= 0, `${where}: the words above lie ${over} pixels over the ones below`);
      assert.deepEqual(hidden, [], `${where}: cut off`);
      if (letters === 100) assert.ok(rows <= 4, `${where}: the robot's line is squeezed into ${rows} rows`);
      assert.deepEqual(small, [], `${where}: too small to hit`);
      await close();
    }
});

test('the animal links stay in order and wrap into balanced rows on the dry river', async t => {
  const {page, close} = await read(server.address + 'stegosaurus/');
  t.after(close);
  const links = page.locator('.animals a');
  assert.deepEqual(
    await links.evaluateAll(items => items.map(item => item.dataset.id)),
    scenes.map(scene => scene.id),
  );
  for (const [width, height] of [
    [1152, 640],
    [1024, 768],
    [390, 844],
    [320, 568],
  ]) {
    await page.setViewportSize({width, height});
    const rows = await links.evaluateAll(items =>
      Object.values(Object.groupBy(items, item => item.offsetTop)).map(row => row.length),
    );
    assert.ok(rows.length <= 2 && Math.max(...rows) - Math.min(...rows) <= 1, `${width} px: ${rows.join(' + ')}`);
  }
});

test('the site menu keeps its links in order on land, under water and in the mobile drawer', async () => {
  for (const path of ['', 'nanaimoteuthis/']) {
    const {page, close} = await read(server.address + path, {viewport: {width: 1280, height: 720}});
    const header = page.locator('header'),
      logo = header.getByRole('link', {name: 'Mesozoic Labs'});
    const items = area =>
      area.locator('.links a:visible').evaluateAll(links => links.map(a => [a.textContent, a.getAttribute('href')]));
    const expected = navigation.items.map(item => [
      item.label,
      item.playground ? null : navigation.website + item.path,
    ]);
    assert.equal(await logo.getAttribute('href'), navigation.website + '/');
    assert.equal(
      await logo
        .locator('svg g')
        .first()
        .evaluate(g => getComputedStyle(g).fill),
      path ? 'rgb(255, 255, 255)' : 'rgb(11, 12, 13)',
    );
    assert.deepEqual(await items(header), expected);
    assert.equal(
      await header.locator('[aria-current=page]').textContent(),
      navigation.items.find(item => item.playground).label,
    );
    await page.setViewportSize({width: 390, height: 844});
    assert.deepEqual(await items(header), [expected[navigation.items.findIndex(item => item.mobileShortcut)]]);
    const toggle = header.getByRole('button', {name: 'Toggle navigation bar'}),
      menu = page.getByRole('dialog', {name: 'Navigation'});
    await toggle.press('Enter');
    assert.deepEqual(await items(menu), expected);
    assert.ok(
      await menu
        .locator('.links')
        .getByRole('link')
        .first()
        .evaluate(link => link === document.activeElement),
    );
    await page.keyboard.press('Escape');
    assert.ok(await menu.isHidden());
    assert.ok(await toggle.evaluate(button => button === document.activeElement));
    await close();
  }
});

test('the mobile header uses the site theme over both land and sea', async t => {
  for (const path of ['', 'keuppia/']) {
    const {page, close} = await read(server.address + path + '#ml-theme=light', {
      colorScheme: 'dark',
      viewport: {width: 393, height: 699},
    });
    t.after(close);
    const bar = page.locator('header nav');
    for (const dark of [false, true]) {
      if (dark) {
        await bar.locator('.open-menu').click();
        await page.getByRole('button', {name: /Switch between dark and light mode/}).click();
        await page.keyboard.press('Escape');
      }
      const ink = dark ? 'rgb(244, 245, 245)' : 'rgb(11, 12, 13)';
      const paper = dark ? 'rgb(11, 12, 13)' : 'rgb(255, 255, 255)';
      assert.equal((await bar.boundingBox()).height, 72);
      assert.equal((await bar.locator('.open-menu svg').boundingBox()).width, 30);
      assert.equal(await bar.evaluate(nav => getComputedStyle(nav).backgroundColor), paper);
      assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'), dark ? '#0b0c0d' : '#fff');
      assert.equal(
        await bar
          .locator('.links a')
          .first()
          .evaluate(a => getComputedStyle(a).color),
        ink,
      );
      assert.equal(
        await bar
          .locator('.brand svg g')
          .first()
          .evaluate(g => getComputedStyle(g).fill),
        ink,
      );
      assert.equal(await bar.locator('.open-menu path').evaluate(path => getComputedStyle(path).stroke), ink);
      if (!dark) assert.match(await page.locator('html').evaluate(root => getComputedStyle(root).colorScheme), /only/);
      if (path) assert.equal(await page.locator('h1').evaluate(h => getComputedStyle(h).color), 'rgb(255, 255, 255)');
    }
  }
});

test('color mode follows the system until a choice is made in either menu', async t => {
  const {page, close} = await read(server.address, {colorScheme: 'dark', viewport: {width: 1280, height: 720}});
  t.after(close);
  const toggle = page.getByRole('button', {name: /Switch between dark and light mode/});
  const check = async (choice, theme) => {
    await page
      .locator(`html[data-theme-choice="${choice}"][data-theme="${theme}"]`)
      .waitFor({state: 'attached', timeout: 5000});
    assert.equal(await toggle.getAttribute('title'), choice + ' mode');
    assert.equal(await page.evaluate(() => localStorage.getItem('theme')), choice === 'system' ? null : choice);
  };
  await check('system', 'dark');
  await toggle.press('Enter');
  await check('light', 'light');
  await page.goto(server.address + 'nanaimoteuthis/');
  await page.setViewportSize({width: 320, height: 568});
  await page.locator('.open-menu').click();
  await check('light', 'light');
  await toggle.click();
  await check('dark', 'dark');
  assert.equal(await page.locator('#menu').evaluate(menu => getComputedStyle(menu).backgroundColor), 'rgb(11, 12, 13)');
  await page.emulateMedia({colorScheme: 'light'});
  await check('dark', 'dark');
  await toggle.click();
  await check('system', 'light');
  await page.emulateMedia({colorScheme: 'dark'});
  await check('system', 'dark');
});

test('the website choice survives a reload and leaves the scene URL clean', async t => {
  const {page, close} = await read(server.address + 'keuppia/?still#ml-theme=dark', {colorScheme: 'light'});
  t.after(close);
  assert.equal(page.url(), server.address + 'keuppia/?still');
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.goto(server.address + '#ml-theme=system');
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'light');
  assert.equal(await page.evaluate(() => localStorage.getItem('theme')), null);
});

test('words can be marked, and lie on their own ground where the page scrolls', async () => {
  const {page, close} = await read(server.address, {viewport: {width: 844, height: 390}});
  await page.locator('.facts').dblclick();
  assert.match(await page.evaluate(() => getSelection().toString()), /\S/);
  const ground = () => page.evaluate(() => getComputedStyle(document.querySelector('.title')).backgroundColor);
  assert.equal(await ground(), 'rgba(0, 0, 0, 0)');
  await (await page.context().newCDPSession(page)).send('Page.setFontSizes', {fontSizes: {standard: 32}});
  // The cookie banner can already make the page scroll before the zoom takes effect.
  await page.waitForFunction(() => document.documentElement.dataset.scrolls === 'far');
  assert.notEqual(await ground(), 'rgba(0, 0, 0, 0)');
  await close();
});

test('axe finds nothing', async () => {
  for (const path of ['', 'quetzalcoatlus/', 'nanaimoteuthis/'])
    for (const colorScheme of ['light', 'dark']) {
      const {page, close} = await read(server.address + path, {viewport: {width: 1280, height: 720}, colorScheme});
      await page.evaluate(axe);
      const {violations} = await page.evaluate(() =>
        window.axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']}),
      );
      assert.deepEqual(
        violations.map(({id, nodes}) => `${id}: ${nodes.map(({html}) => html).join(' ')}`),
        [],
        path || 'first page',
      );
      await close();
    }
});

test('the keyboard reaches everything in the order of the page', async () => {
  const {page, close} = await read(server.address, {viewport: {width: 1280, height: 720}}),
    way = [];
  for (let k = 0; k < 30; k++) {
    await page.keyboard.press('Tab');
    const name = await page.evaluate(() =>
      document.activeElement === document.body
        ? ''
        : document.activeElement.ariaLabel || document.activeElement.textContent,
    );
    if (!name || way.includes(name)) break;
    way.push(name);
  }
  for (const name of [
    'Mesozoic Labs',
    ...navigation.items.filter(item => !item.playground).map(item => item.label),
    'Animal profile for Triceratops',
    'Simulations for Triceratops',
    'Sources',
    'See the build plan',
    'Turn left',
    'Zoom in',
    'Pause animation',
  ])
    assert.ok(way.includes(name), `${name} is missing in: ${way.join(', ')}`);
  await close();
});
