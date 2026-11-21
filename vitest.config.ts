import { defineConfig } from 'vitest/config';
import EvidenceReporter from './scripts/vitest-evidence-reporter.ts';

export default defineConfig({
  test: {
    include: [
      'scripts/**/*.test.ts',
      'tests/**/*.test.ts',
      'packages/*/src/**/*.test.ts',
      'packages/*/test/**/*.test.ts',
    ],
    setupFiles: ['tests/setup/no-network.ts'],
    // The 5 s default fails correct property tests when the machine is under load.
    testTimeout: 20_000,
    // Free memory is low on the build machine, so cap the number of test workers.
    maxWorkers: 4,
    reporters: ['default', new EvidenceReporter()],
  },
});
