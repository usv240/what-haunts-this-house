import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { type Category, letterFold, normalizeCategory, SEVERITY } from '../src/normalize/category.ts';
import { arbAnyText, arbCategoryText } from './arbitraries.ts';

const CATEGORIES: readonly Category[] = ['lead', 'galvanized requiring replacement', 'unknown', 'non-lead', 'no service'];

/**
 * The 27 distinct sl_category values observed on Nov 18, 2026 (docs/sources/verified.md Part 3),
 * verbatim and in the order of that table, with row counts and the category 01:7.3 and 01:7.4 give.
 */
const OBSERVED: ReadonlyArray<readonly [string, number, Category]> = [
  ['Non-Lead', 3382706, 'non-lead'],
  ['', 889385, 'unknown'],
  ['Unknown', 882855, 'unknown'],
  ['Lead', 418099, 'lead'],
  ['Unknown - Lead Status Unknown', 237857, 'unknown'],
  ['GSLRR', 48066, 'galvanized requiring replacement'],
  ['Err:508', 3163, 'unknown'],
  ['non lead', 240, 'non-lead'],
  ['Non-lead', 177, 'non-lead'],
  ['non-Lead', 151, 'non-lead'],
  ['Non lead', 89, 'non-lead'],
  ['copper', 77, 'non-lead'],
  ['UNKNOWN-SL', 59, 'unknown'],
  ['plastic', 47, 'non-lead'],
  ['non-lead', 28, 'non-lead'],
  ['no service', 24, 'no service'],
  ['unknown', 23, 'unknown'],
  ['unknown SL', 16, 'unknown'],
  ['no serv.', 13, 'no service'],
  ['Non -Lead', 11, 'non-lead'],
  ['n.s.', 5, 'no service'],
  ['lead', 1, 'lead'],
  ['Copper', 1, 'non-lead'],
  ['no.serv.', 1, 'no service'],
  ['#REF!', 1, 'unknown'],
  ['un?known', 1, 'unknown'],
  ['leads', 1, 'lead'],
];

const NON_LEAD_FOLDS = new Set(['nonlead', 'copper', 'plastic']);
const NO_SERVICE_FOLDS = new Set(['noservice', 'noserv', 'ns']);

/** Gives each character of `s` a random letter case. */
const arbCased = (s: string): fc.Arbitrary<string> =>
  fc
    .array(fc.boolean(), { minLength: s.length, maxLength: s.length })
    .map((flips) => [...s].map((ch, i) => (flips[i] ? ch.toUpperCase() : ch.toLowerCase())).join(''));

describe('category normalizer', () => {
  it('01:7.5 the observed list holds 27 distinct values totalling 5,863,097 rows', () => {
    expect(new Set(OBSERVED.map(([s]) => s)).size).toBe(27);
    expect(OBSERVED.reduce((sum, [, n]) => sum + n, 0)).toBe(5863097);
  });

  for (const [spelling, , expected] of OBSERVED) {
    it(`01:7.5 maps ${JSON.stringify(spelling)} to ${expected}`, () => {
      expect(normalizeCategory(spelling)).toBe(expected);
    });
  }

  it('01:7.4 maps a missing value, a blank value and unlisted text to unknown', () => {
    expect(normalizeCategory(undefined)).toBe('unknown');
    expect(normalizeCategory(null)).toBe('unknown');
    expect(normalizeCategory('   ')).toBe('unknown');
    expect(normalizeCategory('galvanized')).toBe('unknown');
    expect(normalizeCategory('lead free')).toBe('unknown');
  });

  it('01:7.2 letterFold lowercases and keeps a to z only', () => {
    expect(letterFold('Non -Lead')).toBe('nonlead');
    expect(letterFold('n.s.')).toBe('ns');
    expect(letterFold('Err:508')).toBe('err');
    expect(letterFold('#REF!')).toBe('ref');
    expect(letterFold('')).toBe('');
  });

  it('01:6.7 SEVERITY lists the five categories, most serious first', () => {
    expect(SEVERITY).toEqual(['lead', 'galvanized requiring replacement', 'unknown', 'non-lead', 'no service']);
  });

  /** **Validates: Requirements 01:7.1** */
  it('P01.1: for any string or missing value, the normalizer returns exactly one of the five categories', () => {
    fc.assert(
      fc.property(fc.option(arbAnyText, { nil: undefined }), fc.option(arbAnyText), (a, b) => {
        expect(CATEGORIES).toContain(normalizeCategory(a));
        expect(CATEGORIES).toContain(normalizeCategory(b));
      }),
    );
  });

  /** **Validates: Requirements 01:7.2, 01:7.3** */
  it('P01.2: any case change and any inserted spaces, digits or punctuation keep the table category', () => {
    fc.assert(
      fc.property(arbCategoryText, ({ text, expected }) => {
        expect(normalizeCategory(text)).toBe(expected);
      }),
    );
  });

  /** **Validates: Requirements 01:7.3, 01:7.4** */
  it('P01.3: non-lead and no service come only from their three letter folds', () => {
    fc.assert(
      fc.property(fc.oneof(arbAnyText, arbCategoryText.map((c) => c.text)), (text) => {
        const fold = letterFold(text);
        const result = normalizeCategory(text);
        if (!NON_LEAD_FOLDS.has(fold)) expect(result).not.toBe('non-lead');
        if (!NO_SERVICE_FOLDS.has(fold)) expect(result).not.toBe('no service');
      }),
    );
  });

  /** **Validates: Requirements 01:7.1** */
  it("P01.4: normalizing a category's own label, in any case, returns that category", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...CATEGORIES).chain((c) => arbCased(c).map((label) => [c, label] as const)),
        ([c, label]) => {
          expect(normalizeCategory(label)).toBe(c);
        },
      ),
    );
  });
});
