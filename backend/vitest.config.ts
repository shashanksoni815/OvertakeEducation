import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // All suites share one MongoDB database (and some mutate shared collections),
    // so run files one at a time to avoid cross-file races and lock-contention timeouts.
    fileParallelism: false,
    testTimeout: 15_000,
    hookTimeout: 20_000,
  },
});
