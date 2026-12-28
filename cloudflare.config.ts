import {bindings, defineConfig} from 'cf/config';

// How Cloudflare publishes this site: as the files of build/ (set in wrangler.config.ts).
export default defineConfig({
  worker: {
    // The Worker in the Cloudflare dashboard must have the same name.
    name: 'mesozoic-labs',
    compatibilityDate: '2026-12-17',
    entrypoint: './worker/videos.ts',
    assets: {
      // Pages have addresses without a slash at the end, as in docusaurus.config.ts. With a slash, visitors are sent on.
      htmlHandling: 'drop-trailing-slash',
      notFoundHandling: '404-page',
      // Browsers ask each time whether a file has changed. A static/_headers file that lets them keep scripts for a year
      // would also apply to missing ones. A new version takes seconds to reach all servers, and a visitor who asks for a
      // script too early would be left with a broken page.
      // Only the videos go through the program above.
      runWorkerFirst: ['/videos/*.mp4', '/img/front/*.mp4'],
    },
    env: {ASSETS: bindings.assets()},
    // The test address, and one for each branch.
    workersDev: true,
    previewUrls: true,
    // Don't add "domains" for mesozoiclabs.com here. The domain is set in the dashboard, where a build can't change it.
    // With a domain in this file, every build replaces its DNS records without asking.
  },
});
