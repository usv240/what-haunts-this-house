// Vitest reporter: logs every failed property test to .kiro/EVIDENCE.md, marked via: reporter.
// A property test is one whose name carries an id P<spec>.<n>, for example "P01.3: normalizer is idempotent".
import type { Reporter, TestCase } from 'vitest/node';
import { DEFAULT_LOG } from './evidence.ts';
import { appendEntry } from './lib/evidence-log.ts';

const PROPERTY_ID = /\bP\d{2}\.\d+\b/;

/** "P01.3: name" for a property test, undefined for any other test. */
export function propertyLabel(name: string): string | undefined {
  const id = PROPERTY_ID.exec(name)?.[0];
  if (!id) return undefined;
  const rest = name.slice(name.indexOf(id) + id.length).replace(/^[\s:.-]+/, '');
  return `${id}: ${rest || name}`;
}

export interface CaseLike {
  fullName: string;
  module: { relativeModuleId: string };
  result(): { state: string };
}

export class EvidenceReporter implements Reporter {
  logPath: string;

  constructor(logPath: string = DEFAULT_LOG) {
    this.logPath = logPath;
  }

  onTestCaseResult(testCase: TestCase | CaseLike): void {
    if (testCase.result().state !== 'failed') return;
    const label = propertyLabel(testCase.fullName);
    if (!label) return;
    try {
      appendEntry(this.logPath, {
        via: 'reporter',
        event: 'property test failed',
        detail: `${label} (${testCase.module.relativeModuleId})`,
      });
    } catch (err) {
      process.stderr.write(`evidence reporter could not log ${label}: ${(err as Error).message}\n`);
    }
  }
}

export default EvidenceReporter;
