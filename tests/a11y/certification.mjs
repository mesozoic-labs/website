import {generateStatus} from '../../worker/certification.ts';

export const statusFile = '**/certification-status.json';

// The production build may already contain a real snapshot. Use a consistent
// empty Hub inventory by default. Page routes can supply specific records.
export function mockCertification(context) {
  return context.route(statusFile, async route => route.fulfill({json: await generateStatus(async () => null)}));
}
