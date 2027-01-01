import js from '@eslint/js';
import sonarjs from 'eslint-plugin-sonarjs';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

/** Domain and configuration know nothing about graphics, interface, audio or saves. */
const OUTER_LAYERS = ['**/view/**', '**/ui/**', '**/app/**', '**/infra/**', '**/audio/**', '**/i18n/**', 'three', 'three/*'];

export default defineConfig(
  { ignores: ['dist', 'dist-crazygames', 'dist-diagnosis', 'node_modules', 'tools', '.github'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  sonarjs.configs.recommended,
  {
    rules: {
      'sonarjs/cognitive-complexity': ['error', 15],
      // A leading underscore marks a parameter the contract requires but the code does not use.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/domain/**/*.ts', 'src/config/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: OUTER_LAYERS }] },
  },
);
