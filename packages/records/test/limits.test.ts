import { describe, expect, it } from 'vitest';
import * as limits from '../src/limits.ts';

// Each value comes from requirements.md rev 0.5. The test names the criterion that sets it.
const expected: ReadonlyArray<[string, string, number]> = [
  ['01:17 named limits', 'RECORDS_PER_CLIENT', 10],
  ['01:17 named limits', 'CLAIMS_PER_CLIENT', 10],
  ['01:17 named limits', 'RECORDS_PER_INSTANCE', 120],
  ['01:17 named limits', 'WINDOW_SECONDS', 60],
  ['05:3.2', 'WORDS_PER_INSTANCE', 1],
  ['01:11.2', 'GEOCODER_BUDGET_MS', 5_000],
  ['01:11.3', 'SOURCE_BUDGET_MS', 5_000],
  ['01:11.3', 'LOOKUP_BUDGET_MS', 9_000],
  ['01:11.4', 'CLAIMS_BUDGET_MS', 10_000],
  ['01:10.12', 'APP_CLAIMS_WAIT_MS', 12_000],
  ['01:11.6', 'RETRY_MIN_REMAINING_MS', 1_500],
  ['06:8.1', 'FLOOD_RETRY_BACKOFF_MS', 600],
  ['06:8.1', 'FLOOD_RETRY_MIN_REMAINING_MS', 2_000],
  ['01:12.1', 'CACHE_TTL_MS', 24 * 60 * 60 * 1000],
  ['01:12.8', 'CACHE_MAX_ENTRIES', 500],
  ['01:1.2', 'MAX_ADDRESS_CHARS', 200],
  ['01:1.3', 'MAX_BODY_BYTES', 2_048],
  ['01:5.1 and 01:10.1 paging', 'PAGE_SIZE', 1_000],
  ['01:17.8', 'SALT_BYTES', 16],
];

describe('named numbers', () => {
  for (const [id, name, value] of expected) {
    it(`${id} ${name} is ${value}`, () => {
      expect((limits as Record<string, unknown>)[name]).toBe(value);
    });
  }

  it('01:17 named limits: the module exports exactly these numbers and nothing else', () => {
    expect(Object.keys(limits).sort()).toEqual(expected.map(([, name]) => name).sort());
  });
});
