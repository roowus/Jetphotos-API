import { defineConfig } from 'vitest/config';
import { cloudflareTest } from '@cloudflare/vitest-plugin';

/**
 * Tests run inside workerd rather than Node, because the parser uses
 * HTMLRewriter and the search endpoint uses the Cache API. Both only exist in
 * the Workers runtime, so running the tests anywhere else would mean testing a
 * different implementation than the one that ships.
 */
export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.toml' },
    }),
  ],
  test: {
    include: ['test/**/*.test.js'],
  },
});
