import { defineConfig } from 'vitest/config';
import { testEnv } from './vitest.env.js';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    env: testEnv,
    include: ['**/*.spec.ts'],
  },
});
