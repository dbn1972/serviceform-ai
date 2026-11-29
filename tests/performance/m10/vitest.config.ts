import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const root = join(dirname(fileURLToPath(import.meta.url)), '../../..');

export default defineConfig({
  resolve: {
    alias: {
      '@serviceform/m10-sample-lab': join(root, 'packages/m10-sample-lab/src/index.ts'),
    },
  },
  test: {
    include: ['tests/performance/m10/**/*.test.ts'],
    reporters: ['default', 'junit'],
    outputFile: {
      junit: 'evidence/SF-M10-G6-PREREQ/junit/g5-hold.xml',
    },
    testTimeout: 60_000,
  },
});
