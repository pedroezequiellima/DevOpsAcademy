import { defineConfig } from 'vitest/config';
import { testEnv } from './vitest.env.js';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    env: testEnv,
    include: ['**/*.e2e-spec.ts'],
  },
});
