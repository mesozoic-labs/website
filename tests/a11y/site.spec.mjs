// Run on the production build. See ACCESSIBILITY.md for setup and manual checks.
import {readdirSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test, expect} from '@playwright/test';
import sharp from 'sharp';
import {generateStatus} from '../../worker/certification.ts';
import {mockCertification, statusFile} from './certification.mjs';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const {models} = createRequire(import.meta.url)('../../src/data/species.generated.json');
const pages = readdirSync(new URL('../../build/', import.meta.url), {recursive: true})
  .filter(path => path.endsWith('.html'))
  .map(path => (path === 'index.html' ? '/' : '/' + path.slice(0, -5).replaceAll('\\', '/')));

const media = 'https://media.mesozoiclabs.com/replays/';
const cors = {'Access-Control-Allow-Origin': '*'};

// Keep all scans independent of live releases. Tests can override individual pointers.
test.beforeEach(async ({page}) => {
  await mockCertification(page);
  await page.route(media + '**', route => route.fulfill({status: 404, headers: cors}));
  await page.route(media + 'compsognathus_longipes/anatomical/ppo/hold/*/poster.webp', route =>
    route.fulfill({headers: cors, path: 'static/img/animals/compsognathus_longipes-anatomical.webp'}),
  );
});

function replay(species, stage, release, plant) {
  return {
    schema: 'mesozoic-replay/v1',
    species,
    embodiment: 'anatomical',
    algorithm: 'ppo',
    stage,
    release,
    plant,
    videos: {clean: release + '/clean.mp4', dashboard: release + '/dashboard.mp4'},
    poster: release + '/poster.webp',
  };
}

async function visit(page, path) {
  const response = await page.goto(path);
  expect(response.ok()).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-has-hydrated', 'true', {timeout: 15_000});
}

async function expectProfileOverview(page) {
  const tabs = page.getByRole('main').getByRole('tab');
  await expect(tabs).toHaveText([/^Overview/, /^Movement tests/]);
  await expect(page.getByRole('tab', {name: /^Replays/, includeHidden: true})).toHaveCount(0);
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel')).toHaveAccessibleName(/^Overview/);
}

function animalName(slug) {
  const genus = slug.split('_')[0];
  return genus[0].toUpperCase() + genus.slice(1);
}

async function expectSpeciesPages(page, slug, current, query = '') {
  const name = animalName(slug);
  const main = page.getByRole('main');
  const nav = main.getByRole('navigation', {name: name + ' pages'});
  const base = '/animals/' + slug;
  for (const [label, suffix] of [
    ['Animal profile', ''],
    ['Fossil record', '/fossils'],
    ['Simulations', '/simulations'],
  ]) {
    const link = nav.getByRole('link', {name: label, exact: true});
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', base + suffix + query);
  }
  await expect(nav.locator('a[aria-current="page"]')).toHaveAccessibleName(current);
  await expect(main.getByRole('tab', {includeHidden: true})).toHaveCount(0);
  return nav;
}

async function expectClosedRecordings(panel) {
  await expect(panel.locator('details[open]')).toHaveCount(0);
  await expect(panel.locator('video[controls]:visible, img[src$=".gif"]:visible')).toHaveCount(0);
}

async function expectNoOverflow(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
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

// Stand in for Google's script so nothing is counted. Leave a cookie to test withdrawal.
async function stubAnalytics(context) {
  await context.route('https://www.googletagmanager.com/**', route =>
    route.fulfill({
      contentType: 'text/javascript',
      body: "document.cookie = '_ga=test; Path=/'",
    }),
  );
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
    return violations.flatMap(rule =>
      rule.nodes.map(node => ({
        rule: rule.id,
        element: node.target,
        problem: node.failureSummary,
      })),
    );
  });
  expect(findings).toEqual([]);
}

// Exercise every published simulation, including species added to the collection later.
for (const path of pages.filter(path => /^\/animals\/[^/]+\/simulations$/.test(path))) {
  test('trial layout ' + path, async ({page, viewport}) => {
    await visit(page, path);
    await page.evaluate(() => document.fonts.ready);
    const trial = page.locator('main section[data-simulation]').first();
    const play = trial.getByRole('button', {name: /^Play /});
    await expect(play).toBeVisible();
    await expect(trial.locator('a[href^="/docs/"]').first()).toBeVisible();
    await expect(trial.getByRole('link', {name: 'View code on GitHub'})).toHaveAttribute(
      'href',
      /^https:\/\/github.com\//,
    );
    await expect(trial.getByRole('link', {name: 'Credits and licenses'})).toBeVisible();
    await expect(trial.getByRole('link', {name: /^Original recording/})).toBeVisible();

    const results = page.locator('main section[data-simulation] + section');
    await expect(results).toHaveAccessibleName('Trial measurements');
    await expect(results.getByRole('link', {name: 'Source of trial measurements'})).toBeVisible();
    const readings = results.locator('dl > div');
    await expect(readings).toHaveCount(4);
    const rows = await readings.evaluateAll(items => items.map(item => item.getBoundingClientRect().top));
    expect(new Set(rows).size).toBe(viewport.width <= 784 ? 2 : 1);

    const cover = await play.boundingBox();
    const note = await trial.locator('p').first().boundingBox();
    const title = await trial.getByRole('heading', {level: 2}).boundingBox();
    expect(cover.width / cover.height).toBeCloseTo(1.6, 2);
    expect(cover.y).toBeGreaterThanOrEqual(title.y + title.height);
    expect(cover.y - title.y - title.height).toBeLessThan(25);
    if (viewport.width <= 784) {
      expect(note.y).toBeGreaterThanOrEqual(cover.y + cover.height);
    } else {
      expect(note.x).toBeGreaterThanOrEqual(cover.x + cover.width);
    }
    await expectNoOverflow(page);
  });
}

for (const path of [
  ...pages,
  '/animals?habitat=marine&sort=za',
  '/animals?habitat=aerial',
  '/animals/triceratops?version=75-cm',
  '/animals/triceratops_horridus?version=anatomical',
  '/animals/compsognathus_longipes?version=robot',
  '/animals/compsognathus_longipes/simulations?version=robot',
]) {
  test(`scan ${path}`, {tag: '@scan'}, async ({page, colorScheme}) => {
    await visit(page, path);
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('heading', {level: 1})).toHaveCount(1);
    const species = /^\/animals\/([a-z_]+)(?:\/(fossils|simulations))?(\?.*)?$/.exec(path);
    if (path === '/animals/triceratops?version=75-cm') {
      await expect(page).toHaveURL('/animals/triceratops/simulations?version=75-cm#robot-heading');
      await expect(page.locator('#robot-heading')).toBeInViewport();
      const versions = page.getByRole('navigation', {name: 'Choose a robot version'});
      await expect(versions.getByRole('link', {name: /75 cm/})).toHaveAttribute('aria-current', 'true');
    } else if (species?.[1] === 'triceratops_horridus') {
      await expectProfileOverview(page);
    } else if (species) {
      const [, slug, section, query] = species;
      const label = {fossils: 'Fossil record', simulations: 'Simulations'}[section] ?? 'Animal profile';
      await expectSpeciesPages(page, slug, label, query);
    }
    await audit(page);
    await expectNoOverflow(page);
  });
}

test('the flight chart compares both descents at the same time from the keyboard', async ({page}) => {
  await visit(page, '/docs/flight-models');
  const slider = page.getByRole('slider', {name: /Elapsed time/});
  await expect(slider).toHaveAttribute('aria-valuetext', /4.00 seconds.*93.6 m high.*21.5 m high/);
  await slider.press('Home');
  await expect(slider).toHaveAttribute('aria-valuetext', /0.00 seconds.*100.0 m high.*100.0 m high/);
  await slider.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', /0.25 seconds.*99.8 m high.*99.7 m high/);
  await expectNoOverflow(page);
});

test('the wing diagram overlays the measured forces on the skin', async ({page}) => {
  await visit(page, '/docs/models/quetzalcoatlus_northropi/anatomical');
  const view = page.locator('figure').filter({has: page.getByRole('group', {name: 'Air forces per wing'})});
  const option = name => view.getByRole('radio', {name, exact: true});
  await expect(option('1 panel')).toBeChecked();
  await expect(view.locator('circle')).toHaveCount(2);
  await option('1 panel').press('ArrowLeft');
  await expect(option('Skin only')).toBeChecked();
  await expect(view.locator('circle')).toHaveCount(0);
  await option('4 strips').check();
  await expect(view.locator('circle')).toHaveCount(8);
  await option('4 strips').press('ArrowRight');
  await expect(option('8 strips')).toBeChecked();
  await expect(view.locator('circle')).toHaveCount(16);
  await expect(view.locator('figcaption')).toContainText('6.381 m');
  await expectNoOverflow(page);
});

test('choose the aerial study and open both scripted flight recordings', async ({page}) => {
  const slug = 'quetzalcoatlus_northropi';
  const route = '/animals/' + slug;
  await visit(page, '/animals');
  await page.getByRole('link', {name: 'Aerial', exact: true}).press('Enter');
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('status').filter({hasText: '1 aerial animal'})).toBeAttached();
  await page.getByRole('link', {name: /^Quetzalcoatlus/}).press('Enter');
  await expect(page).toHaveURL(route);
  const nav = await expectSpeciesPages(page, slug, 'Animal profile');
  await expect(page.locator('#scene-description')).toContainText('Quetzalcoatlus gliding');
  const panel = page.getByRole('main');
  const preview = panel.locator('video[data-clip="glide"]');
  const play = panel.getByRole('button', {name: /^Play glide/});
  await expect(preview).not.toHaveAttribute('src');
  await expect(panel).not.toContainText('95.15 m');
  await play.press('Enter');
  await expect(preview).toBeVisible();
  await expect(preview).toHaveAttribute('src', `/videos/${slug}_anatomical_reference_glide.mp4`);
  await expect(panel.getByRole('link', {name: /Explore results/})).toBeVisible();
  await preview.press('Escape');
  await expect(play).toBeFocused();
  await nav.getByRole('link', {name: 'Simulations'}).press('Enter');
  await expect(page).toHaveURL(route + '/simulations');
  await expectSpeciesPages(page, slug, 'Simulations');
  await expectClosedRecordings(panel);
  const glide = panel.locator('video[data-clip="glide"]');
  await expect(glide).toHaveAttribute('preload', 'none');
  await expect(glide).not.toHaveAttribute('src');
  await expect(panel.getByRole('heading', {name: 'Gliding in still air'})).toBeVisible();
  const supported = await glide.evaluate(el => el.canPlayType('video/mp4; codecs="avc1.64001F"'));
  await panel.getByRole('button', {name: 'Play Quetzalcoatlus gliding in still air'}).press('Enter');
  await expect(glide).toHaveAccessibleName('Quetzalcoatlus gliding in still air (silent video)');
  await expect(glide).toHaveAttribute('src', `/videos/${slug}_anatomical_reference_glide.mp4`);
  await expect(glide).toHaveJSProperty('controls', true);
  if (supported) await expect.poll(() => glide.evaluate(el => el.currentTime)).toBeGreaterThan(0);
  await expect(panel.locator('details[open]')).toHaveCount(0);
  await expect(panel.getByRole('region', {name: 'Trial measurements'})).toContainText('95.15 m');
  await expectNoOverflow(page);

  await panel.getByRole('link', {name: 'Bank correction', exact: true}).click();
  await expect(panel.locator('#bank')).toBeInViewport();
  const bank = panel.getByRole('article', {name: 'Correcting a bank', exact: true});
  await expect(bank.getByText('Scripted study')).toBeVisible();
  await bank.locator('summary').press('Enter');
  await expect(panel.locator('details[open]')).toHaveCount(1);
  const video = bank.locator('details[open] video[controls]');
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute('data-clip', 'bank');
  await expect(video).toHaveAttribute('src', `/videos/${slug}_anatomical_bank_recovery.mp4`);
  await expectNoOverflow(page);
  await audit(page);
  await page.reload();
  await expectSpeciesPages(page, slug, 'Simulations');
  await expectClosedRecordings(panel);
});

test('skip link bypasses navigation and preferences', async ({page}) => {
  await visit(page, '/?utm_source=x'); // Shared links often carry such a mark.
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', {name: 'Skip to main content'});
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await page.keyboard.press('Tab');
  const explore = page.getByRole('link', {name: 'Explore in 3D'});
  await expect(explore).toBeFocused();
  await expect(explore).toHaveAttribute('href', 'https://mesozoiclabs.com/play/triceratops/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', {name: 'Help build it'})).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/collaborate');
  await expect(page.getByRole('heading', {level: 1, name: 'Join in'})).toBeInViewport();
});

test(
  'the living animal on the front page turns into the robot once visitors see it',
  {tag: '@safari'},
  async ({page}) => {
    await visit(page, '/#join');
    const robot = page.getByRole('img', {name: 'its rear half is a robot'});
    await page.waitForTimeout(2000);
    expect(await robot.evaluate(picture => picture.style.getPropertyValue('--x')), 'The change has not started.').toBe(
      '',
    );
    await page.evaluate(() => scrollTo(0, 0));
    await expect(page.getByText('body and tail are stand-ins')).toHaveCSS('opacity', '1', {timeout: 15_000});
    await expect(robot).toHaveCSS('mask-image', 'none');
    await expect(robot).toHaveJSProperty('complete', true);
    expect(await robot.evaluate(picture => picture.naturalWidth)).toBeGreaterThan(1000);

    // Follow a legacy bookmark from another page to check the section after the header changes.
    await visit(page, '/timeline');
    await visit(page, '/#robot');
    await expect(page.locator('html')).toHaveClass(/front/);
    expect(
      Math.abs(await page.locator('#robot').evaluate(section => section.getBoundingClientRect().top)),
    ).toBeLessThan(2);
  },
);

test('the project menu opens the robot and contribution pages at the top', {tag: '@safari'}, async ({page}) => {
  await visit(page, '/animals/triceratops');
  const main = page.getByRole('main');
  await (await menuLink(page, 'The Robot')).press('Enter');
  await expect(page).toHaveURL('/robot');
  await expect(main.getByRole('heading', {level: 1, name: 'The Triceratops robot'})).toBeInViewport();
  await expect(main.getByRole('link', {name: /Read the build guide/})).toHaveAttribute(
    'href',
    /triceratops-robot.*docs\/guide\/README.md/,
  );
  await main.getByRole('link', {name: 'Project timeline'}).click();
  await expect(page).toHaveURL('/timeline');
  // The URL changes before the router moves focus away from the persistent menu.
  await expect(main).toBeFocused();
  await (await menuLink(page, 'Join in')).press('Enter');
  await expect(page).toHaveURL('/collaborate');
  await expect(main.getByRole('heading', {level: 1, name: 'Join in'})).toBeInViewport();
  await expect(main.getByRole('link', {name: /Find tasks on GitHub/})).toHaveAttribute(
    'href',
    /CONTRIBUTING.md#where-hands-are-missing$/,
  );
  await main.getByRole('link', {name: 'Contact the team'}).press('Enter');
  await expect(page).toHaveURL('/collaborate#contact');
  await expect(page.locator('#contact a[href^="mailto:"]')).toBeInViewport();
});

const raptor = models.find(m => m.species === 'velociraptor_mongoliensis' && m.embodiment === 'anatomical');
const contract = raptor.model.plant_contract;
const raptorPlant = {
  physics_revision: contract.physics.revision,
  policy_interface_revision: contract.policy_interface.revision,
  visual_revision: contract.visual.revision,
};
const hubRevision = 'a'.repeat(40);
const hubTree = 'https://huggingface.co/mesozoic-labs/velociraptor-mongoliensis-anatomical-ppo/tree/' + hubRevision;

function holdSnapshot(verdict, plant = raptorPlant) {
  return generateStatus(async (model, stage) => {
    if (model.species !== raptor.species || model.embodiment !== raptor.embodiment) return null;
    return stage.id === 'hold' ? {verdict, plant, hubRevision, gateKind: stage.gateKind} : {hubRevision};
  });
}

test('Join in separates preview reviews from training and filters the certification board', async ({page}) => {
  const snapshot = await holdSnapshot({status: 'preview'});
  await page.route(statusFile, route => route.fulfill({json: snapshot}));
  await visit(page, '/collaborate');
  await page.getByRole('link', {name: 'Explore behaviors'}).press('Enter');
  await expect(page).toHaveURL('/collaborate#certification');
  const board = page.getByRole('region', {name: 'Behavior certification board'});
  await expect(board.getByRole('heading', {name: 'Ready to contribute'})).toBeVisible();
  const review = board.getByRole('button', {name: /Review Hold replay.*Velociraptor/});
  await review.press('Enter');
  const dialog = page.getByRole('dialog', {name: /Hold.*Velociraptor/});
  await expect(dialog.getByRole('link', {name: 'View preview'})).toHaveAttribute(
    'href',
    /velociraptor_mongoliensis\/simulations.*#movements-hold$/,
  );
  await expect(dialog.getByRole('link', {name: /Hugging Face record/})).toHaveAttribute('href', hubTree + '/hold');
  await expect(dialog.getByRole('link', {name: /Colab/})).toHaveCount(0);
  await dialog.locator('summary').press('Enter');
  await expect(dialog.locator('details p')).toHaveText(raptor.stages.find(stage => stage.id === 'hold').pass_criteria);
  await expectNoOverflow(page);
  await audit(page);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(review).toBeFocused();

  const table = board.getByRole('table');
  await board.getByRole('combobox', {name: 'Status'}).selectOption('preview');
  await expect(table.getByRole('button')).toHaveCount(1);
  await expect(table.getByRole('button')).toHaveAccessibleName(/Velociraptor.*Hold.*Preview only/);
  await board.getByRole('combobox', {name: 'Model'}).selectOption('robot');
  await expect(board.getByText(/No matching behaviors/)).toBeVisible();
  await board.getByRole('combobox', {name: 'Status'}).selectOption('');
  await expect(table.getByRole('button', {name: /Triceratops.*Robot.*Hold/})).toBeVisible();
  await expect(table.getByRole('button', {name: /Anatomical/})).toHaveCount(0);
  await expectNoOverflow(page);
});

test('Join in opens the next eligible land task and keeps marine curricula available without the status file', async ({
  page,
}) => {
  const snapshot = await holdSnapshot({status: 'replicated', passingSeeds: 2});
  await page.route(statusFile, route => route.fulfill({json: snapshot}));
  await visit(page, '/collaborate');
  const ready = page.getByRole('list', {name: 'Ready to contribute'});
  await ready.getByRole('button', {name: /Train Recover.*Velociraptor/}).press('Enter');
  const dialog = page.getByRole('dialog', {name: /Recover.*Velociraptor/});
  await expect(dialog.locator('pre')).toContainText('BEHAVIOR = "recover"');
  // The prerequisite exists, but the requested behavior has no folder yet.
  await expect(dialog.getByRole('link', {name: /Hugging Face record/})).toHaveAttribute('href', hubTree);
  await expect(dialog.getByRole('link', {name: /Colab/})).toBeVisible();
  await expect(dialog.getByRole('link', {name: /GitHub Actions/})).toHaveAttribute(
    'href',
    '/docs/getting-started/quick-start#train-with-github-actions',
  );
  await expect(dialog).toContainText('Hold');
  await page.keyboard.press('Escape');
  await page.route(statusFile, route => route.fulfill({status: 503}));
  await page.reload();
  await expect(page.getByText(/Some land results are unavailable/)).toBeVisible();
  await expect(ready).not.toContainText('Train Recover');
  await expect(ready).toContainText('Quetzalcoatlus');
  const board = page.getByRole('region', {name: 'Behavior certification board'});
  await expect(board).not.toContainText(/experimental/i);
  await board.getByRole('combobox', {name: 'Habitat'}).selectOption({label: 'Marine'});
  const table = board.getByRole('table', {name: 'Certification by model and behavior'});
  for (const species of [/Keuppia/, /Nanaimoteuthis/]) {
    await expect(table.getByRole('button', {name: species})).toHaveCount(4);
    await expect(ready.getByRole('button', {name: species})).toBeVisible();
  }
});

test('Join in separates independent PPO training and scripted trials from certifications', async ({page}) => {
  await visit(page, '/collaborate#certification');
  const board = page.getByRole('region', {name: 'Behavior certification board'});
  const habitat = board.getByRole('combobox', {name: 'Habitat'});
  const ready = board.getByRole('list', {name: 'Ready to contribute'});
  const studies = board.getByRole('region', {name: 'Independent PPO training and scripted trials'});
  const table = board.getByRole('table', {name: 'Certification by model and behavior'});

  await habitat.selectOption({label: 'Marine'});
  await expect(table).toBeVisible();
  await expect(table.getByRole('button')).toHaveCount(8);
  await expect(table.getByRole('button', {name: /Blocked/})).toHaveCount(6);
  await expect(studies).not.toBeVisible();
  await expect(board).not.toContainText(/Arm curl|Fin strokes|experimental/i);
  await expect(ready).toContainText('Nanaimoteuthis');
  await expect(ready).not.toContainText('Quetzalcoatlus');
  await ready.getByRole('button', {name: /Train Hold.*Keuppia/}).press('Enter');
  const swimmer = page.getByRole('dialog', {name: /Keuppia/});
  await expect(swimmer.locator('pre')).toContainText('RUN_KIND = "certify"');
  await expect(swimmer.getByRole('link', {name: /Hugging Face record/})).toHaveCount(0);
  await expect(swimmer.getByRole('link', {name: 'View simulations'})).toHaveAttribute(
    'href',
    '/animals/keuppia_levante/simulations#movements-hold',
  );
  await swimmer.getByRole('combobox', {name: 'Run kind'}).selectOption('screen');
  await expect(swimmer.locator('pre')).toContainText('RUN_KIND = "screen"');
  await expect(swimmer.locator('pre')).toContainText('TOTAL_TIMESTEPS = 5120');
  await expect(swimmer.getByRole('link', {name: /Colab/})).toBeVisible();
  await expect(swimmer.getByRole('link', {name: /GitHub Actions/})).toHaveAttribute(
    'href',
    '/docs/getting-started/quick-start#train-with-github-actions',
  );
  await page.keyboard.press('Escape');
  const recover = table.getByRole('button', {name: /Keuppia.*Recover/});
  await recover.press('Enter');
  await expect(swimmer).toContainText('Blocked');
  await expect(swimmer.locator('pre')).toContainText('BEHAVIOR = "recover"');
  await expect(swimmer.locator('pre')).toContainText('RUN_KIND = "screen"');
  await expect(swimmer.getByRole('combobox')).toHaveCount(0);
  // Open a different stage before the browser dispatches the queued close.
  // The new dialog must start at its own default run kind and stay open.
  await ready.getByRole('button', {name: /Train Hold.*Keuppia/}).evaluate(button => {
    document.querySelector('#certification dialog').close();
    button.click();
  });
  await expect(swimmer.getByRole('combobox', {name: 'Run kind'})).toHaveValue('certify');
  await expect(swimmer.locator('pre')).toContainText('BEHAVIOR = "hold"');
  await expectNoOverflow(page);
  await page.keyboard.press('Escape');

  await habitat.selectOption({label: 'Aerial'});
  await expect(table).not.toBeVisible();
  await expect(studies).not.toContainText('Keuppia');
  await ready.getByRole('button', {name: /Quetzalcoatlus/}).press('Enter');
  const flight = page.getByRole('dialog', {name: /Quetzalcoatlus/});
  await expect(flight.locator('pre')).toContainText('BEHAVIOR = "glide"');
  await expect(flight.locator('pre')).toContainText('TOTAL_TIMESTEPS = 800');
  await expect(flight.getByRole('link', {name: 'Study guide'})).toHaveAttribute(
    'href',
    '/docs/models/quetzalcoatlus_northropi/anatomical#train-a-glide',
  );
  await expect(flight.getByRole('link', {name: /Colab/})).toBeVisible();
  const flightChoice = flight.getByRole('combobox', {name: 'Behavior'});
  await expect(flightChoice.getByRole('option')).toHaveCount(6);
  for (const behavior of ['hold', 'recover', 'locomote', 'follow_direction']) {
    await flightChoice.selectOption(behavior);
    await expect(flight.locator('pre')).toContainText(`BEHAVIOR = "${behavior}"`);
    await expect(flight.locator('pre')).toContainText('RUN_KIND = "screen"');
    await expect(flight.locator('pre')).toContainText('TOTAL_TIMESTEPS = 800');
    await expect(flight).toContainText('4.6°');
    await expect(flight.getByRole('link', {name: 'Study guide'})).toHaveAttribute(
      'href',
      '/docs/flight-models#train-aerial-behaviors',
    );
  }
  await flightChoice.selectOption({label: 'Level glide'});
  await expect(flight).toContainText('Scripted trial');
  await expect(flight.getByRole('link', {name: 'Study guide'})).toHaveAttribute(
    'href',
    '/docs/flight-models#run-the-glide',
  );
  await expect(flight.getByRole('link', {name: /Colab/})).toHaveCount(0);
  await expect(flight.getByRole('link', {name: 'View simulations'})).toHaveAttribute(
    'href',
    /quetzalcoatlus_northropi\/simulations/,
  );
  await flight.getByRole('button', {name: 'Close'}).press('Enter');

  await habitat.selectOption({label: 'Land'});
  await expect(table.getByRole('button', {name: /Velociraptor.*Hold/})).toBeVisible();
  await expect(table.getByRole('button', {name: /Stegosaurus/})).toHaveCount(0);
  await expect(studies.getByRole('button', {name: /Stegosaurus.*Reference walk/})).toBeVisible();
  await expect(ready).not.toContainText('Nanaimoteuthis');
  await expectNoOverflow(page);

  await ready.getByRole('button', {name: /Stegosaurus/}).click();
  const walk = board.getByRole('dialog', {name: /Stegosaurus/});
  await expect(walk.locator('pre')).toContainText('BEHAVIOR = "locomote"');
  await expect(walk.locator('pre')).toContainText('TOTAL_TIMESTEPS = 168');
  await expect(walk.getByRole('link', {name: 'Study guide'})).toHaveAttribute(
    'href',
    '/docs/models/stegosaurus_stenops/anatomical#train-a-walking-policy',
  );
  await expect(walk.getByRole('link', {name: /Colab/})).toBeVisible();
  await walk.getByRole('combobox', {name: 'Behavior'}).selectOption({label: 'Reference walk'});
  await expect(walk.locator('pre')).toContainText('environments.stegosaurus_stenops.anatomical.validate');
  await expect(walk.getByRole('link', {name: /Colab/})).toHaveCount(0);

  // Native close events are queued. Reproduce a filter change before React
  // receives that event, without depending on browser timing.
  await habitat.evaluate(select => {
    document.querySelector('#certification dialog').close();
    select.value = 'marine';
    select.dispatchEvent(new Event('change', {bubbles: true}));
  });
  await expect(table).toContainText('Keuppia');
  await expect(board.getByRole('dialog')).toHaveCount(0);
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
  for (const path of ['/animals', '/animals/allosaurus_fragilis']) {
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

test('the home color mode control follows system changes and remembers an override', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 800});
  await page.emulateMedia({colorScheme: 'dark', reducedMotion: 'reduce'});
  await visit(page, '/');
  const html = page.locator('html');
  const toggle = page.getByRole('button', {name: /Switch between dark and light mode/});
  await expect(toggle).toHaveAttribute('title', 'system mode');
  await expect(toggle).toHaveCSS('width', '44px');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await toggle.press('Enter');
  await expect(html).toHaveAttribute('data-theme', 'light');
  await visit(page, '/animals');
  await expect(toggle).toHaveAttribute('title', 'light mode');
  await toggle.click();
  await page.emulateMedia({colorScheme: 'light'});
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await toggle.click();
  await expect(toggle).toHaveAttribute('title', 'system mode');
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({colorScheme: 'dark'});
  await expect(html).toHaveAttribute('data-theme', 'dark');
});

test('a Playground color mode keeps the destination section and page URL', async ({page}) => {
  await page.emulateMedia({colorScheme: 'light', reducedMotion: 'reduce'});
  await visit(page, '/#ml-theme=dark#robot');
  await expect(page).toHaveURL('/#robot');
  await expect(page.locator('html')).toHaveAttribute('data-theme-choice', 'dark');
  await expect(page.locator('#robot')).toBeInViewport();
  await visit(page, '/animals');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await visit(page, '/#ml-theme=system');
  await expect(page).toHaveURL('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test(
  'mobile logo and menu icon contrast with the profile, homepage and menu',
  {tag: '@safari'},
  async ({page, browserName}) => {
    await page.setViewportSize({width: 393, height: 699});
    await page.emulateMedia({colorScheme: 'dark', reducedMotion: 'reduce'});
    await visit(page, '/animals/tyrannosaurus_rex');
    const header = page.locator('.navbar__inner');
    const menu = page.getByRole('dialog', {name: 'Navigation'});
    const open = header.getByRole('button', {name: 'Toggle navigation bar'});

    // The orange eye alone used to remain visible on some phones. Check the
    // painted pixels of the dinosaur and wordmark independently of the theme CSS.
    async function checkLogo(container, white) {
      const logo = container.getByRole('link', {name: 'Mesozoic Labs', exact: true});
      await expect(logo).toHaveAttribute('href', '/');
      const png = await logo.locator('.navbar__logo').screenshot({animations: 'disabled', scale: 'css'});
      const {data, info} = await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject: true});
      let head = 0,
        lettering = 0,
        eye = 0;
      for (let i = 0; i < data.length; i += 3) {
        const r = data[i],
          g = data[i + 1],
          b = data[i + 2];
        if (r > 210 && g > 80 && g < 170 && b < 95) eye++;
        if (white ? Math.min(r, g, b) > 220 : Math.max(r, g, b) < 45) {
          if ((i / 3) % info.width < info.width * 0.39) head++;
          else lettering++;
        }
      }
      expect(head, 'Triceratops silhouette').toBeGreaterThan(100);
      expect(lettering, 'Mesozoic Labs lettering').toBeGreaterThan(100);
      expect(eye, 'orange eye').toBeGreaterThan(0);
    }

    async function checkHome(white) {
      // Measure an empty corner of the bar too. Counting just the foreground
      // would also pass if the entire header had been painted the same color.
      const bar = await header.screenshot({animations: 'disabled', scale: 'css'});
      const [background] = await sharp(bar).greyscale().raw().toBuffer();
      if (white) expect(background, 'Dark header').toBeLessThan(30);
      else expect(background, 'Light header').toBeGreaterThan(245);
      await checkLogo(header, white);
      const png = await open.locator('svg').screenshot({animations: 'disabled', scale: 'css'});
      const pixels = await sharp(png).greyscale().raw().toBuffer();
      const bars = pixels.filter(value => (white ? value > 220 : value < 45));
      expect(bars.length, 'Menu icon foreground').toBeGreaterThan(45);
    }

    await checkLogo(header, true);
    await header.getByRole('link', {name: 'Mesozoic Labs'}).click();
    await expect(page.locator('html')).toHaveClass(/\bfront\b/);
    await checkHome(true);
    await open.click();
    await checkLogo(menu, true);
    await menu.getByRole('button', {name: /Switch between dark and light mode/}).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await checkLogo(menu, false);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await checkHome(false);

    // Reopen in Light on a dark device. Chromium can also darken the painted
    // page independently of the colors reported by getComputedStyle.
    if (browserName === 'chromium') {
      const session = await page.context().newCDPSession(page);
      await session.send('Emulation.setAutoDarkModeOverride', {enabled: true});
    }
    await visit(page, '/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await checkHome(false);

    // Model a retained SVG tint and automatic image inversion in both engines.
    await page.addStyleTag({
      content: `
    .navbar__inner svg { color: white !important; }
    svg[role="img"] { filter: invert(1) hue-rotate(180deg); }
  `,
    });
    await checkHome(false);
  },
);

test('Playground offers a scene choice when the current species has no animation', async ({page}) => {
  const profile = '/animals/allosaurus_fragilis';
  const choices = '/animals?scenes=1&from=allosaurus_fragilis';
  await visit(page, profile);
  await expect(page.getByRole('contentinfo').getByRole('link', {name: 'Playground'})).toHaveAttribute('href', choices);
  await (await menuLink(page, 'Playground')).click();
  await expect(page).toHaveURL(choices);
  await expect(page.getByRole('main')).toContainText('Allosaurus has no Playground scene');
  await expect(page.getByRole('checkbox', {name: /3D scenes/})).toBeChecked();
  const scene = page.getByRole('article').getByRole('link', {name: /^View in 3D .*Tyrannosaurus rex/});
  await expect(scene).toHaveAttribute('href', 'https://mesozoiclabs.com/play/tyrannosaurus-rex/');
  await expectNoOverflow(page);
  await page.goBack();
  await expect(page).toHaveURL(profile);
});

test('footer groups the main destinations and keeps the privacy shortcut reachable', async ({page, viewport}) => {
  await visit(page, '/animals');
  const footer = page.getByRole('contentinfo');
  const groups = footer.getByRole('navigation', {name: 'Footer'});
  await expect(groups.getByRole('link', {name: 'Mesozoic Labs home'})).toHaveAttribute('href', '/');
  const headings = groups.getByRole('heading', {level: 2});
  await expect(headings).toHaveText(['Explore', 'Project', 'Community']);
  await expect(groups.getByRole('listitem')).toHaveText([
    'Animals',
    'Playground',
    'Blog',
    'The Robot',
    'Timeline',
    'Docs',
    'GitHub',
    'Join in',
    'Discussions',
    'Contact',
  ]);
  await expect(groups.getByRole('link', {name: 'Animals'})).toHaveAttribute('href', '/animals');
  const playground = groups.getByRole('link', {name: 'Playground', exact: true});
  await expect(playground).toHaveAttribute('href', 'https://mesozoiclabs.com/play/');
  await expect(playground).toHaveAttribute('target', '_self');
  const policies = footer.getByRole('navigation', {name: 'Policies and attribution'});
  await expect(policies.getByRole('link')).toHaveText(['Privacy and cookies', 'Robot licenses', 'Finding Theta']);
  for (const width of new Set([viewport.width, 390, 320])) {
    await page.setViewportSize({width, height: viewport.height});
    const rows = await headings.evaluateAll(items => items.map(item => item.offsetTop));
    expect(new Set(rows).size).toBe(width <= 352 ? 3 : 1);
    const sizes = await footer.getByRole('link').evaluateAll(links => links.map(link => link.offsetHeight));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(44);
    await expectNoOverflow(page);
  }
  await policies.getByRole('link', {name: 'Privacy and cookies'}).press('Enter');
  await expect(page).toHaveURL('/docs/privacy#cookie-settings');
  await expect(page.locator('#cookie-settings')).toBeInViewport();
});

test('enlarged text leaves room for both the logo and navigation', async ({page, context, viewport}) => {
  const session = await context.newCDPSession(page);
  await session.send('Page.setFontSizes', {fontSizes: {standard: 32}});
  await page.setViewportSize({width: viewport.width, height: 600});
  await visit(page, '/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('html')).toHaveCSS('font-size', '32px');
  const brand = await page.locator('.navbar__inner .navbar__logo').boundingBox();
  const animals = await page.locator('.navbar__inner .nav-animals').boundingBox();
  expect(brand.width).toBeGreaterThan(70);
  expect(brand.x + brand.width).toBeLessThanOrEqual(animals.x);
  expect(animals.y + animals.height).toBeLessThanOrEqual((await page.locator('h1').boundingBox()).y);
  const help = await page.getByRole('link', {name: 'Help build it'}).boundingBox();
  const picture = await page.locator('main picture img').first().boundingBox();
  expect(help.y + help.height).toBeLessThanOrEqual(picture.y + 1);
  const caption = await page.getByText('body and tail are stand-ins').boundingBox();
  expect(caption.y).toBeGreaterThanOrEqual(picture.y + picture.height - 1);
  await expectNoOverflow(page);
  await visit(page, '/animals/tyrannosaurus_rex');
  await expectNoOverflow(page);
  if (viewport.width > 996) {
    // Just above the mobile breakpoint the whole menu moves below the logo.
    await page.setViewportSize({width: 997, height: 600});
    const logo = await page.locator('.navbar__inner .navbar__logo').boundingBox();
    const first = await page.locator('.navbar__inner .nav-animals').boundingBox();
    expect(logo.width).toBeGreaterThan(70);
    expect(logo.y + logo.height).toBeLessThanOrEqual(first.y);
    await expectNoOverflow(page);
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
  const released = new Promise(resolve => {
    release = resolve;
  });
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

test(
  'the header reopens cookie preferences without changing consent until the visitor answers',
  {tag: '@safari'},
  async ({page, context, browserName}) => {
    if (browserName === 'webkit') await page.setViewportSize({width: 393, height: 699});
    await stubAnalytics(context);
    await visit(page, '/docs');
    await requireAnalytics(page);
    const header = page.locator('.navbar__inner');
    const menu = page.getByRole('dialog', {name: 'Navigation'});
    const preferences = area => area.getByRole('button', {name: 'Cookie preferences', exact: true});
    const accept = page.getByRole('button', {name: 'Accept cookies'});
    const decline = page.getByRole('button', {name: 'Decline cookies'});
    const consent = () =>
      page.evaluate(() => ({
        choice: window.mzAnalytics.read(),
        disabled: window[`ga-disable-${window.mzAnalytics.id}`],
        cookie: document.cookie.includes('_ga=test'),
      }));
    const granted = {choice: 'granted', disabled: false, cookie: true};
    const denied = {choice: 'denied', disabled: true, cookie: false};
    await accept.press('Enter');
    await expect(accept).toBeHidden();
    await expect.poll(consent).toEqual(granted);

    if (page.viewportSize().width <= 996) {
      await expect(preferences(header)).toBeHidden();
      const toggle = header.getByRole('button', {name: 'Toggle navigation bar'});
      await toggle.press('Enter');
      // Docs opens its own panel first. Preferences belong to the main menu.
      const back = menu.getByRole('button', {name: /Back to main menu/});
      await expect(back).toBeVisible();
      // The Docs drawer slides the primary panel off screen and marks it inert.
      const inactiveRow = menu.locator('.navbar-sidebar__item[inert] .ml-cookie-row');
      await expect(inactiveRow).toHaveCount(1);
      await expect(inactiveRow).not.toBeInViewport();
      await back.press('Enter');
      await preferences(menu).press('Enter');
      await expect(menu).toBeHidden();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    } else {
      // The desktop header stays in reach even when the banner would be far above the viewport.
      await page.getByRole('contentinfo').scrollIntoViewIfNeeded();
      await expect(page.getByRole('heading', {level: 1})).not.toBeInViewport();
      await preferences(header).press('Enter');
    }
    await expect(decline).toBeFocused();
    await expect(page.getByRole('region', {name: 'Cookie preferences'})).toBeInViewport({ratio: 1});
    expect(await consent()).toEqual(granted);
    await page.keyboard.press('Enter');
    await expect(decline).toBeHidden();
    expect(await consent()).toEqual(denied);
    await visit(page, '/animals');
    await expect(accept).toBeHidden();
    expect(await consent()).toEqual(denied);
  },
);

test('Google alone counts the pages, and a reset stops it in every open tab', async ({page, context}) => {
  await stubAnalytics(context);
  await visit(page, '/');
  await requireAnalytics(page);
  await page.getByRole('button', {name: 'Accept cookies'}).click();
  await expect.poll(() => page.evaluate(() => document.cookie)).toContain('_ga=test');
  // Most visitors accepted on an earlier page.
  await visit(page, '/');
  await page.getByRole('link', {name: 'Contact the team'}).click();
  await expect(page).not.toHaveURL('/');

  const policy = await context.newPage();
  await visit(policy, '/docs/privacy');
  await policy.getByRole('button', {name: 'Reset Cookie Preferences'}).click();
  await expect(policy.getByRole('button', {name: 'Decline cookies'})).toBeEnabled({timeout: 15000});

  // Google's script checks this switch before it records anything.
  expect(await page.evaluate(() => window[`ga-disable-${window.mzAnalytics.id}`])).toBe(true);
  expect(await context.cookies()).toEqual([]);
  // It notices page changes by itself. Another command here would count them twice.
  expect(await page.evaluate(() => window.dataLayer.map(([command]) => command))).toEqual([
    'consent',
    'consent',
    'js',
    'config',
    'consent',
  ]);
});

test('word wrapping reports whether it is active', async ({page}) => {
  await page.setViewportSize({width: 320, height: 640});
  await visit(page, '/docs/getting-started/quick-start');
  const wrap = page.getByRole('button', {name: 'Toggle word wrap'}).first();
  await expect(wrap).toHaveAttribute('aria-pressed', 'false');
  await wrap.press('Space');
  await expect(wrap).toHaveAttribute('aria-pressed', 'true');
});

test('cards open profiles first and the collection offers separate 3D links', async ({page, viewport}) => {
  for (const path of ['/', '/animals']) {
    await visit(page, path);
    const nav = page.getByRole('navigation', {name: 'Main', exact: true});
    await expect(nav.getByRole('link', {name: 'Animals', exact: true})).toBeVisible();
    await expect(page.locator('a[href^="/replays"]')).toHaveCount(0);
    const cards = page.getByRole('main').getByRole('article');
    if (path === '/') await expect(cards).toHaveCount(3);
    else expect(await cards.count()).toBeGreaterThan(3);
    const links = await cards.evaluateAll(items =>
      items.map(card => [...card.querySelectorAll('a')].map(a => a.getAttribute('href'))),
    );
    for (const [profile, ...extra] of links) {
      expect(profile).toMatch(/^\/animals\/[\w-]+$/);
      if (path === '/' || !extra.length) expect(extra).toEqual([]);
      else expect(extra).toEqual([expect.stringMatching(/^https:\/\/mesozoiclabs\.com\/play\/[a-z-]+\/$/)]);
    }
    if (path === '/animals') {
      const scene = cards.getByRole('link', {name: /^View in 3D .*Tyrannosaurus rex in the Playground$/});
      await expect(scene).toHaveAttribute('href', 'https://mesozoiclabs.com/play/tyrannosaurus-rex/');
      await expect(scene).toBeVisible();
    }

    // Count the cards in the first row at the project's desktop or phone size, plus tablet.
    const columns = () =>
      cards.evaluateAll(
        items => items.filter(item => item.getBoundingClientRect().top === items[0].getBoundingClientRect().top).length,
      );
    expect(await columns()).toBe(viewport.width <= 640 ? 1 : viewport.width <= 960 ? 2 : 3);
    if (viewport.width > 960) {
      await page.setViewportSize({width: 800, height: 900});
      expect(await columns()).toBe(2);
      await page.setViewportSize(viewport);
    }
  }
});

test('slow animal navigation announces loading until the profile arrives', async ({page}) => {
  await visit(page, '/animals');
  // Hold the route scripts so even a fast local server shows the progress bar.
  const loading = Promise.withResolvers();
  await page.route('**/assets/js/*.js', async route => {
    await loading.promise;
    await route.continue();
  });
  const progress = page.getByRole('progressbar', {name: 'Loading page'});
  try {
    await page.getByRole('link', {name: /^Tyrannosaurus/}).press('Enter');
    await expect(progress).toBeVisible();
    await expect(page.getByRole('region', {name: 'Page navigation'}).getByRole('progressbar')).toBeVisible();
    await audit(page);
  } finally {
    loading.resolve();
  }
  await expectSpeciesPages(page, 'tyrannosaurus_rex', 'Animal profile');
  await expect(progress).toHaveCount(0);
});

test('choose Tyrannosaurus, read its behaviors and open its walking replay', async ({page}) => {
  await visit(page, '/');
  await page.getByRole('link', {name: /^All 11 animals/}).press('Enter');
  await expect(page).toHaveURL('/animals');
  // Wait for the router's focus transfer before sending the next key.
  await expect(page.getByRole('main')).toBeFocused();
  await page.getByRole('link', {name: /^Tyrannosaurus/}).press('Enter');
  await expect(page).toHaveURL('/animals/tyrannosaurus_rex');
  const species = 'tyrannosaurus_rex';
  const nav = await expectSpeciesPages(page, species, 'Animal profile');
  const scene = page.getByRole('link', {name: /Open Playground/});
  await expect(scene).toHaveAttribute('href', 'https://mesozoiclabs.com/play/tyrannosaurus-rex/');
  await expect(scene).toBeVisible();
  const behaviors = nav.getByRole('link', {name: 'Simulations'});
  await expect(page.locator('#movements')).toBeHidden();
  await expectClosedRecordings(page.getByRole('main'));
  await behaviors.press('Enter');
  await expectSpeciesPages(page, species, 'Simulations');
  const studies = page.getByRole('main');
  const player = studies.locator('details[open] video[controls]:visible');
  await expect(studies.locator('#movements')).toBeVisible();
  const cards = studies.getByRole('article');
  const rex = models.find(model => model.species === 'tyrannosaurus_rex' && model.embodiment === 'anatomical');
  await expect(cards).toHaveCount(rex.stages.length);
  await expect(cards.getByText(/^(Ready|Preview)$/)).toHaveCount(rex.stages.length);
  await expect(cards.getByText('Preview', {exact: true})).toHaveCount(rex.stages.length);
  await expect(cards.locator('[data-status="missing"]')).toHaveCount(rex.stages.length);
  await expectClosedRecordings(studies);
  await expectNoOverflow(page);
  await audit(page);
  const replay = (name, subtitle) =>
    studies
      .getByRole('article', {name, exact: true})
      .locator('details > summary')
      .filter({hasText: 'Watch replay'})
      .filter({hasText: subtitle});
  await expect(replay('Standing', 'PPO simulation')).toBeVisible();
  await expect(replay('Standing', 'PPO simulation')).toContainText('Plant revision unknown');
  const scripted = studies.locator('[data-simulation="' + species + '"]');
  await expect(scripted).toContainText('Physics r13');
  await cards.getByRole('link', {name: 'See the scripted walk'}).press('Enter');
  await expect(studies.locator('#simulation')).toBeInViewport();
  await scripted.getByRole('button', {name: 'Play Tyrannosaurus walking on level ground'}).press('Enter');
  const walk = scripted.locator('video[data-clip="walk"]');
  await expect(walk).toHaveAttribute('src', /tyrannosaurus_rex.*reference_walk/);
  await expect(walk).toHaveJSProperty('controls', true);
  await expect(cards).toHaveCount(rex.stages.length);
  await expectNoOverflow(page);
  await audit(page);
  await replay('Walking', 'PPO simulation').press('Enter');
  await expect(studies.locator('details[open]')).toHaveCount(1);
  await expect(player).toHaveAttribute('src', rex.stages.find(stage => stage.id === 'locomote').video.path);
  await replay('Standing', 'PPO simulation').press('Enter');
  await expect(studies.locator('details[open]')).toHaveCount(1);
  await expect(player).toHaveCount(1);
  const standingPath = rex.stages.find(stage => stage.id === 'hold').video.path;
  await expect(player).toHaveAttribute('src', standingPath);
  // Some Chromium builds lack H.264. Exercise playback itself where available.
  if (await player.evaluate(video => video.canPlayType('video/mp4; codecs="avc1.64001F"'))) {
    await player.evaluate(video => {
      video.muted = true;
      return video.play();
    });
    await expect.poll(() => player.evaluate(video => video.currentTime)).toBeGreaterThan(0);
  }
  await nav.getByRole('link', {name: 'Animal profile'}).press('Enter');
  await expectSpeciesPages(page, species, 'Animal profile');
  await expect(player).toHaveCount(0);
  await behaviors.click();
  await expectSpeciesPages(page, species, 'Simulations');
  await expectClosedRecordings(studies);
  const standing = studies.locator('video[src="' + standingPath + '"]');
  await expect(standing).toHaveJSProperty('paused', true);
  await expect(standing).toHaveJSProperty('currentTime', 0);
});

test('published walking replay pairs both views without replacing the archive or scripted study', async ({page}) => {
  const species = 'tyrannosaurus_rex';
  const base = media + species + '/anatomical/ppo/';
  const requests = [];
  let release = 'a'.repeat(64);
  let plant = {physics_revision: 12, policy_interface_revision: 19, visual_revision: 5};
  let text = {description: 'The animal takes three steps.', dashboard_summary: 'Speed reaches 1 m/s.'};
  await page.route(base + '**', route => {
    const path = route.request().url().slice(base.length);
    requests.push(path);
    if (path === 'hold/latest.json') return route.fulfill({headers: cors, json: {stage: 'hold'}});
    if (path === 'locomote/latest.json') {
      return route.fulfill({headers: cors, json: {...replay(species, 'locomote', release, plant), ...text}});
    }
    if (path.endsWith('.mp4')) {
      return route.fulfill({headers: cors, path: 'static/videos/tyrannosaurus_rex_anatomical_ppo_stage2_best.mp4'});
    }
    if (path.endsWith('.webp')) {
      return route.fulfill({headers: cors, path: 'static/img/animals/tyrannosaurus_rex-anatomical.webp'});
    }
    return route.fallback();
  });
  await visit(page, '/animals/' + species);
  const nav = await expectSpeciesPages(page, species, 'Animal profile');
  expect(requests).toEqual([]);
  const behaviors = nav.getByRole('link', {name: 'Simulations'});
  await behaviors.press('Enter');
  const panel = page.getByRole('main');
  const walking = panel.getByRole('article', {name: 'Walking', exact: true});
  const published = walking.locator('details').filter({hasText: 'Published PPO · Clean and dashboard'});
  const summary = published.locator('summary');
  await expect(summary).toContainText(/Watch replay.*Older plant.*Physics r12.*Policy interface r19.*Visual r5/);
  await expectClosedRecordings(panel);
  await expect(published.locator('video')).toHaveCount(0);
  await expect
    .poll(() => [...requests].sort())
    .toEqual(['follow_direction/latest.json', 'hold/latest.json', 'locomote/latest.json', 'recover/latest.json']);
  await expect(walking.locator('[data-status]')).toHaveText('Preview');
  await expect(
    panel.getByRole('article', {name: 'Standing'}).locator('summary').filter({hasText: 'PPO simulation'}),
  ).toBeVisible();
  await expect(panel.getByRole('article', {name: 'Regaining balance'})).toContainText('No replay yet');
  await summary.press('Enter');
  const video = published.locator('video');
  const source = base + 'locomote/' + release + '/';
  await expect(video).toHaveAttribute('src', source + 'clean.mp4');
  await expect(video).toHaveAttribute('poster', source + 'poster.webp');
  await expect(video).toHaveAccessibleDescription(/takes three steps.*One episode without overlays/);
  await expect(video).not.toHaveAccessibleDescription(/Speed reaches/);
  const clean = published.getByRole('button', {name: /^Clean view for Walking/});
  const dashboard = published.getByRole('button', {name: /^Dashboard view for Walking/});
  await expect(clean).toHaveAttribute('aria-pressed', 'true');
  await dashboard.press('Space');
  await expect(dashboard).toBeFocused();
  await expect(dashboard).toHaveAttribute('aria-pressed', 'true');
  await expect(video).toHaveAttribute('src', source + 'dashboard.mp4');
  await expect(video).toHaveAccessibleDescription(/takes three steps.*Speed reaches 1 m\/s/);
  await expect(published.locator('a[href="' + source + 'dashboard.mp4"]')).toBeVisible();
  await expect(published.locator('a[href^="https://huggingface.co/"]')).toHaveCount(0);
  await expectNoOverflow(page);
  await audit(page);
  await behaviors.hover();
  await expect(behaviors).toHaveCSS('border-bottom-color', await behaviors.evaluate(el => getComputedStyle(el).color));
  await page.emulateMedia({forcedColors: 'active'});
  await expect(behaviors).toHaveCSS('border-bottom-width', '3px');
  await expect(behaviors).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', {name: 'Animal profile'})).not.toHaveAttribute('aria-current');
  await expect(dashboard).toHaveCSS('border-style', 'double');
  await expect(clean).toHaveCSS('border-style', 'solid');
  await clean.click();
  await expect(clean).toHaveCSS('border-style', 'double');
  await expect(dashboard).toHaveCSS('border-style', 'solid');
  await page.emulateMedia({forcedColors: 'none'});
  await walking.locator('summary').filter({hasText: 'PPO simulation'}).press('Enter');
  await expect(walking.locator('details[open] video')).toHaveAttribute('src', /^\/videos\//);
  await expect(walking.getByRole('link', {name: 'See the scripted walk'})).toHaveAttribute('href', '#simulation');
  await expect(panel.locator('video[data-clip="walk"]')).toHaveCount(1);

  // A new release on the next visit can have no recorded revisions.
  await nav.getByRole('link', {name: 'Animal profile'}).press('Enter');
  await expectSpeciesPages(page, species, 'Animal profile');
  release = 'b'.repeat(64);
  plant = undefined;
  text = {};
  await behaviors.press('Enter');
  await expect(summary).toContainText('Plant revision unknown');
  await expectClosedRecordings(panel);
  await summary.press('Enter');
  await expect(video).toHaveAttribute('src', base + 'locomote/' + release + '/clean.mp4');
  await expect(video).toHaveAccessibleDescription(/description of this episode is unavailable/);
  await expect(video).not.toHaveAccessibleDescription(/takes three steps/);
});

test('Simulations reads certification from the Hub snapshot independently of the replay', async ({page}) => {
  const base = media + raptor.species + '/anatomical/ppo/hold/';
  const manifest = {
    ...replay(raptor.species, 'hold', 'b'.repeat(64), raptorPlant),
    status: 'replicated',
    certification: {passing_seeds: 2, required_seeds: 2},
  };
  let snapshot = await generateStatus(async () => null);
  let lookups = 0;
  let recordings = 0;
  await page.route(statusFile, route => {
    lookups++;
    return route.fulfill({json: snapshot});
  });
  await page.route(base + 'latest.json', route => {
    recordings++;
    return route.fulfill({headers: cors, json: manifest});
  });
  await visit(page, '/animals/' + raptor.species);
  const nav = await expectSpeciesPages(page, raptor.species, 'Animal profile');
  const simulations = nav.getByRole('link', {name: 'Simulations'});
  const standing = page.getByRole('article', {name: 'Standing', exact: true});
  const badge = standing.locator('[data-status]');
  const record = standing.getByRole('link', {name: /Hugging Face record/});
  const summary = standing.locator('summary').filter({hasText: 'Published PPO'});

  // A playable recording can claim a successful group even when the Hub has no record.
  await simulations.press('Enter');
  await expect(summary).toBeVisible();
  await expect(badge).toHaveAttribute('data-status', 'missing');
  await expect(badge).toHaveText('Preview');
  await expect(record).toHaveCount(0);
  await expectClosedRecordings(standing);
  await summary.press('Enter');
  await expect(standing.locator('details[open] video')).toHaveAttribute('src', base + manifest.videos.clean);

  // A new visit must refresh the badge even if the recording has not changed.
  async function revisit(verdict, status, plant = raptorPlant) {
    await nav.getByRole('link', {name: 'Animal profile'}).press('Enter');
    await expectSpeciesPages(page, raptor.species, 'Animal profile');
    snapshot = await holdSnapshot(verdict, plant);
    await simulations.press('Enter');
    await expect(badge).toHaveAttribute('data-status', status);
    await expect(badge).toHaveText(status === 'replicated' ? 'Ready' : 'Preview');
    await expect(record).toHaveAttribute('href', hubTree + '/hold');
    if (status !== 'replicated') await expect(summary).toBeVisible();
  }
  await revisit({status: 'preview'}, 'preview');
  await revisit({status: 'certified', passingSeeds: 1}, 'provisional');
  const verified = {status: 'replicated', passingSeeds: 2};
  await revisit(verified, 'historical', {...raptorPlant, physics_revision: raptorPlant.physics_revision - 1});

  // Current Hub evidence can establish Ready even when no R2 video is available.
  await page.unroute(base + 'latest.json');
  await revisit(verified, 'replicated');
  await expect(summary).toHaveCount(0);
  expect(recordings).toBe(4);
  expect(lookups).toBe(5);
});

test('switching to the robot neither requests nor reuses anatomical releases', async ({page}) => {
  const species = 'compsognathus_longipes';
  const requests = [];
  await page.route(media + '**/latest.json', route => {
    requests.push(route.request().url());
    if (!route.request().url().endsWith('/hold/latest.json')) return route.fallback();
    return route.fulfill({headers: cors, json: replay(species, 'hold', 'c'.repeat(64))});
  });
  await visit(page, '/animals/' + species);
  const nav = await expectSpeciesPages(page, species, 'Animal profile');
  const behaviors = nav.getByRole('link', {name: 'Simulations'});
  const published = page.locator('summary').filter({hasText: 'Published PPO'});
  await behaviors.click();
  await expect(published).toBeVisible();
  await expect.poll(() => requests.length).toBe(4);
  const versions = page.getByRole('navigation', {name: 'Choose a model'});
  const robot = versions.getByRole('link', {name: 'Robot simulation', exact: true});
  const query = '?version=robot';
  await robot.press('Enter');
  await expect(robot).toHaveAttribute('aria-current', 'true');
  await expectSpeciesPages(page, species, 'Simulations', query);
  await expect(page.getByText('No replay yet', {exact: true}).first()).toBeVisible();
  await expect(published).toHaveCount(0);
  await expect(page.locator('main video')).toHaveCount(0);
  await nav.getByRole('link', {name: 'Animal profile'}).click();
  await expectSpeciesPages(page, species, 'Animal profile', query);
  await expect(robot).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('[data-simulation] video')).toHaveCount(0);
  await nav.getByRole('link', {name: 'Fossil record'}).click();
  await expectSpeciesPages(page, species, 'Fossil record', query);
  await behaviors.click();
  await expectSpeciesPages(page, species, 'Simulations', query);
  // A fresh entry must not request anatomical releases while the query hydrates.
  await page.reload();
  await expectSpeciesPages(page, species, 'Simulations', query);
  await expect(robot).toHaveAttribute('aria-current', 'true');
  await expect(page.getByText('No replay yet', {exact: true}).first()).toBeVisible();
  await expect(published).toHaveCount(0);
  expect(requests).toHaveLength(4);
});

test('Brachiosaurus shows current and recorded plant revisions before playback', async ({page}) => {
  await visit(page, '/animals/brachiosaurus_altithorax/simulations');
  const panel = page.getByRole('main');
  const {model} = models.find(
    entry => entry.species === 'brachiosaurus_altithorax' && entry.embodiment === 'anatomical',
  );
  const {physics, policy_interface, visual} = model.plant_contract;
  const current = panel.locator('p').filter({hasText: /Current plant/i});
  await expect(current).toBeVisible();
  await expect(current).toContainText(
    new RegExp(
      [
        'Current plant',
        'Physics r' + physics.revision,
        'Policy interface r' + policy_interface.revision,
        'Visual r' + visual.revision,
      ].join('\\b.*') + '\\b',
      'is',
    ),
    {useInnerText: true},
  );

  const summaries = name => panel.getByRole('article', {name, exact: true}).locator('details > summary');
  const scripted = panel.locator('[data-simulation="brachiosaurus_altithorax"]');
  await expect(scripted).toBeVisible();
  await expect(scripted).toContainText(/Physics r6\b/i, {useInnerText: true});
  await expect(scripted).toContainText(/Earlier model/i, {useInnerText: true});
  for (const name of ['Standing', 'Walking']) {
    const historical = summaries(name).filter({hasText: 'PPO simulation'});
    await expect(historical).toBeVisible();
    await expect(historical).toContainText(/unverified recording/i);
    await expect(historical).toContainText(/Older plant.*Recorded commit.*Physics r1\b/i, {useInnerText: true});
  }
  await expectClosedRecordings(panel);
  await expectNoOverflow(page);
  await audit(page);
});

test('profile links work by keyboard and keep behaviors without recordings available', async ({page}) => {
  const species = 'compsognathus_longipes';
  await visit(page, '/animals/' + species);
  const nav = await expectSpeciesPages(page, species, 'Animal profile');
  const profile = nav.getByRole('link', {name: 'Animal profile'});
  const record = nav.getByRole('link', {name: 'Fossil record'});
  const behaviors = nav.getByRole('link', {name: 'Simulations'});
  await profile.press('Tab');
  await expect(record).toBeFocused();
  await record.press('Enter');
  await expectSpeciesPages(page, species, 'Fossil record');
  await record.press('Tab');
  await expect(behaviors).toBeFocused();
  await behaviors.press('Enter');
  await expectSpeciesPages(page, species, 'Simulations');
  const panel = page.getByRole('main');
  const model = models.find(entry => entry.species === species && entry.embodiment === 'anatomical');
  const cards = panel.getByRole('article');
  await expect(cards).toHaveCount(model.stages.length);
  const empty = cards.filter({has: page.getByText('No replay yet', {exact: true})});
  await expect(empty.first()).toBeVisible();
  await expect(empty.locator('details, video')).toHaveCount(0);
  await expectClosedRecordings(panel);
  await behaviors.press('Shift+Tab');
  await expect(record).toBeFocused();
  await record.press('Shift+Tab');
  await expect(profile).toBeFocused();
});

const walkingSpecies = [
  'allosaurus_fragilis',
  'brachiosaurus_altithorax',
  'dibothrosuchus_elaphros',
  'tyrannosaurus_rex',
  'velociraptor_mongoliensis',
];

for (const slug of [...walkingSpecies, 'compsognathus_longipes']) {
  test(slug + ' plays one featured trial from either page', {tag: '@safari'}, async ({page}) => {
    const balance = slug === 'compsognathus_longipes';
    const clip = balance ? 'balance' : 'walk';
    const verb = balance ? 'balance trial' : 'walk';
    const label = animalName(slug) + (balance ? ' standing and balancing' : ' walking on level ground');
    const walk = '/videos/' + slug + '_anatomical_reference_walk.mp4';
    if (balance) {
      // Use a short local MP4 so the player test needs no external replay service.
      await page.route(media + slug + '/anatomical/ppo/hold/*/clean.mp4', route =>
        route.fulfill({headers: cors, path: 'static/videos/tyrannosaurus_rex_anatomical_ppo_stage1_best.mp4'}),
      );
    }
    const path = '/animals/' + slug;
    await visit(page, path);
    const nav = await expectSpeciesPages(page, slug, 'Animal profile');
    const preview = page.locator('[data-simulation="' + slug + '"]');
    const video = preview.locator('video[data-clip="' + clip + '"]');
    async function play(name) {
      const button = preview.getByRole('button', {name, exact: true});
      await expect(button).toBeVisible();
      await expect(video).toHaveAttribute('preload', 'none');
      await expect(video).not.toHaveAttribute('src');
      const supported = await video.evaluate(el => el.canPlayType('video/mp4; codecs="avc1.64001F"'));
      await button.click();
      await expect(video).toBeVisible();
      await expect(video).toHaveJSProperty('controls', true);
      await expect(video).toHaveAttribute(
        'src',
        balance ? /compsognathus_longipes\/anatomical\/ppo\/hold\/.+\/clean\.mp4$/ : walk,
      );
      if (supported) await expect.poll(() => video.evaluate(el => el.currentTime)).toBeGreaterThan(0);
      return button;
    }

    const button = await play('Play ' + verb + ' · ' + label);
    await preview.getByRole('button', {name: 'Back to model'}).click();
    await expect(video).toHaveJSProperty('paused', true);
    await expect(video).not.toHaveAttribute('src');
    await expect(button).toBeVisible();

    await nav.getByRole('link', {name: 'Simulations'}).click();
    await expectSpeciesPages(page, slug, 'Simulations');
    if (!balance) {
      const walking = page.getByRole('article', {name: 'Walking', exact: true});
      await expect(walking.getByRole('link', {name: 'See the scripted walk'})).toHaveAttribute('href', '#simulation');
      await expect(walking.locator('summary').filter({hasText: 'Scripted reference'})).toHaveCount(0);
    }
    await play('Play ' + label);
  });
}

for (const [animal, anchor, query = ''] of [
  ...walkingSpecies.map(slug => [slug, 'movements']),
  ['compsognathus_longipes', 'movements', '?version=robot'],
  ['tyrannosaurus_rex', 'anatomical-locomote-reference'],
  ['keuppia_levante', 'replay'],
  ['nanaimoteuthis_haggarti', 'replay'],
  ['triceratops', 'movements'],
  ['triceratops', 'robot-movements'],
  ['triceratops', 'standing-trial'],
  ['triceratops', 'robot-heading', '?version=75-cm'],
  ['stegosaurus', 'walk'],
]) {
  test(`the old ${animal} #${anchor} bookmark reaches the simulation without an extra Back step`, async ({page}) => {
    const profile = '/animals/' + animal;
    await visit(page, '/animals');
    await visit(page, profile + query + '#' + anchor);
    await expect(page).toHaveURL(profile + '/simulations' + query + '#' + anchor);
    await expect(page.locator('#' + anchor)).toBeInViewport();
    await expectClosedRecordings(page.getByRole('main'));
    await page.goBack();
    await expect(page).toHaveURL('/animals');
  });
}

for (const [slug, label] of [
  ['keuppia_levante', 'Play arm curl'],
  ['nanaimoteuthis_haggarti', 'Play swim'],
]) {
  test(slug + ' loads its scripted replay on demand on both pages', {tag: '@safari'}, async ({page}) => {
    const path = '/animals/' + slug;
    await visit(page, path);
    await expectSpeciesPages(page, slug, 'Animal profile');
    const panel = page.getByRole('main');
    const player = panel.locator('[data-simulation="' + slug + '"]');
    const replay = player.locator('img[src$=".gif"]');
    async function playAndStop() {
      await expectClosedRecordings(panel);
      await expect(replay).toHaveCount(0);
      const play = player.getByRole('button', {name: label, exact: true});
      await play.press('Enter');
      await expect(replay).toBeVisible();
      await expect.poll(() => replay.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
      expect(
        await replay.evaluate(
          img =>
            img.naturalWidth === Number(img.getAttribute('width')) &&
            img.naturalHeight === Number(img.getAttribute('height')),
        ),
      ).toBe(true);
      await expectNoOverflow(page);
      await player.getByRole('button', {name: 'Stop replay'}).click();
      await expect(replay).toHaveCount(0);
      await expect(play).toHaveAttribute('aria-expanded', 'false');
    }

    await playAndStop();
    await player.getByRole('link', {name: /Explore results/}).click();
    await expect(page).toHaveURL(path + '/simulations#measurements');
    await expectSpeciesPages(page, slug, 'Simulations');
    await expect(panel.locator('#measurements')).toBeInViewport();
    await expect(panel.getByRole('heading', {name: 'Open-water training'})).toBeVisible();
    const stages = panel.locator('article[aria-labelledby^="movements-"]');
    await expect(stages).toHaveCount(4);
    await expect(stages.locator('[data-status="missing"]')).toHaveCount(4);
    await expect(panel.getByRole('link', {name: /Hugging Face record/})).toHaveCount(0);
    await expect(panel.locator('[data-status="scripted"]')).toHaveCount(0);
    await playAndStop();
  });
}

test('a failed marine replay links to the original recording', async ({page}) => {
  await page.route('**/*.gif', route => route.abort());
  await visit(page, '/animals/keuppia_levante/simulations');
  const player = page.locator('[data-simulation="keuppia_levante"]');
  await player.getByRole('button', {name: 'Play arm curl'}).click();
  await expect(player.getByRole('status')).toContainText('Playback failed');
  await expect(player.getByRole('link', {name: 'Open original recording'})).toHaveAttribute(
    'href',
    /github\.com\/mesozoic-labs\/mesozoic-labs\/blob\/[a-f0-9]+\/environments\/keuppia_levante\/anatomical\/arm\.gif$/,
  );
});

test('Triceratops simulations distinguish the two training models', async ({page}) => {
  const path = '/animals/triceratops/simulations';
  let lookups = 0;
  await page.route(statusFile, route => {
    lookups++;
    return route.fallback();
  });
  await visit(page, path);
  const hub = page.getByRole('link', {name: /Hugging Face repository for Triceratops horridus/});
  const repository = 'https://huggingface.co/mesozoic-labs/triceratops-horridus-anatomical-ppo';
  await expect(hub).toBeVisible();
  await expect(hub).toHaveAttribute('href', repository);
  const main = page.getByRole('main');
  const studies = main.locator('section[aria-labelledby="movements"], section[aria-labelledby="robot-movements"]');
  const variants = models.filter(model => model.species === 'triceratops_horridus');
  const stages = variants.flatMap(model => model.stages);
  await expect(studies.getByRole('article')).toHaveCount(stages.length);
  await expect(studies.locator('[data-status="missing"]')).toHaveCount(stages.length);
  expect(lookups).toBe(1);
  await expectClosedRecordings(studies);
  await expectNoOverflow(page);
  for (const model of ['anatomical', 'robot']) {
    const adult = model === 'anatomical';
    const guide = studies.getByRole('link', {name: adult ? 'Train the adult model' : 'Train the robot model'});
    const anchor = adult ? '#training-the-adult' : '#training';
    const url = '/docs/models/triceratops_horridus/' + model + anchor;
    await expect(guide).toHaveAttribute('href', url);
    await guide.click();
    await expect(page).toHaveURL(url);
    await expect(page.locator(anchor)).toBeInViewport();
    await expect(page.locator('main a[href$="/configs/triceratops_horridus/' + model + '"]')).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(path);
  }
  for (const [label, model] of [
    ['Adult', 'Anatomical'],
    ['Robot', 'Robot'],
  ]) {
    await main.getByRole('link', {name: label + ' model details'}).click();
    const versions = page.getByRole('navigation', {name: 'Choose a model'});
    await expect(
      versions.getByRole('link', {name: model === 'Robot' ? 'Robot simulation' : 'Anatomical model'}),
    ).toHaveAttribute('aria-current', 'true');
    await expect(hub).toHaveAttribute('href', repository);
    const panel = page.getByRole('tabpanel', {name: /^Movement tests/});
    await expect(panel.locator('#movements')).toBeInViewport();
    await expectClosedRecordings(panel);
    await expect(page).toHaveURL('/animals/triceratops_horridus?version=' + model.toLowerCase() + '#movements');
    await main.getByRole('link', {name: /Back to Triceratops simulations/}).click();
    const target = model === 'Robot' ? '#robot-movements' : '#movements';
    await expect(page).toHaveURL(path + target);
    await expect(main.locator(target)).toBeInViewport();
    await expect(studies).toHaveCount(2);
  }
});

test('movement studies link back to the single walk without loading the standing video', async ({page}) => {
  const standingAssets = [];
  page.on('request', request => {
    const url = request.url();
    // Opening Movement tests may check latest.json. The video waits for a deliberate play.
    if (url.startsWith(media + 'triceratops_horridus/anatomical/ppo/hold/') && url.endsWith('.mp4')) {
      standingAssets.push(url);
    }
  });
  for (const [path, animal] of [
    ['/animals/stegosaurus/simulations', 'Stegosaurus'],
    ['/animals/triceratops/simulations', 'Triceratops'],
    ['/animals/triceratops_horridus?version=anatomical', 'Triceratops'],
  ]) {
    await visit(page, path);
    const alias = path.endsWith('=anatomical');
    if (alias) await expectProfileOverview(page);
    const simulation = page.locator('main [data-simulation]');
    const play = simulation.getByRole('button', {name: 'Play ' + animal + ' walking on level ground', exact: true});
    await expect(play).toBeVisible();
    if (alias) await page.getByRole('tab', {name: /^Movement tests/}).click();
    const panel = alias ? page.getByRole('tabpanel', {name: /^Movement tests/}) : page.getByRole('main');
    if (alias) await expectClosedRecordings(panel);
    await expect(page.locator('main video[aria-label*="walking on level ground"]')).toHaveCount(1);
    await expect(play).toBeVisible();
    if (animal === 'Stegosaurus') {
      await expect(panel.getByText('Preview', {exact: true})).toBeVisible();
      await expect(panel.getByText('Scripted study', {exact: true})).toBeVisible();
      await expect(panel.locator('#walk')).toBeVisible();
    }
    const study = panel.locator(
      animal === 'Stegosaurus' ? 'section[aria-labelledby="walk"]' : 'article[aria-labelledby="movements-locomote"]',
    );
    await expect(study.locator('video[src$="_reference_walk.mp4"]')).toHaveCount(0);
    await study.locator('a[href$="#simulation"]').press('Enter');
    await expect(page).toHaveURL(path + '#simulation');
    await expect(simulation.locator('#simulation')).toBeInViewport();
    await expectNoOverflow(page);
  }
  expect(standingAssets).toEqual([]);
});

test('the Triceratops robot has no adult walk or standing trial', async ({page}) => {
  await visit(page, '/animals/triceratops_horridus?version=robot');
  await expectProfileOverview(page);
  await expect(page.locator('main [data-simulation]')).toHaveCount(0);
  await page.getByRole('tab', {name: /^Movement tests/}).click();
  const panel = page.getByRole('tabpanel', {name: /^Movement tests/});
  await expectClosedRecordings(panel);
  await expect(panel.locator('a[href$="#simulation"]')).toHaveCount(0);
  await expect(page.locator('main video[controls]')).toHaveCount(0);
});

test('Back and reload restore Simulations and leave recordings closed', async ({page}) => {
  const slug = 'tyrannosaurus_rex';
  const path = '/animals/' + slug;
  await visit(page, path);
  const nav = await expectSpeciesPages(page, slug, 'Animal profile');
  await nav.getByRole('link', {name: 'Simulations'}).press('Enter');
  const panel = page.locator('main section[aria-labelledby="movements"]');
  await expect(panel).toBeVisible();
  await expect(page).toHaveURL(path + '/simulations');
  await panel.locator('details > summary').first().press('Enter');
  await expect(panel.locator('details[open]').first()).toBeVisible();
  await panel.getByRole('link', {name: 'Open model notes'}).press('Enter');
  await expect(page).toHaveURL('/docs/models/tyrannosaurus_rex/anatomical');
  await expect(panel).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(path + '/simulations');
  await expect(panel).toBeVisible();
  await expectClosedRecordings(panel);
  await page.reload();
  await expectSpeciesPages(page, slug, 'Simulations');
  await expect(panel).toBeVisible();
  await expectClosedRecordings(panel);
  await page.goBack();
  await expect(page).toHaveURL(path);
  await expectSpeciesPages(page, slug, 'Animal profile');
});

test('switching away from a study anchor preserves the model and keyboard shortcuts', async ({page}) => {
  const path = '/animals/triceratops_horridus?version=anatomical';
  await visit(page, path + '#movements');
  const model = page.getByRole('navigation', {name: 'Choose a model'}).getByRole('link', {name: 'Anatomical model'});
  await expect(model).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('#movements')).toBeFocused();
  await page.getByRole('tab', {name: /^Movement tests/}).press('Home');
  const overview = page.getByRole('tab', {name: /^Overview/});
  await expect(overview).toBeFocused();
  await expect(page).toHaveURL(path);
  await page.reload();
  await expect(model).toHaveAttribute('aria-current', 'true');
  await expectProfileOverview(page);
  await overview.press('Control+End');
  await expect(overview).toBeFocused();
  // Check that Alt+Left is handed back to the browser without actually going Back.
  const allowed = await overview.evaluate(tab =>
    tab.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowLeft',
        altKey: true,
        bubbles: true,
        cancelable: true,
      }),
    ),
  );
  expect(allowed).toBe(true);
  await expectProfileOverview(page);
  await overview.press('ArrowRight');
  await expect(page.getByRole('tab', {name: /^Movement tests/})).toBeFocused();
  await expect(page).toHaveURL(path);
});

test('the scene filter survives sorting, a profile visit and Back', async ({page}) => {
  await visit(page, '/animals');
  const filter = page.getByRole('checkbox', {name: /3D scenes/});
  await filter.check();
  const cards = page.getByRole('article');
  await expect(cards).toHaveCount(7);
  await expect(cards.getByRole('link', {name: /^View in 3D/})).toHaveCount(7);
  await page.getByRole('link', {name: 'Marine', exact: true}).click();
  await page.getByRole('combobox').selectOption('za');
  await expect(cards).toHaveCount(2);
  await cards.getByRole('link', {name: /^Keuppia/}).click();
  await expect(page).toHaveURL('/animals/keuppia_levante');
  await page.goBack();
  await expect(filter).toBeChecked();
  await expect(page.getByRole('combobox')).toHaveValue('za');
  await expect(cards).toHaveCount(2);
});

test('the timeline connects the project menu, recent releases and hardware plans', async ({page}) => {
  await visit(page, '/');
  await (await menuLink(page, 'Timeline')).click();
  await expect(page).toHaveURL('/timeline');
  await page.getByRole('link', {name: 'Six animals in the Playground'}).click();
  await expect(page.locator('#playground-stegosaurus')).toBeInViewport();
  await page.getByRole('link', {name: 'Hardware plans'}).click();
  await expect(page.locator('#planned')).toBeInViewport();
});

test('the Triceratops simulations page links to robot tests and design', async ({page}) => {
  await visit(page, '/animals/triceratops/simulations');
  const shortcuts = page.getByRole('navigation', {name: 'Training models'});
  await expect(
    page.locator('[data-simulation]').first().getByRole('navigation', {name: 'Training models'}),
  ).toBeVisible();
  await shortcuts.getByRole('link', {name: 'Robot tests', exact: true}).click();
  await expect(page.locator('#robot-movements')).toBeInViewport();
  await page.getByRole('link', {name: 'Robot design', exact: true}).click();
  await expect(page.locator('#robot-heading')).toBeInViewport();
  await expect(page).toHaveURL('/animals/triceratops/simulations#robot-heading');
});

test('scene actions stay clear of the animal artwork', async ({page}) => {
  await visit(page, '/animals?scenes=1');
  await page.evaluate(() => document.fonts.ready);
  const cards = page.getByRole('article');
  await expect(cards).toHaveCount(7);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({width, height: 844});
    const covered = await cards.evaluateAll(items =>
      items
        .filter(card => {
          const image = card.querySelector('img, video').getBoundingClientRect();
          const scene = card.querySelector('a[href*="/play/"]').getBoundingClientRect();
          return scene.top < image.bottom || scene.right > card.getBoundingClientRect().right + 1;
        })
        .map(card => card.querySelector('h2').textContent),
    );
    expect(covered, width + 'px').toEqual([]);
    await expectNoOverflow(page);
  }
});

test('the docs introduction leads to setup and a first simulation', async ({page}) => {
  await visit(page, '/docs');
  await page.getByRole('link', {name: 'Install the tools'}).click();
  await expect(page).toHaveURL('/docs/getting-started/installation');
  await page.goBack();
  await page.getByRole('link', {name: 'Run your first simulation'}).click();
  await expect(page).toHaveURL('/docs/getting-started/quick-start');
});

test('fossil readers can follow the same animal into the lab and back', {tag: '@safari'}, async ({page}) => {
  const models = [];
  page.on('request', request => {
    if (/\.(glb|wasm)$/.test(request.url())) models.push(request.url());
  });
  await visit(page, '/animals');
  await page.getByRole('navigation', {name: 'Browse animals'}).getByText('Fossil record').click();
  await expect(page).toHaveURL('/animals/fossil-record');
  for (const name of ['Triceratops', 'Stegosaurus']) {
    const species = name.toLowerCase();
    const profile = '/animals/' + species;
    await page.locator('main a[href="' + profile + '/fossils"]').click();
    await expect(page).toHaveURL(profile + '/fossils');
    const nav = await expectSpeciesPages(page, species, 'Fossil record');
    await expect(page.getByRole('button', {name: 'Inspect in 3D'})).toBeVisible();
    await nav.getByRole('link', {name: 'Animal profile'}).click();
    await expect(page).toHaveURL(profile);
    await expectSpeciesPages(page, species, 'Animal profile');
    await expect(page.getByRole('button', {name: 'Inspect in 3D'})).toBeVisible();
    await expect(page.getByRole('link', {name: /Open Playground/})).toHaveAttribute(
      'href',
      'https://mesozoiclabs.com/play/' + species + '/',
    );
    await nav.getByRole('link', {name: 'Simulations'}).press('Enter');
    await expect(page).toHaveURL(profile + '/simulations');
    await expectSpeciesPages(page, species, 'Simulations');
    await nav.getByRole('link', {name: 'Fossil record'}).click();
    await expect(page).toHaveURL(profile + '/fossils');
    await page.getByRole('link', {name: 'All fossil records'}).first().click();
    await expect(page).toHaveURL('/animals/fossil-record');
  }
  expect(models).toEqual([]);
});

test('skin evidence enlarges with credit and returns focus to the article', {tag: '@safari'}, async ({page}) => {
  await visit(page, '/animals/triceratops');
  await page.getByText('Examine the fossil skin').click();
  await expect(page.locator('#scales')).toBeInViewport();
  const open = page.getByRole('button', {name: /Enlarge photo/});
  await expect(open).toBeVisible();
  await open.press('Enter');
  const photo = page.getByRole('dialog', {name: 'Triceratops skin photograph'});
  await expect(photo.getByText(/TheUltimateGrass/)).toBeVisible();
  await photo.getByRole('button', {name: 'Zoom in'}).click();
  await expect(photo.locator('img')).toHaveCSS('width', '1920px');
  await expect.poll(() => photo.getByRole('region').evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await expectNoOverflow(page);
  await page.keyboard.press('Escape');
  await expect(photo).not.toBeVisible();
  await expect(open).toBeFocused();
});

test('readers can still see the specimen when 3D is unavailable', async ({page}) => {
  await page.route('**/models/fossils/*.glb', route => route.abort());
  await visit(page, '/animals/stegosaurus/fossils');
  await page.getByRole('button', {name: 'Inspect in 3D'}).click();
  await expect(page.getByText(/3D model couldn’t load/)).toBeVisible();
  await expect(page.getByRole('img', {name: /Stegosaurus tail spike/})).toBeVisible();
  await expect(page.getByRole('link', {name: /USNM V6531/})).toBeVisible();
});

test(
  'following species tabs replaces the title, canonical URL and breadcrumb trail',
  {tag: '@safari'},
  async ({page}) => {
    const path = '/animals/tyrannosaurus_rex';
    await visit(page, path + '/fossils?utm_source=research');
    const site = 'https://mesozoiclabs.com';
    const nav = page.getByRole('navigation', {name: 'Tyrannosaurus pages'});
    for (const [tab, suffix, title] of [
      ['Fossil record', '/fossils', 'Tyrannosaurus rex fossils'],
      ['Animal profile', '', 'Tyrannosaurus rex 3D reconstruction'],
      ['Simulations', '/simulations', 'Tyrannosaurus simulations'],
    ]) {
      const link = nav.getByRole('link', {name: tab});
      if (suffix !== '/fossils') await link.click();
      await expect(link).toHaveAttribute('aria-current', 'page');
      await expect(page).toHaveTitle(title + ' | Mesozoic Labs');
      const url = site + path + suffix;
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
      const trail = page.locator('head script[type="application/ld+json"]');
      await expect(trail).toHaveCount(1);
      await expect.poll(async () => JSON.parse(await trail.textContent()).itemListElement.at(-1).item).toBe(url);
    }
  },
);
