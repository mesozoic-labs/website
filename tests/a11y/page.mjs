// What the browser tests do with each page.
import {createRequire} from 'node:module';
import {expect} from '@playwright/test';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');

export async function visit(page, path) {
  const response = await page.goto(path);
  expect(response.ok()).toBe(true);
  await expect(page.locator('html')).toHaveAttribute('data-has-hydrated', 'true', {timeout: 15_000});
}

export async function audit(page) {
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
