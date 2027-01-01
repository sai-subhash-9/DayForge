import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/integration/**/*.test.js'],
    hookTimeout: 120000,
    testTimeout: 30000,
  },
});
