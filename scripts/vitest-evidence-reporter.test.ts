import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { verifyFile } from './lib/evidence-log.ts';
import { type CaseLike, EvidenceReporter, propertyLabel } from './vitest-evidence-reporter.ts';

let dir: string;
let log: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'reporter-'));
  log = join(dir, 'EVIDENCE.md');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const testCase = (fullName: string, state: string): CaseLike => ({
  fullName,
  module: { relativeModuleId: 'packages/records/src/normalize.test.ts' },
  result: () => ({ state }),
});

describe('propertyLabel', () => {
  it('formats property test names as "P<spec>.<n>: name"', () => {
    expect(propertyLabel('normalizer > P01.3: is idempotent')).toBe('P01.3: is idempotent');
    expect(propertyLabel('P02.10 ghost per high rating')).toBe('P02.10: ghost per high rating');
  });

  it('returns undefined for tests without a property id', () => {
    expect(propertyLabel('01:2.1 shows a message on timeout')).toBeUndefined();
    expect(propertyLabel('P1: too short an id')).toBeUndefined();
  });
});

describe('EvidenceReporter', () => {
  it('logs a failed property test marked via: reporter', () => {
    new EvidenceReporter(log).onTestCaseResult(testCase('normalizer > P01.3: is idempotent', 'failed'));
    const text = readFileSync(log, 'utf8');
    expect(text).toContain('- via: reporter\n- event: property test failed\n');
    expect(text).toContain('- detail: P01.3: is idempotent (packages/records/src/normalize.test.ts)\n');
    expect(verifyFile(log).ok).toBe(true);
  });

  it('ignores passed property tests and failed tests without a property id', () => {
    const reporter = new EvidenceReporter(log);
    reporter.onTestCaseResult(testCase('P01.3: is idempotent', 'passed'));
    reporter.onTestCaseResult(testCase('01:2.1 shows a message on timeout', 'failed'));
    expect(existsSync(log)).toBe(false);
  });
});
