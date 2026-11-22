import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { scopeWordFor } from '../src/templates.ts';
import type { ScopeWord } from '../src/types.ts';
import { arbCountyName, arbSuffixedCountyName, COUNTY_NAME_EXAMPLES } from './arbitraries.ts';

const SCOPE_WORDS: readonly ScopeWord[] = ['this county', 'this parish', 'this borough', 'this city', 'this area'];

/**
 * The rule of 01:2.8, written as a pattern on the whole name rather than a split:
 * the name ends with one of the four words, set off by whitespace, in any case.
 */
function expectedScopeWord(name: string | null | undefined): ScopeWord {
  const m = /(?:^|\s)(county|parish|borough|city)\s*$/i.exec(name ?? '');
  return m ? (`this ${m[1]!.toLowerCase()}` as ScopeWord) : 'this area';
}

describe('scope word', () => {
  it.each(COUNTY_NAME_EXAMPLES)('01:2.8 H1 "%s" gives "%s"', (name, expected) => {
    expect(scopeWordFor(name)).toBe(expected);
  });

  it('01:2.8 H1 an empty, blank or missing county name gives "this area"', () => {
    expect(scopeWordFor('')).toBe('this area');
    expect(scopeWordFor('   ')).toBe('this area');
    expect(scopeWordFor(null)).toBe('this area');
    expect(scopeWordFor(undefined)).toBe('this area');
  });

  it('01:2.8 H1 the last word decides, in any case: "ERIE COUNTY" and "orleans parish"', () => {
    expect(scopeWordFor('ERIE COUNTY')).toBe('this county');
    expect(scopeWordFor('orleans parish')).toBe('this parish');
    expect(scopeWordFor('County of Example')).toBe('this area');
  });

  /** **Validates: Requirements 01:2.8** */
  it('P01.26: H1 for any county name, the scope word follows the last word of the name as 01:2.8 says', () => {
    fc.assert(
      fc.property(arbCountyName, (name) => {
        const got = scopeWordFor(name);
        expect(SCOPE_WORDS).toContain(got);
        expect(got).toBe(expectedScopeWord(name));
      }),
    );
    fc.assert(
      fc.property(arbSuffixedCountyName, ({ name, expected }) => {
        expect(scopeWordFor(name)).toBe(expected);
      }),
    );
  });
});
