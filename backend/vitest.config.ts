import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      include: ['src/**'],
      // The tests themselves and the entry point, which only wires together modules tested apart.
      exclude: ['src/**/*.test.ts', 'src/server.ts'],
    },
  },
});
