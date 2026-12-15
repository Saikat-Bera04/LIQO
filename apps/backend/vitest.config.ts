import { defineConfig } from 'vitest/config';

const live = process.env.LIVE_TESTS === '1';

export default defineConfig({
  test: {
    include: live ? ['tests/live/**/*.test.ts'] : ['tests/**/*.test.ts'],
    exclude: live ? [] : ['tests/live/**'],
    testTimeout: live ? 30_000 : 5_000,
    // Fixture tests run with fake credentials and no real network; live tests use your .env.
    env: live
      ? { NODE_ENV: 'test' }
      : {
          NODE_ENV: 'test',
          COINGECKO_API_KEY: 'test-key',
          COINGECKO_PLAN: 'demo',
          JUPITER_API_KEY: '',
          HELIUS_RPC_URL: '',
          UPSTREAM_MAX_RETRIES: '2',
        },
  },
});
