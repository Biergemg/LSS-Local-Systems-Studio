import astro from 'eslint-plugin-astro';
import tseslint from 'typescript-eslint';

export default [
  { ignores: ['out/**', '.astro/**', 'node_modules/**', 'v10/**'] },
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
];
