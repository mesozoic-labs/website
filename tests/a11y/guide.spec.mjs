// The build guide of the first robot in a browser. site.spec.mjs scans its pages too. The names of chapters and steps
// come from the copy in guides/, so that a new version of the guide does not break these tests.
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test, expect} from '@playwright/test';
import {audit, visit} from './page.mjs';

const plugins = createRequire(new URL('../../plugins/x.cjs', import.meta.url));
const {readGuide} = plugins('./build-guides.cjs'), {readList} = plugins('./guide-manifest.cjs'), {CHECK} = plugins('./guide-words.cjs');
const list = readList(), guide = readGuide(list.robots.find(({repository}) => repository), list);
const chapter = guide.pages.find(({kind, ready, steps, needs, safety_first}) => kind === 'chapter' && ready && safety_first && steps.length > 2 && needs[0].startsWith(CHECK));
const order = guide.pages.find(({kind}) => kind === 'list'), safety = `${guide.root}/safety`;
const {steps, needs} = chapter, lower = label => label.replace(/^(Step|Part)/, word => word.toLowerCase());
const bar = (page, {label}) => page.getByRole('checkbox', {name: `${label} is done`, exact: true});
const check = page => page.locator('main li').filter({has: page.locator('label')}).filter({hasNot: page.locator('li')}).getByRole('checkbox');

test('ticks stay and show the way on, until the reader forgets them', async ({page}) => {
  await visit(page, chapter.address);
  await expect(page.getByText(`of ${steps.length} steps done`)).toHaveCount(0);
  await bar(page, steps[0]).press('Space');
  await bar(page, steps[1]).check();
  await expect(page.locator(`[id="${steps[0].slug}"]`)).toHaveAccessibleName(/, done$/);
  await page.reload();
  await expect(bar(page, steps[1])).toBeChecked();
  await expect(bar(page, steps[2])).not.toBeChecked();
  await expect(page.getByText(`2 of ${steps.length} steps done.`)).toBeVisible();
  await expect(page.getByRole('link', {name: `Go on with ${lower(steps[2].label)}`})).toBeVisible();
  await audit(page);

  const next = {name: `${chapter.title}, ${lower(steps[2].label)}`, exact: true};
  await visit(page, list.address);
  await expect(page.getByRole('link', next)).toBeVisible();
  await visit(page, guide.root);
  await audit(page);
  await expect(page.locator(`[id="stage-${chapter.stage}"]`).getByRole('link', next), 'The ladder leads there too').toBeVisible();
  await page.getByRole('complementary', {name: 'Your build'}).getByRole('link', next).press('Enter');
  await expect(page).toHaveURL(`${chapter.address}#${steps[2].slug}`);
  await expect(page.locator(`[id="${steps[2].slug}"]`)).toBeInViewport();
  // The same from another site: the notes with the ticks come late, and must not push the step away.
  await page.goto('about:blank');
  await visit(page, `${chapter.address}#${steps[2].slug}`);
  await expect(page.locator(`[id="${steps[2].slug}"]`)).toBeInViewport();

  await visit(page, guide.root);
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', {name: 'Forget all my ticks'}).press('Enter');
  await expect(page.getByRole('complementary', {name: 'Your build'})).toHaveCount(0);
  await visit(page, chapter.address);
  await expect(bar(page, steps[0])).not.toBeChecked();
});

test('a tick moves nothing on the page, and the steps before it can be ticked at once', async ({page}) => {
  await visit(page, chapter.address);
  await page.addStyleTag({content: '* { overflow-anchor: none !important; }'}); // Safari does not hold a page in its place.
  const third = bar(page, steps[2]), place = (box = third) => box.evaluate(box => box.getBoundingClientRect().top);
  await expect(page.getByText('Tick each step when it is done. This device remembers it.')).toBeVisible();
  await third.focus();
  const before = await place();
  await third.press('Space');
  await expect(page.getByText(`1 of ${steps.length} steps done.`)).toBeVisible();
  expect(await place()).toBe(before);
  for (const step of steps.slice(3)) { // Nor does any other one after it.
    const box = bar(page, step);
    await box.focus();
    const before = await place(box);
    await box.press('Space');
    expect(await place(box), step.label).toBe(before);
    await box.press('Space');
  }
  await third.focus();
  const again = await place();
  await page.getByRole('button', {name: 'Tick them too'}).press('Enter');
  await expect(third).toBeFocused();
  await expect(page.getByText(`3 of ${steps.length} steps done.`)).toBeVisible();
  await expect(page.getByRole('button', {name: 'Tick them too'})).toHaveCount(0);
  expect(await place()).toBe(again);
});

test('an old page says that newer ticks need a newer page', async ({page}) => {
  await visit(page, chapter.address);
  await page.evaluate(key => localStorage.setItem(key, '{"v":2}'), `mesozoic_build:${chapter.block}`);
  await visit(page, chapter.address);
  await expect(page.getByText('This page is older than your ticks. Load it again.')).toBeVisible();
});

test('a chapter is done when its check is ticked, also in the menu', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 800});
  await visit(page, chapter.address);
  for (const box of (await check(page).all()).slice(-needs.length)) await box.check();
  await expect(page.getByText('You finished this chapter on')).toBeVisible();
  await expect(page.getByRole('link', {name: `${chapter.title}, done`, exact: true})).toBeVisible();
  await visit(page, guide.root);
  await expect(page.locator(`[id="stage-${chapter.stage}"]`)).toContainText(/1 of \d+ chapters done/);
});

test('a further motor goes through its chapters with fresh ticks', async ({page}) => {
  const stage = guide.stages.find(({again, ready}) => again && ready), {again, block} = stage, chapters = guide.pages.filter(({kind, stage: number}) => kind === 'chapter' && number === stage.number);
  const tick = {day: '2027-01-02', commit: '1234567'}, all = chapters.flatMap(({name, steps, needs}) => [...steps.map(step => `${name}#${step.name}`), ...needs.map(need => `${name}#${need}`), `${name}#${CHECK}`]);
  const place = again.places.findLast(({step}) => !step), last = chapters.find(({name}) => name === place.chapter), first = chapters.find(({name}) => !again.places.some(({chapter}) => chapter === name));
  await visit(page, guide.root);
  await page.evaluate(([key, kept]) => localStorage.setItem(key, kept), [`mesozoic_build:${block}`, JSON.stringify({v: 1, first: tick, seen: {}, ticks: Object.fromEntries(all.map(name => [name, tick]))})]);
  await visit(page, guide.root);
  await expect(page.getByText('You have done everything that is ready.', {exact: true})).toHaveCount(0);
  await visit(page, last.address);
  await expect(page.getByText(`This ${again.what} is done.`)).toBeVisible();
  await audit(page);
  page.once('dialog', dialog => dialog.dismiss());
  await page.getByRole('button', {name: `Begin with the next ${again.what}`}).press('Enter');
  await expect(bar(page, last.steps[0])).toBeChecked();
  page.once('dialog', dialog => dialog.accept());
  await page.getByRole('button', {name: `Begin with the next ${again.what}`}).press('Enter');
  await expect(page).toHaveURL(again.begin.address);
  const kept = await page.evaluate(key => Object.keys(JSON.parse(localStorage.getItem(key)).ticks), `mesozoic_build:${block}`);
  expect(kept, 'Exactly the ticks of its places are gone').toEqual(all.filter(name => !again.places.some(({chapter, step}) => step ? name === `${chapter}#${step}` : name.startsWith(`${chapter}#`))));
  await visit(page, last.address);
  await expect(bar(page, last.steps[0])).not.toBeChecked();
  await visit(page, list.address);
  await expect(page.getByRole('link', {name: again.begin.words, exact: true})).toHaveAttribute('href', again.begin.address);
  await visit(page, first.address);
  await expect(page.getByText('You finished this chapter on')).toBeVisible();
});

test('an order list counts what is there and shows what is missing', async ({page}) => {
  await visit(page, order.address);
  const row = page.getByRole('row').filter({has: page.getByRole('checkbox', {name: `Have it: ${order.rows[0]}`, exact: true})}), other = page.getByRole('row').filter({has: page.getByRole('checkbox', {name: `Have it: ${order.rows.at(-1)}`, exact: true})});
  await row.getByRole('checkbox').check();
  await expect(page.getByText(`You have 1 of ${order.rows.length}.`)).toBeVisible();
  await page.getByRole('checkbox', {name: 'Show only what is missing'}).press('Space');
  await expect(row).toBeHidden();
  await expect(other).toBeVisible();
  await audit(page);
  await expect(page.locator('main [class*="panel"]'), 'Only the bar of the list, and no empty note above it').toHaveCount(1);
  const boxes = {includeHidden: true}, section = await page.locator('table').filter({has: page.getByRole('checkbox', boxes)}).first().getByRole('checkbox', boxes).all(), all = page.getByText('You have everything of this section.').filter({visible: true});
  await expect(all).toHaveCount(section.length === 1 ? 1 : 0);
  for (const box of section) await box.evaluate(box => box.checked || box.click());
  await expect(all).toHaveCount(1);
  await visit(page, guide.root);
  await expect(page.getByText('Parts that you have:')).toBeVisible();
});

test('the red box becomes one line for somebody who has read Safety, but not on paper', async ({page}) => {
  await visit(page, chapter.address);
  const red = page.getByText(guide.about.warning).first(), read = page.getByRole('checkbox', {name: 'I have read this page'});
  await expect(red).toBeVisible();
  await visit(page, safety);
  await read.check();
  // What has to be true before every session is asked for each time.
  const each = check(page).first();
  if (await each.count()) await each.check();
  await page.reload();
  await expect(read).toBeChecked();
  if (await each.count()) await expect(each).not.toBeChecked();
  await visit(page, chapter.address);
  await expect(page.getByText('You read Safety on')).toBeVisible();
  await expect(red).toBeHidden();
  await page.emulateMedia({media: 'print'});
  await expect(red).toBeVisible();
  await expect(page.getByText('You read Safety on')).toBeHidden();
});

test('paper gets the chapter and nothing to press', async ({page}) => {
  await visit(page, chapter.address);
  await page.emulateMedia({media: 'print'});
  await expect(page.getByRole('heading', {level: 1})).toBeVisible();
  for (const hidden of [page.getByRole('navigation'), page.getByRole('button', {name: 'Decline cookies'}), page.getByText(`${steps[0].label} is done`), page.getByText('Something wrong or unclear?')]) {
    for (const element of await hidden.all()) await expect(element).toBeHidden();
  }
  await expect(page.getByText(`mesozoiclabs.com${chapter.address}`)).toBeVisible();
});

test('a second tab shows a new tick at once, and drops none', async ({page, context}) => {
  const other = await context.newPage();
  await visit(page, chapter.address);
  await visit(other, chapter.address);
  await bar(page, steps[0]).check();
  await expect(bar(other, steps[0])).toBeChecked();
  await bar(other, steps[1]).check();
  await expect(bar(page, steps[1])).toBeChecked();
  await expect(bar(page, steps[0])).toBeChecked();
});

test('a browser that keeps nothing holds the ticks on the page and says so', async ({page}) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', {get() { throw new DOMException('off', 'SecurityError'); }}); });
  await visit(page, chapter.address);
  await expect(page.getByText('Tick each step when it is done.', {exact: true})).toBeVisible();
  await expect(page.getByText('This browser does not keep your ticks. They are gone when you close the page.')).toBeVisible();
  await bar(page, steps[0]).check();
  await expect(bar(page, steps[0])).toBeChecked();
  expect(errors).toEqual([]);
});

test('a picture opens large and gives the focus back', async ({page}) => {
  await visit(page, guide.root);
  const small = page.getByRole('button', {name: /^Open the picture large: /}).first();
  // The plus has a strip of its own. On the picture it would lie on the words of a drawing.
  const [button, picture] = [await small.boundingBox(), await small.locator('img').boundingBox()];
  expect(button.y + button.height - picture.y - picture.height).toBeGreaterThanOrEqual(32);
  await small.press('Enter');
  const large = page.getByRole('dialog');
  await expect(large.getByRole('button', {name: 'Close'})).toBeFocused();
  await audit(page);
  await page.keyboard.press('Escape');
  await expect(large).toHaveCount(0);
  await expect(small).toBeFocused();
});

test('pictures and files work under the rules of static/_headers, and a program in one of them does not', async ({page}) => {
  const [, policy] = /^\/assets\/images\/\*\n +Content-Security-Policy: (.+)$/m.exec(readFileSync(new URL('../../static/_headers', import.meta.url), 'utf8'));
  await page.route(/\/assets\/images\/|\/files\/(?!.*\.pdf$)/, async route => {
    const response = await route.fetch();
    await route.fulfill({response, headers: {...response.headers(), 'content-security-policy': policy, 'x-content-type-options': 'nosniff'}});
  });
  const evil = '<svg xmlns="http://www.w3.org/2000/svg"><title>quiet</title><script>document.querySelector("title").textContent = "ran"</script></svg>', title = page.locator('title');
  for (const [headers, words] of [[{}, 'ran'], [{'content-security-policy': policy}, 'quiet']]) {
    await page.route('**/img/evil.svg', route => route.fulfill({contentType: 'image/svg+xml', headers, body: evil}));
    await page.goto('/img/evil.svg');
    await expect(title).toHaveText(words);
    await page.unroute('**/img/evil.svg');
  }

  await visit(page, chapter.address);
  const pictures = page.locator('main img');
  expect(await pictures.count()).toBeGreaterThan(0);
  for (const picture of await pictures.all()) { // They load when they come near.
    await picture.scrollIntoViewIfNeeded();
    await expect.poll(() => picture.evaluate(picture => picture.complete && picture.naturalWidth), await picture.getAttribute('src')).toBeGreaterThan(0);
  }
  await visit(page, guide.pages.find(({archives}) => archives).address);
  for (const ending of ['zip', 'dxf']) {
    const link = page.locator(`main a[href$=".${ending}"]`).first(), download = page.waitForEvent('download');
    await link.click();
    expect((await download).suggestedFilename()).toBe((await link.getAttribute('href')).split('/').at(-1));
    expect(await (await download).failure()).toBeNull();
  }
});

test('an address with an end that nobody can read opens its page', async ({page}) => {
  await visit(page, `${chapter.address}#%`);
  await expect(page.getByRole('heading', {level: 1, name: chapter.title})).toBeVisible();
  await bar(page, steps[0]).check();
  await expect(bar(page, steps[0])).toBeChecked();
});

test('nothing on a phone scrolls sideways, also with letters twice as large', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  for (const {address} of guide.pages.filter(({kind, name}) => kind !== 'chapter' || name === chapter.name)) {
    await visit(page, address);
    const over = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(await over(), address).toBeLessThanOrEqual(1);
    await page.addStyleTag({content: 'html { font-size: 200% !important; }'});
    expect(await over(), `${address} with large letters`).toBeLessThanOrEqual(1);
  }
});

test.describe('without JavaScript', () => {
  test.use({javaScriptEnabled: false});
  test('every word of a chapter is there, and its links work', async ({page}) => {
    await page.goto(chapter.address);
    await expect(page.getByText(guide.about.warning).first()).toBeVisible();
    await expect(bar(page, steps[0])).toBeDisabled();
    await expect(page.getByRole('link', {name: new RegExp(`^Something wrong or unclear in ${lower(steps[0].label)} ?\\?$`)})).toHaveAttribute('href', /^https:\/\/github\.com\/.+\/issues\/new\?template=/);
  });
});
