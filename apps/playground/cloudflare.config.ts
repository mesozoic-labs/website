import {defineConfig, triggers} from 'cf/config';

// Keep both custom domains in the dashboard. Only the /play/ route belongs to this app.
export default defineConfig({
  worker: {
    name: 'playground',
    compatibilityDate: '2026-12-17',
    triggers: [triggers.fetch({pattern: 'mesozoiclabs.com/play/*', zone: 'mesozoiclabs.com'})],
    assets: {notFoundHandling: '404-page'},
    workersDev: true,
    previewUrls: true,
  },
});
