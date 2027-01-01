import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {test} from 'node:test';
import {devices, webkit} from 'playwright';

const id = 'G-A11YTEST',
  key = 'mesozoic_cookie_consent';
const website = 'https://mesozoiclabs.com',
  playground = website + '/play';
const tag = `https://www.googletagmanager.com/gtag/js?id=${id}`;
const skip =
  !readFileSync('dist/play/index.html', 'utf8').includes(id) &&
  `Build with GA_MEASUREMENT_ID=${id} to exercise analytics`;

test(
  'mobile Playground shares consent with the website and stops analytics when consent is withdrawn',
  {skip},
  async t => {
    const browser = await webkit.launch({executablePath: process.env.WEBKIT_PATH});
    t.after(() => browser.close());
    const context = await browser.newContext({...devices['iPhone 15 Pro'], serviceWorkers: 'block'});
    await context.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    // Real cookie domains, local files only. The tag stands in for Google by setting a client cookie.
    const external = [];
    await context.route('**/*', route => {
      const {origin, pathname, href} = new URL(route.request().url());
      if (origin === website && pathname.startsWith('/play/'))
        return route.fulfill({path: join('dist', pathname, pathname.endsWith('/') ? 'index.html' : '')});
      if (href === website + '/') return route.fulfill({contentType: 'text/html', body: '<title>Website</title>'});
      external.push(href);
      if (href !== tag) return route.abort();
      return route.fulfill({
        contentType: 'text/javascript',
        body: "document.cookie = '_ga=test; Domain=mesozoiclabs.com; Path=/; Secure';",
      });
    });

    const page = await context.newPage();
    const button = name => page.getByRole('button', {name, exact: true});
    const accept = button('Accept cookies');
    const decline = button('Decline cookies');
    const preferences = button('Cookie preferences');
    const checkConsent = async choice => {
      const status = await page.evaluate(
        id => ({
          disabled: window['ga-disable-' + id],
          storage: window.dataLayer.filter(c => c[0] === 'consent').at(-1)[2].analytics_storage,
        }),
        id,
      );
      assert.deepEqual(status, {disabled: choice !== 'granted', storage: choice});
    };
    const configs = () =>
      page.evaluate(() => window.dataLayer.filter(c => c[0] === 'config').map(c => [c[1], c[2].cookie_domain]));
    const checkGranted = async () => {
      await page.waitForFunction(() => document.cookie.includes('_ga=test'));
      assert.ok(await accept.isHidden());
      await checkConsent('granted');
      assert.deepEqual(await configs(), [[id, 'mesozoiclabs.com']]);
    };

    await page.goto(playground + '/');
    assert.ok(await accept.isVisible());
    assert.ok(await button('Decline cookies').isVisible());
    await checkConsent('denied');
    assert.deepEqual(await page.evaluate(() => window.dataLayer.map(c => [c[0], c[1]])), [['consent', 'default']]);
    assert.deepEqual(await context.cookies(), []);
    assert.deepEqual(external, []);

    await accept.click();
    await checkGranted();
    const consent = (await context.cookies(website)).find(cookie => cookie.name === key);
    assert.equal(consent.value, 'granted');
    assert.equal(consent.domain, '.mesozoiclabs.com');
    assert.ok(consent.secure && consent.expires > Date.now() / 1000);
    assert.deepEqual(external, [tag]);

    // A direct visit to an animal should start with the existing choice.
    await page.goto(playground + '/keuppia/');
    await checkGranted();
    assert.deepEqual(external, [tag, tag]);

    // Reset on the website while the animal page remains open in another tab.
    const site = await context.newPage();
    await site.goto(website + '/');
    await site.evaluate(key => {
      document.cookie = `${key}=; Domain=mesozoiclabs.com; Path=/; Secure; Max-Age=0`;
    }, key);
    await page.bringToFront();
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await accept.waitFor();
    await checkConsent('denied');
    assert.deepEqual(await context.cookies(), []);

    // Accept again in the same document without loading or configuring the tag twice.
    await accept.click();
    await checkConsent('granted');
    assert.deepEqual(await configs(), [[id, 'mesozoiclabs.com']]);
    assert.ok(await page.locator('header .ml-cookie-icon').isHidden());
    await button('Toggle navigation bar').click();
    assert.equal(await preferences.innerText(), 'Cookie preferences');
    assert.equal(await preferences.locator('svg').count(), 0);
    assert.ok(await page.locator('#menu .ml-cookie-section').isVisible());
    await preferences.click();
    assert.ok(await page.locator('#menu').isHidden());
    assert.ok(await accept.isVisible());
    assert.ok(await decline.evaluate(button => button === document.activeElement));
    await checkConsent('granted');
    await button('Decline cookies').click();
    assert.ok(await accept.isHidden());
    await checkConsent('denied');
    assert.equal(await site.evaluate(() => document.cookie), `${key}=denied`);

    await page.reload();
    assert.ok(await accept.isHidden());
    await checkConsent('denied');

    // On wide screens the same action sits beside the color mode button.
    await page.setViewportSize({width: 1280, height: 720});
    await preferences.waitFor();
    assert.equal(await preferences.getAttribute('title'), 'Cookie preferences');
    assert.ok(await preferences.locator('svg').isVisible());
    const bounds = await preferences.boundingBox();
    assert.deepEqual([bounds.width, bounds.height], [44, 44]);
    const mode = await page.locator('header .ml-mode').boundingBox();
    assert.ok(Math.abs(mode.x - bounds.x - bounds.width - 8) < 0.5);
    await preferences.press('Enter');
    assert.ok(await decline.evaluate(button => button === document.activeElement));
    await checkConsent('denied');
    assert.deepEqual(await configs(), []);
    assert.deepEqual(external, [tag, tag]);
  },
);
