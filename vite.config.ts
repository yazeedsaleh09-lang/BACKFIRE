import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'json'],
      thresholds: { lines: 95, functions: 95, branches: 90, statements: 95 },
      include: ['src/game/**/*.ts', 'src/content/index.ts'],
    },
  },
});
