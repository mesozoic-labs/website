import {defineConfig} from 'cf/config';

// The public domain stays in the Workers dashboard. Both cf commands serve Vite's dist/ directly.
export default defineConfig({
  worker: {
    name: 'playground',
    compatibilityDate: '2026-12-17',
    assets: {notFoundHandling: '404-page'},
    workersDev: true,
    previewUrls: true,
  },
});
