import { defineConfig } from 'vitest/config';

// Kept apart from vite.config.ts so a production install without dev tools can still build.
export default defineConfig({
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'node',
  },
});
