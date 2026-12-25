import js from '@eslint/js';
import sonarjs from 'eslint-plugin-sonarjs';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

/** Dominio e configurazione non conoscono grafica, interfaccia, audio o salvataggi. */
const OUTER_LAYERS = ['**/view/**', '**/ui/**', '**/app/**', '**/infra/**', '**/audio/**', '**/i18n/**', 'three', 'three/*'];

export default defineConfig(
  { ignores: ['dist', 'node_modules', 'tools', '.github'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  sonarjs.configs.recommended,
  {
    rules: {
      'sonarjs/cognitive-complexity': ['error', 15],
      // Il trattino basso dichiara un parametro previsto dal contratto ma non usato.
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/domain/**/*.ts', 'src/config/**/*.ts'],
    rules: { 'no-restricted-imports': ['error', { patterns: OUTER_LAYERS }] },
  },
);
