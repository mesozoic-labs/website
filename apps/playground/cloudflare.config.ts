import {defineConfig, triggers} from 'cf/config';

// Branch previews have their own hostnames. Only production can claim the /play/ route.
export default defineConfig(({isPreview}) => ({
  worker: {
    name: 'playground',
    compatibilityDate: '2026-12-17',
    ...(!isPreview && {triggers: [triggers.fetch({pattern: 'mesozoiclabs.com/play/*', zone: 'mesozoiclabs.com'})]}),
    assets: {notFoundHandling: '404-page'},
    workersDev: true,
    previewUrls: true,
  },
}));
