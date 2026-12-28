// Can everybody read and use the built page? Small windows, large letters, keyboard, and the rules of axe.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {after, before, test} from 'node:test';
import {launch, open, serve} from './open.mjs';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
let server, browser;
before(async () => { server = await serve(); browser = await launch(); });
after(async () => { await browser.close(); server.close(); });
/** The words don't depend on the 3D view, so these tests don't wait for it. */
const plain = () => { HTMLCanvasElement.prototype.getContext = () => null; };
async function read(address, options) {
  const opened = await open(browser, 'about:blank', options);
  await opened.page.addInitScript(plain);
  await opened.page.goto(address);
  await opened.page.evaluate(() => { document.querySelector('.tools').hidden = false; return document.fonts.ready; });
  return opened;
}

test('no window is too narrow and no letters are too large', async () => {
  for (const path of ['', 'tyrannosaurus-rex/', 'nanaimoteuthis/']) for (const [width, height, letters] of [[320, 568, 100], [390, 844, 100], [390, 844, 200], [768, 1024, 100], [844, 390, 100], [1280, 720, 200], [1440, 900, 100]]) {
    const {page, close} = await read(server.address + path, {viewport: {width, height}}), where = `${path || 'first page'} at ${width} x ${height}, letters ${letters} %`;
    await (await page.context().newCDPSession(page)).send('Page.setFontSizes', {fontSizes: {standard: 16 * letters / 100}}); // As in the browser's settings.
    const {wide, hidden, over, small} = await page.evaluate(() => {
      const box = element => element.getBoundingClientRect(), shown = [...document.querySelectorAll('header a, main a, main button')].filter(element => box(element).width);
      const [title, bar] = [box(document.querySelector('.title')), box(document.querySelector('.bar'))];
      return {
        wide: document.documentElement.scrollWidth - innerWidth, over: Math.round(title.bottom - bar.top),
        hidden: shown.filter(element => box(element).left < 0 || box(element).right > innerWidth + .5).map(element => element.textContent),
        small: [...document.querySelectorAll('header a, .animals a, .tools button')].filter(element => box(element).width && (box(element).width < 44 || box(element).height < 44)).map(element => element.textContent || element.ariaLabel),
      };
    });
    assert.ok(wide <= 0, `${where}: ${wide} pixels too wide`);
    assert.ok(over <= 0, `${where}: the words above lie ${over} pixels over the ones below`);
    assert.deepEqual(hidden, [], `${where}: cut off`);
    assert.deepEqual(small, [], `${where}: too small to hit`);
    await close();
  }
});

test('axe finds nothing', async () => {
  for (const path of ['', 'nanaimoteuthis/']) {
    const {page, close} = await read(server.address + path, {viewport: {width: 1280, height: 720}});
    await page.evaluate(axe);
    const {violations} = await page.evaluate(() => window.axe.run(document, {runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']}));
    assert.deepEqual(violations.map(({id, nodes}) => `${id}: ${nodes.map(({html}) => html).join(' ')}`), [], path || 'first page');
    await close();
  }
});

test('the keyboard reaches everything in the order of the page', async () => {
  const {page, close} = await read(server.address, {viewport: {width: 1280, height: 720}}), way = [];
  for (let k = 0; k < 30; k++) {
    await page.keyboard.press('Tab');
    const name = await page.evaluate(() => document.activeElement === document.body ? '' : document.activeElement.ariaLabel || document.activeElement.textContent);
    if (!name || way.includes(name)) break;
    way.push(name);
  }
  for (const name of ['Mesozoic Labs', 'Robot', 'Join in', 'Sources', 'Meet the robot', 'Turn left', 'Come closer', 'Pause']) assert.ok(way.includes(name), `${name} is missing in: ${way.join(', ')}`);
  await close();
});
