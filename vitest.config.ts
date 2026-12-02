import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    pool: 'vmThreads',
    projects: [
      {
        test: {
          name: 'server',
          environment: 'node',
          pool: 'vmThreads',
          fileParallelism: false,
          sequence: { groupOrder: 0 },
          globalSetup: ['tests/server/globalSetup.ts'],
          include: ['tests/server/**/*.test.{ts,js}'],
          testTimeout: 45000,
          hookTimeout: 45000,
        },
      },
      {
        extends: true,
        test: {
          name: 'client',
          environment: 'jsdom',
          pool: 'vmThreads',
          sequence: { groupOrder: 1 },
          include: ['tests/client/**/*.test.{ts,tsx}'],
          setupFiles: ['tests/client/setup.ts'],
        },
      },
    ],
  },
});
