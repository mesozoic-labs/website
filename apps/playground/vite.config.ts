import {defineConfig} from 'vite';
import {pages} from './tools/pages.ts';

export default defineConfig({
  base: './', // The built page works in any folder of any address.
  assetsInclude: ['**/*.glb'],
  build: {target: ['es2022', 'safari16'], assetsInlineLimit: 0, chunkSizeWarningLimit: 1200},
  plugins: [pages()],
});
