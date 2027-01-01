import {defineConfig} from 'vite';
import {pages} from './tools/pages.ts';

export default defineConfig({
  base: '/play/',
  // The Worker receives the original path. Keep its redirect file above the app.
  publicDir: false,
  assetsInclude: ['**/*.glb'],
  build: {outDir: 'dist/play', target: ['es2022', 'safari16'], assetsInlineLimit: 0, chunkSizeWarningLimit: 1200},
  plugins: [pages()],
});
