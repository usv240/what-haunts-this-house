import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { quoteLiteral, readLiteral } from '../src/soql.ts';
import { arbAnyText, arbHousePart } from './arbitraries.ts';

/** A house part with single quotes, percent signs and underscores put in at random places. */
const arbHousePartWithMarks: fc.Arbitrary<string> = arbHousePart.chain((hp) =>
  fc
    .array(fc.tuple(fc.nat({ max: hp.text.length }), fc.constantFrom("'", "''", '%', '_', "'%_")), { maxLength: 4 })
    .map((inserts) => {
      let out = hp.text;
      for (const [at, mark] of [...inserts].sort((a, b) => b[0] - a[0])) {
        out = out.slice(0, at) + mark + out.slice(at);
      }
      return out;
    }),
);

describe('SoQL literals', () => {
  it("01:6.3 quotes a plain house part: 16 EXAMPLE AVE gives '16 EXAMPLE AVE'", () => {
    expect(quoteLiteral('16 EXAMPLE AVE')).toBe("'16 EXAMPLE AVE'");
  });

  it("01:6.3 doubles a single quote: 16 O'OTHER AVE gives '16 O''OTHER AVE'", () => {
    expect(quoteLiteral("16 O'OTHER AVE")).toBe("'16 O''OTHER AVE'");
    expect(readLiteral("'16 O''OTHER AVE'")).toBe("16 O'OTHER AVE");
  });

  it("01:6.3 doubles every single quote, including runs and quotes at the ends", () => {
    expect(quoteLiteral("'")).toBe("''''");
    expect(quoteLiteral("''")).toBe("''''''");
    expect(quoteLiteral("' OR '1'='1")).toBe("''' OR ''1''=''1'");
    expect(readLiteral("''' OR ''1''=''1'")).toBe("' OR '1'='1");
  });

  it('01:6.3 keeps percent signs and underscores as written inside the literal', () => {
    expect(quoteLiteral('37-10 999 ST%')).toBe("'37-10 999 ST%'");
    expect(quoteLiteral('16 EXAMPLE_AVE')).toBe("'16 EXAMPLE_AVE'");
    expect(quoteLiteral("%_'%_")).toBe("'%_''%_'");
    expect(readLiteral("'%_''%_'")).toBe("%_'%_");
  });

  it("01:6.3 quotes an empty string as '' and a ZIP as '14202'", () => {
    expect(quoteLiteral('')).toBe("''");
    expect(readLiteral("''")).toBe('');
    expect(quoteLiteral('14202')).toBe("'14202'");
  });

  it('01:6.3 readLiteral rejects text that is not one whole literal', () => {
    for (const bad of ['', "'", '16 EXAMPLE AVE', "'16 O'OTHER AVE'", "'a' OR 'b'", "'abc", "abc'"]) {
      expect(() => readLiteral(bad)).toThrow();
    }
  });

  /** **Validates: Requirements 01:6.3** */
  it('P01.9: for any address text, the quoted literal holds the text only inside its quotes and reads back to the original', () => {
    fc.assert(
      fc.property(fc.oneof(arbAnyText, arbHousePart.map((hp) => hp.text), arbHousePartWithMarks), (s) => {
        const q = quoteLiteral(s);
        // One whole literal: opening and closing quote, and no lone quote between them.
        expect(q.startsWith("'")).toBe(true);
        expect(q.endsWith("'")).toBe(true);
        expect(q.length).toBeGreaterThanOrEqual(2);
        expect(q.slice(1, -1).replaceAll("''", '')).not.toContain("'");
        expect(readLiteral(q)).toBe(s);
      }),
    );
  });
});
