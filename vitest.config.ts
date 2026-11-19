import { defineConfig } from 'vitest/config';
import EvidenceReporter from './scripts/vitest-evidence-reporter.ts';

export default defineConfig({
  test: {
    include: ['scripts/**/*.test.ts', 'tests/**/*.test.ts', 'packages/*/src/**/*.test.ts'],
    setupFiles: ['tests/setup/no-network.ts'],
    reporters: ['default', new EvidenceReporter()],
  },
});
