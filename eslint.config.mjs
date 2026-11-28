import coreWebVitals from 'eslint-config-next/core-web-vitals';
import typescript from 'eslint-config-next/typescript';

/**
 * ESLint flat config.
 *
 * `eslint-config-next@16` ships flat configs directly, so we import them
 * rather than loading them through `@eslint/eslintrc` FlatCompat (which fails
 * on the flat config's plugin structure).
 */
/** @type {import('eslint').Linter.Config[]} */
const eslintConfig = [
  ...coreWebVitals,
  ...typescript,
  {
    ignores: ['.next/**', 'node_modules/**', 'drizzle/**', 'coverage/**'],
  },
];

export default eslintConfig;
