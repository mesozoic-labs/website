// What a visitor can do on the built page: npm run build && npm run test:browser
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {after, before, test} from 'node:test';
import {launch, open, picture, serve, shows} from './open.mjs';

const animals = readdirSync('walkers').map(id => ({id, ...JSON.parse(readFileSync(`walkers/${id}/about.json`, 'utf8'))})).filter(({kind}) => kind === 'animal').sort((a, b) => a.order - b.order);
const [first, second] = animals, address = ({name}) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
let server, browser;
before(async () => { server = await serve(); browser = await launch(); });
after(async () => { await browser.close(); server.close(); });
const title = page => page.locator('h1').textContent();

test('without scripts there is a picture with name, facts and the way to every animal', async () => {
  for (const animal of animals) {
    const {page, wrong, close} = await open(browser, `${server.address}${address(animal)}`, {javaScriptEnabled: false});
    assert.equal(await title(page), animal.name);
    assert.match(await page.locator('.facts').textContent(), /km\/h/);
    assert.equal(await page.locator('.animals a').count(), animals.length);
    assert.equal(await page.locator('.animals a[aria-current=page]').getAttribute('data-id'), animal.id);
    assert.ok(await page.locator('.tools').isHidden());
    assert.equal(await page.locator('#view img').getAttribute('alt'), animal.picture);
    assert.deepEqual(wrong, []);
    await close();
  }
});

test('the animal moves, pauses, and can be looked at from all sides', async () => {
  // High enough for all words, because otherwise the wheel moves the page.
  const {page, wrong, elsewhere, close} = await open(browser, server.address, {viewport: {width: 360, height: 520}});
  await shows(page, first.id);
  await page.waitForTimeout(1200);
  const one = await picture(page);
  await page.waitForTimeout(600);
  assert.notEqual(await picture(page), one, 'it moves by itself');
  await page.getByRole('button', {name: 'Pause'}).click();
  await page.waitForTimeout(500);
  const still = await picture(page);
  await page.waitForTimeout(600);
  assert.equal(await picture(page), still, 'it rests while paused');
  const changes = async (what, act) => { const old = await picture(page); await act(); await page.waitForTimeout(2500); assert.notEqual(await picture(page), old, what); };
  await changes('a button turns it', () => page.getByRole('button', {name: 'Turn left'}).click());
  await changes('dragging turns it', async () => { await page.mouse.move(120, 210); await page.mouse.down(); await page.mouse.move(200, 210, {steps: 3}); await page.mouse.up(); });
  await changes('the wheel brings it closer', () => page.mouse.wheel(0, -300));
  await page.locator('canvas').focus();
  await changes('a key turns it', () => page.keyboard.press('ArrowRight'));
  assert.deepEqual(wrong, []);
  assert.deepEqual(elsewhere, [], 'nothing comes from elsewhere');
  await close();
});

test('every animal has its own address, and the way back works', async () => {
  const {page, wrong, close} = await open(browser, server.address);
  await shows(page, first.id);
  await page.click(`.animals a[data-id=${second.id}]`);
  await shows(page, second.id);
  assert.equal(await title(page), second.name);
  assert.equal(new URL(page.url()).pathname, `/${address(second)}/`);
  assert.match(await page.title(), new RegExp(second.name));
  await page.goBack();
  await shows(page, first.id);
  assert.equal(await title(page), first.name);
  assert.deepEqual(wrong, []);
  await close();
});

test('the last click wins', async () => {
  const {page, wrong, close} = await open(browser, server.address), last = animals.at(-1);
  await shows(page, first.id);
  await page.click(`.animals a[data-id=${second.id}]`);
  await page.click(`.animals a[data-id=${last.id}]`);
  await shows(page, last.id);
  await page.waitForTimeout(1500);
  assert.equal(await title(page), last.name);
  assert.deepEqual(wrong, []);
  await close();
});

test('nothing moves for people who asked for less motion, until they want it', async () => {
  const {page, close} = await open(browser, server.address, {reducedMotion: 'reduce'});
  await shows(page, first.id);
  await page.waitForTimeout(800);
  const one = await picture(page);
  await page.waitForTimeout(800);
  assert.equal(await picture(page), one);
  await page.getByRole('button', {name: 'Continue'}).click();
  await page.waitForTimeout(800);
  assert.notEqual(await picture(page), one);
  await close();
});

test('without 3D the picture stays, and the links still work', async () => {
  const {page, close} = await open(browser, 'about:blank');
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto(server.address);
  assert.match(await page.locator('.note').textContent(), /can’t show the 3D view/);
  if (existsSync(`walkers/${first.id}/wide.webp`)) assert.ok(await page.locator('#view img').evaluate(image => image.decode().then(() => image.naturalWidth > 500)));
  await page.click(`.animals a[data-id=${second.id}]`);
  await page.waitForURL(`**/${address(second)}/`);
  assert.equal(await title(page), second.name);
  await close();
});

test('it comes back when the graphics chip has let go of it', async () => {
  const {page, close} = await open(browser, server.address);
  await shows(page, first.id);
  await page.evaluate(() => { window.lose = document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context'); window.lose.loseContext(); });
  await page.waitForFunction(() => /has stopped/.test(document.querySelector('.note').textContent));
  await page.evaluate(() => window.lose.restoreContext());
  await page.waitForFunction(() => document.querySelector('.note').hidden);
  const one = await picture(page);
  await page.waitForTimeout(800);
  assert.notEqual(await picture(page), one);
  await close();
});
