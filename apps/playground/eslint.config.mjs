import babelParser from '@babel/eslint-parser';
import js from '@eslint/js';
import {defineConfig, globalIgnores} from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  globalIgnores([
    'dist/',
    'coverage/',
    'playwright-report/',
    'test-results/',
    '.venv/',
    '.wrangler/',
    '.cloudflare/',
    'places/',
    'walkers/',
    // Synced from the website by tools/design.mjs.
    'src/colorMode.js',
    'src/headScript.ts',
    'src/consent.ts',
  ]),
  js.configs.recommended,
  {
    files: ['*.{js,cjs,mjs,ts}', 'tools/**', 'tests/**'],
    languageOptions: {globals: globals.node},
  },
  {
    // These Node scripts also run callbacks in Playwright.
    files: ['src/**', 'tests/browser/**', 'tools/pictures.mjs', 'tools/shot.cjs'],
    languageOptions: {globals: globals.browser},
  },
  {
    files: ['**/*.{ts,cts,mts}'],
    // typescript-eslint requires TypeScript 6 or earlier. Parse syntax here and
    // leave type and declaration checks to the project's strict TypeScript 7 build.
    languageOptions: {
      parser: babelParser,
      parserOptions: {
        requireConfigFile: false,
        babelOptions: {babelrc: false, configFile: false, parserOpts: {plugins: ['typescript']}},
      },
    },
    rules: {'no-undef': 'off', 'no-unused-vars': 'off'},
  },
]);
