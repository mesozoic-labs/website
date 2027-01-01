import js from '@eslint/js';
import {defineConfig, globalIgnores} from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    'apps/playground/',
    '.cache-loader/',
    '.cloudflare/',
    '.docusaurus/',
    '.wrangler/',
    'build/',
    'coverage/',
    'playwright-report/',
    'static/',
    'test-results/',
    '**/*.generated.*',
  ]),
  js.configs.recommended,
  {
    files: ['**/*.{ts,tsx,cts,mts}'],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ['**/*.{jsx,tsx}'],
    plugins: {'react-hooks': reactHooks},
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },
  {
    files: ['**/*.{js,cjs,mjs}'],
    ignores: ['src/**'],
    languageOptions: {globals: globals.node},
  },
  {
    files: ['src/**/*.{js,jsx,mjs}', 'tests/a11y/**/*.mjs', 'scripts/front-pictures.mjs'],
    languageOptions: {globals: globals.browser, parserOptions: {ecmaFeatures: {jsx: true}}},
  },
);
