// What a visitor can do on the built page: npm run build && npm run test:browser
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {after, afterEach, before, test} from 'node:test';
import sharp from 'sharp';
import {scenes} from '../../src/scenes.ts';
import {launch, open, picture, serve, shows} from './open.mjs';

const animals = scenes.map(scene => ({
  ...scene,
  ...JSON.parse(readFileSync(`walkers/${scene.id}/about.json`, 'utf8')),
}));
const [first, second] = animals;
let server, browser;
before(async () => {
  server = await serve();
  browser = await launch();
});
afterEach(() => Promise.all(browser.contexts().map(context => context.close()))); // A test that failed leaves its page open, and that would go on drawing.
after(async () => {
  await browser.close();
  server.close();
});
const title = page => page.locator('h1').textContent();
async function checkProfile(page, animal) {
  const expected = `3D ${animal.name} | Mesozoic Labs Playground`;
  assert.equal(await page.title(), expected);
  assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), expected);
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), animal.canonical);
  assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), animal.canonical);
  assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'), animal.image);
  for (const tag of ['meta[name="description"]', 'meta[property="og:description"]'])
    assert.ok((await page.locator(tag).getAttribute('content')).includes(animal.name));
  const icon = page.locator('link[rel="icon"]'),
    touch = page.locator('link[rel="apple-touch-icon"]');
  const favicon = new URL(await icon.evaluate(link => link.href));
  assert.equal(favicon.pathname, '/play/favicon.ico');
  assert.ok(favicon.searchParams.get('v'));
  assert.equal(await touch.evaluate(link => link.href), server.address + 'apple-touch-icon.png');
  assert.equal(await touch.getAttribute('sizes'), '180x180');
  for (const [label, url] of [
    ['Animal profile', animal.profile],
    ['Simulations', animal.simulations],
  ]) {
    const link = page.getByRole('link', {name: `${label} for ${animal.name}`, exact: true});
    assert.equal(await link.count(), url ? 1 : 0);
    if (url) {
      assert.equal(await link.getAttribute('href'), url);
      assert.equal(await link.textContent(), label);
    }
  }
  assert.equal(await page.locator('.kind').textContent(), 'Animated reconstruction');
  const sea = JSON.parse(readFileSync(`places/${animal.place}/place.json`, 'utf8')).ground.water > 0;
  const alone = sea || Boolean(animal.flightHeight);
  assert.equal(await page.locator('.robot').isHidden(), alone);
  if (!alone) assert.match(await page.locator('.robot').textContent(), /Scripted walk in simulation/);
}
/** Waits for an animal. Then its name, the mark in the menu and the address have to say the same. */
const isOn = async (page, animal) => {
  await shows(page, animal.id);
  await checkProfile(page, animal);
  assert.deepEqual(
    [
      await title(page),
      await page.locator('.animals a[aria-current]').getAttribute('data-id'),
      new URL(page.url()).pathname,
    ],
    [animal.name, animal.id, `/play/${animal.address}/`],
  );
};

test('without scripts there is a picture with name, facts and the way to every animal', async () => {
  for (const animal of animals) {
    const {page, wrong, close} = await open(browser, `${server.address}${animal.address}`, {javaScriptEnabled: false});
    assert.equal(await title(page), animal.name);
    await checkProfile(page, animal);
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
  await page.getByRole('button', {name: 'Pause animation'}).click();
  await page.waitForTimeout(500);
  const still = await picture(page);
  await page.waitForTimeout(600);
  assert.equal(await picture(page), still, 'it rests while paused');
  const changes = async (what, act) => {
    const old = await picture(page);
    await act();
    await page.waitForTimeout(2500);
    assert.notEqual(await picture(page), old, what);
  };
  await changes('a button turns it', () => page.getByRole('button', {name: 'Turn left'}).click());
  await changes('another one looks from above', () => page.getByRole('button', {name: 'From above'}).click());
  // Drag and zoom on the exposed canvas, between the study links and the controls.
  const y = await page.evaluate(() => {
    const top = document.querySelector('.title').getBoundingClientRect().bottom;
    const bottom = document.querySelector('.bar').getBoundingClientRect().top;
    return Math.round((top + bottom) / 2);
  });
  for (const x of [120, 200])
    assert.equal(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName, [x, y]), 'CANVAS');
  await changes('dragging turns it', async () => {
    await page.mouse.move(120, y);
    await page.mouse.down();
    await page.mouse.move(200, y, {steps: 3});
    await page.mouse.up();
  });
  await changes('the wheel brings it closer', () => page.mouse.wheel(0, -300));
  await page.locator('canvas').focus();
  await changes('a key turns it', () => page.keyboard.press('ArrowRight'));
  assert.deepEqual(wrong, []);
  assert.deepEqual(elsewhere, [], 'nothing comes from elsewhere');
  await close();
});

test('the camera buttons and keyboard take the same 15 degree steps', async () => {
  const {page, close} = await open(browser, server.address + 'keuppia/?still', {
    reducedMotion: 'reduce',
    hasTouch: true,
    viewport: {width: 390, height: 844},
  });
  await shows(page, 'keuppia_levante');
  assert.match(await page.locator('.hint').innerText(), /Drag to turn · Pinch to zoom/);
  const yaw = () =>
    page.evaluate(() => {
      const {
        look,
        inside: {camera},
      } = window.playground.view;
      look.aim(Infinity);
      const {x, z} = camera.position.clone().sub(look.spot);
      return Math.round((Math.atan2(-z, x) * 180) / Math.PI);
    });
  const start = await yaw();
  const left = page.getByRole('button', {name: 'Turn left'});
  assert.equal(await left.getAttribute('title'), 'Turn left 15° (←)');
  await left.tap();
  assert.equal(await yaw(), start - 15);
  await page.keyboard.press('Tab');
  await page.locator('canvas').focus();
  assert.match(await page.locator('.hint').innerText(), /Home resets/);
  await page.keyboard.press('ArrowRight');
  assert.equal(await yaw(), start);
  await close();
});

test('every animal has its own address, and the way back works', async () => {
  const {page, wrong, close} = await open(browser, server.address);
  await shows(page, first.id);
  await checkProfile(page, first);
  await page.click(`.animals a[data-id=${second.id}]`);
  await shows(page, second.id);
  assert.equal(await title(page), second.name);
  assert.equal(new URL(page.url()).pathname, `/play/${second.address}/`);
  await checkProfile(page, second);
  assert.deepEqual(
    await page.$$eval('.animals a', links => links.map(({href}) => new URL(href).pathname)),
    animals.map(animal => `/play/${animal.address}/`),
    'the links lead to the same places as before',
  );
  assert.match(
    await page.locator('link[rel=canonical]').getAttribute('href'),
    new RegExp(`/${second.address}/$`),
    'phones share this one',
  );
  await page.goBack();
  await shows(page, first.id);
  await checkProfile(page, first);
  assert.equal(await title(page), first.name);
  assert.deepEqual(wrong, []);
  await close();
});

test('a tour leads through all animals and back to where it began', async () => {
  // It begins with the last one, for that one swims: so the robot comes later.
  const last = animals.at(-1),
    {page, wrong, close} = await open(browser, `${server.address}${last.address}/`);
  await shows(page, last.id);
  for (const animal of animals) {
    const {id, name} = animal;
    await page.click(`.animals a[data-id=${id}]`);
    await shows(page, id);
    await page.waitForTimeout(700);
    assert.equal(await title(page), name);
    await checkProfile(page, animal);
    assert.deepEqual(wrong, [], `on the way to ${name}`);
  }
  await close();
});

test('the last click wins', async () => {
  const {page, wrong, close} = await open(browser, server.address),
    last = animals.at(-1);
  await shows(page, first.id);
  await page.click(`.animals a[data-id=${second.id}]`);
  await page.click(`.animals a[data-id=${last.id}]`);
  await shows(page, last.id);
  await page.waitForTimeout(1500);
  assert.equal(await title(page), last.name);
  // Once more, while the file of the one before is being unpacked.
  await page.evaluate(
    ([before, last]) => {
      const go = id => document.querySelector(`.animals a[data-id=${id}]`).click(),
        address = URL.createObjectURL;
      let pictures = 0;
      URL.createObjectURL = file => {
        if (++pictures === 3) queueMicrotask(() => go(last));
        return address.call(URL, file);
      };
      go(before);
    },
    [second.id, first.id],
  );
  await shows(page, first.id);
  assert.equal(await title(page), first.name);
  assert.deepEqual(wrong, []);
  await close();
});

test('a new choice counts as well while the graphics chip still prepares the last one', async () => {
  const {page, wrong, close} = await open(browser, 'about:blank'),
    last = animals.at(-1);
  await page.addInitScript(() => {
    // A chip that finishes the programs of a new scene only when it is told to. The ones of the ground come before the last file is there, so it doesn't hold them back.
    const chip = WebGL2RenderingContext.prototype,
      {getExtension, getProgramParameter, linkProgram} = chip,
      DONE = 0x91b1,
      held = new WeakSet();
    chip.getExtension = function (name) {
      return name === 'KHR_parallel_shader_compile' ? {COMPLETION_STATUS_KHR: DONE} : getExtension.call(this, name);
    };
    chip.getProgramParameter = function (program, what) {
      return what === DONE ? !window.holds || !held.has(program) : getProgramParameter.call(this, program, what);
    };
    chip.linkProgram = function (program) {
      if (window.holds && document.querySelector('progress').value === 1) {
        held.add(program);
        window.prepares = true;
      }
      linkProgram.call(this, program);
    };
  });
  await page.goto(server.address);
  await shows(page, first.id);
  await page.evaluate(() => {
    window.holds = true;
  });
  await page.click(`.animals a[data-id=${last.id}]`);
  await page.waitForFunction(() => window.prepares);
  await page.click(`.animals a[data-id=${second.id}]`);
  await page.waitForFunction(() => document.querySelector('progress').value === 1); // Everything of the second one is there, but nothing can be drawn yet.
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    window.holds = false;
  });
  await shows(page, second.id);
  await page.waitForTimeout(700);
  assert.equal(await title(page), second.name);
  const one = await picture(page);
  await page.waitForTimeout(800);
  assert.notEqual(await picture(page), one, 'it moves');
  assert.deepEqual(wrong, []);
  // Now the choice that comes in between doesn't load. Then the one before it is here as soon as the chip is ready.
  await page.evaluate(() => {
    window.holds = true;
    window.prepares = false;
  });
  await page.click(`.animals a[data-id=${last.id}]`);
  await page.waitForFunction(() => window.prepares);
  await page.route('**/*.glb', route => route.abort());
  await page.click(`.animals a[data-id=${first.id}]`);
  await page.waitForFunction(() => /didn’t load/.test(document.querySelector('.note').textContent));
  await page.evaluate(() => {
    window.holds = false;
  });
  await isOn(page, last);
  await close();
});

test('who goes back before the next animal has arrived still sees the first one move', async () => {
  // The robot only walks on land. Its file arrives when everybody is at sea again.
  const swimmer = animals.find(
    ({place}) => JSON.parse(readFileSync(`places/${place}/place.json`, 'utf8')).ground.water > 0,
  );
  const {page, wrong, close} = await open(browser, `${server.address}${swimmer.address}/`);
  await shows(page, swimmer.id);
  let arrive;
  const held = new Promise(done => {
      arrive = done;
    }),
    models = [];
  await page.route(/\/model-.*\.glb$/, async route => {
    models.push(route.request().url());
    await held;
    await route.continue();
  });
  await page.click(`.animals a[data-id=${first.id}]`);
  await page.waitForFunction(() => !document.querySelector('progress').hidden);
  await page.goBack();
  assert.equal(await title(page), swimmer.name);
  assert.ok(await page.locator('progress').isHidden(), 'it is still here, so nothing has to arrive');
  arrive();
  await page.waitForTimeout(5000);
  assert.equal(models.length, 2, 'the animal and the robot were on their way');
  const one = await picture(page);
  await page.waitForTimeout(800);
  assert.notEqual(await picture(page), one);
  assert.equal(await title(page), swimmer.name);
  assert.deepEqual(wrong, []);
  await close();
});

test('what breaks off on the way is fetched once more, and then the next click tries again', async () => {
  const {page, close} = await open(browser, server.address),
    other = animals.find(({place}) => place !== first.place);
  await shows(page, first.id);
  let tries = 0;
  await page.route(/\/model-.*\.glb$/, route => (++tries < 4 ? route.abort() : route.continue()));
  await page.route(/\.webp$/, async route => {
    await new Promise(done => setTimeout(done, 1500));
    await route.continue();
  }); // Something else still arrives after that.
  await page.click(`.animals a[data-id=${other.id}]`);
  await page.waitForFunction(() => /didn’t load/.test(document.querySelector('.note').textContent));
  await page.waitForTimeout(2500);
  assert.equal(tries, 2);
  assert.ok(await page.locator('progress').isHidden(), 'nobody waits any more');
  assert.equal(await title(page), first.name);
  await page.click(`.animals a[data-id=${other.id}]`);
  await shows(page, other.id);
  assert.equal(tries, 4);
  assert.equal(await title(page), other.name);
  assert.ok(await page.locator('.note').isHidden());
  await close();
});

test('the first picture shows what the 3D view shows then', async () => {
  // A laptop, a tablet held sideways and a phone: each gets another one of the three pictures.
  for (const animal of animals)
    for (const [width, height] of [
      [1280, 720],
      [1024, 768],
      [390, 844],
    ]) {
      const {page, close} = await open(browser, `${server.address}${animal.address}/?still`, {
        viewport: {width, height},
      });
      await shows(page, animal.id);
      await page.addStyleTag({
        content: 'header, main { visibility: hidden; } #view > canvas { transition: none !important; }',
      });
      const {calls, triangles} = await page.evaluate(() => {
        const {view} = window.playground;
        view.still(0);
        // Counts for the main view, after the separate reflection pass.
        return view.inside.renderer.info.render;
      });
      if (animal.place === 'dry_river') {
        assert.ok(
          triangles > 0 && triangles <= 330000,
          `dry river draws ${triangles} triangles at ${width} × ${height}`,
        );
        assert.ok(calls > 0 && calls <= 40, `dry river takes ${calls} calls at ${width} × ${height}`);
      }
      // A little blurred, because the picture was drawn finer than the view.
      const look = async () =>
          sharp(await page.screenshot())
            .removeAlpha()
            .resize(160)
            .blur(1)
            .raw()
            .toBuffer(),
        view = await look();
      await page.evaluate(() => {
        document.querySelector('canvas').style.opacity = 0;
      });
      const first = await look(),
        off = first.reduce((sum, value, k) => sum + Math.abs(value - view[k]), 0) / first.length;
      assert.ok(
        off < 2.5,
        `${animal.id}, ${width} x ${height}: they differ by ${off.toFixed(1)} of 255. Either the picture is old: npm run pictures -- ${animal.id}. Or words lie on the animal and push the 3D view away: give "view" or "tall" in its about.json a larger "far", and make the pictures again`,
      );
      await close();
    }
});

test('the words leave the animal and the robot free', async () => {
  // A small phone, the same held sideways, and a tablet. Each opens the page anew, for the robot takes its place at the beginning.
  for (const animal of animals)
    for (const [width, height] of [
      [360, 640],
      [667, 375],
      [1024, 768],
    ]) {
      const {page, close} = await open(browser, `${server.address}${animal.address}/?still`, {
        viewport: {width, height},
      });
      await shows(page, animal.id);
      const hidden = await page.evaluate(() => {
        const {
            inside: {camera, animal, robot, lane},
            look,
          } = window.playground.view,
          words = [
            ...document.querySelectorAll('.kind, h1, .title p, .robot, .animals a, .hint, .tools button'),
          ].flatMap(element => {
            const range = document.createRange();
            range.selectNodeContents(element);
            return element.matches('button') ? element.getBoundingClientRect() : [...range.getClientRects()];
          });
        look.aim(0);
        return [animal, robot]
          .filter(walker => walker?.root.visible)
          .map(walker => {
            const {size, reach} = walker.entry.measured,
              {back, front, low = 0, high = size.height, side} = reach ?? size,
              [x, z] = walker === robot ? [lane.x, lane.z] : [0, 0];
            const corners = [back, front].flatMap(ahead =>
              [low, high].flatMap(y =>
                [-side, side].map(right =>
                  camera.position
                    .clone()
                    .set(x + ahead, y, z + right)
                    .project(camera),
                ),
              ),
            );
            const [xs, ys] = [
                corners.map(({x}) => ((1 + x) / 2) * innerWidth),
                corners.map(({y}) => ((1 - y) / 2) * innerHeight),
              ],
              [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
            let count = 0;
            for (let i = 0.5; i < 40; i++)
              for (let j = 0.5; j < 40; j++) {
                const x = left + (i / 40) * (right - left),
                  y = top + (j / 40) * (bottom - top);
                if (words.some(box => x > box.left && x < box.right && y > box.top && y < box.bottom)) count++;
              }
            return count / 1600;
          });
      });
      for (const [k, share] of hidden.entries())
        assert.ok(
          share < 0.1,
          `${width} x ${height}: words hide ${Math.round(100 * share)} % of ${k ? 'the robot beside ' : ''}${animal.id}`,
        );
      await close();
    }
});

test('nothing moves for people who asked for less motion, until they want it', async () => {
  const {page, close} = await open(browser, server.address, {reducedMotion: 'reduce'});
  await shows(page, first.id);
  await page.waitForTimeout(800);
  const one = await picture(page);
  await page.waitForTimeout(800);
  assert.equal(await picture(page), one);
  await page.getByRole('button', {name: 'Play animation'}).click();
  await page.waitForTimeout(800);
  assert.notEqual(await picture(page), one);
  await close();
});

test('without 3D the picture stays, and the links still work', async () => {
  const {page, close} = await open(browser, 'about:blank');
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(server.address);
  assert.match(await page.locator('.note').textContent(), /Still image · 3D unavailable/);
  assert.ok(await page.locator('.tools').isHidden());
  assert.equal(await page.locator('.feedback .profile').getAttribute('href'), first.profile);
  if (existsSync(`walkers/${first.id}/wide.webp`))
    assert.ok(await page.locator('#view img').evaluate(image => image.decode().then(() => image.naturalWidth > 500)));
  await page.click(`.animals a[data-id=${second.id}]`);
  await page.waitForURL(`**/${second.address}/`);
  assert.equal(await title(page), second.name);
  assert.equal(await page.locator('.feedback .profile').getAttribute('href'), second.profile);
  await close();
});

test('it comes back when the graphics chip has let go of it', async () => {
  const {page, close} = await open(browser, server.address),
    go = id => page.click(`.animals a[data-id=${id}]`);
  await shows(page, first.id);
  const lose = async () => {
    await page.evaluate(() => {
      window.chip ??= document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context');
      window.chip.loseContext();
    });
    await page.waitForFunction(() => /has stopped/.test(document.querySelector('.note').textContent));
  };
  const comesBack = async animal => {
    await page.evaluate(() => {
      delete document.documentElement.dataset.who;
      window.chip.restoreContext();
    });
    await isOn(page, animal);
    assert.ok(await page.locator('.note').isHidden());
  };
  await go(second.id);
  await lose();
  await comesBack(second); // The next animal was on its way.
  await lose();
  await go(first.id); // Somebody goes on meanwhile.
  await page.waitForTimeout(500);
  assert.match(await page.locator('.note').textContent(), /has stopped/);
  await comesBack(first);
  await page.route('**/*.glb', route => route.abort());
  await go(second.id); // What didn't load isn't wanted any more.
  await page.waitForFunction(() => /didn’t load/.test(document.querySelector('.note').textContent));
  await page.unroute('**/*.glb');
  await lose();
  await comesBack(first);
  const one = await picture(page);
  await page.waitForTimeout(800);
  assert.notEqual(await picture(page), one);
  await close();
});
