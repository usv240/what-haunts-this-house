import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { installDate, NO_DATE_RECORDED } from '../src/normalize/dates.ts';
import { arbAnyText } from './arbitraries.ts';

const pad = (n: number, width: number): string => String(n).padStart(width, '0');

/** Days in a month, by the Gregorian leap year rule. Written apart from the code under test. */
function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    return leap ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

const isRealDay = (year: number, month: number, day: number): boolean =>
  month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);

/**
 * The oracle, written apart from the code under test (design section 7.3).
 * Trim; then YYYY-MM-DD as written, M/D/YYYY with zero padding, or four digits as the year,
 * each only for a real day and a year from 1800 to `currentYear`. Anything else is "no date recorded".
 */
function expected(raw: string, currentYear: number): string {
  const text = raw.trim();
  const inRange = (year: number): boolean => year >= 1800 && year <= currentYear;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (iso) {
    const [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    return isRealDay(y, m, d) && inRange(y) ? text : 'no date recorded';
  }
  const mdy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  if (mdy) {
    const [m, d, y] = [Number(mdy[1]), Number(mdy[2]), Number(mdy[3])];
    return isRealDay(y, m, d) && inRange(y) ? `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}` : 'no date recorded';
  }
  if (/^\d{4}$/.test(text)) {
    return inRange(Number(text)) ? text : 'no date recorded';
  }
  return 'no date recorded';
}

/** Real days, from a range of years. Made-up values. */
const arbRealDay = (minYear: number, maxYear: number): fc.Arbitrary<Date> =>
  fc.date({
    min: new Date(`${pad(minYear, 4)}-01-01T00:00:00.000Z`),
    max: new Date(`${pad(maxYear, 4)}-12-31T00:00:00.000Z`),
    noInvalidDate: true,
  });

const isoOf = (d: Date): string => d.toISOString().slice(0, 10);

/** Valid YYYY-MM-DD dates: most near the allowed range, some anywhere from 0001 to 9999. */
const arbValidIso: fc.Arbitrary<string> = fc.oneof(arbRealDay(1750, 2150).map(isoOf), arbRealDay(1, 9999).map(isoOf));

/** Text in the YYYY-MM-DD shape with months 0 to 19 and days 0 to 39, so most are not real days. */
const arbIsoShape: fc.Arbitrary<string> = fc
  .tuple(fc.integer({ min: 0, max: 9999 }), fc.integer({ min: 0, max: 19 }), fc.integer({ min: 0, max: 39 }))
  .map(([y, m, d]) => `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`);

/** Month or day written with one or two digits, at random when it is below 10. */
const arbMdyPart = (n: number): fc.Arbitrary<string> => (n < 10 ? fc.constantFrom(String(n), pad(n, 2)) : fc.constant(String(n)));

/** Valid M/D/YYYY dates, years 1000 to 9999 so the year has four digits. */
const arbValidMdy: fc.Arbitrary<string> = fc.oneof(arbRealDay(1750, 2150), arbRealDay(1000, 9999)).chain((d) =>
  fc
    .tuple(arbMdyPart(d.getUTCMonth() + 1), arbMdyPart(d.getUTCDate()))
    .map(([m, day]) => `${m}/${day}/${d.getUTCFullYear()}`),
);

/** Text in the M/D/YYYY shape with months 0 to 19 and days 0 to 39, so many are not real days. */
const arbMdyShape: fc.Arbitrary<string> = fc
  .tuple(fc.integer({ min: 0, max: 19 }), fc.integer({ min: 0, max: 39 }), fc.integer({ min: 1000, max: 9999 }))
  .chain(([m, d, y]) => fc.tuple(arbMdyPart(m), arbMdyPart(d)).map(([ms, ds]) => `${ms}/${ds}/${y}`));

/** Four-character values: years in and out of range, the inventory's words, and any four characters. */
const arbFourChars: fc.Arbitrary<string> = fc.oneof(
  fc.integer({ min: 1750, max: 2150 }).map(String),
  fc.integer({ min: 0, max: 9999 }).map((y) => pad(y, 4)),
  fc.constantFrom('NULL', 'null', 'TRUE'),
  fc.string({ minLength: 4, maxLength: 4 }),
);

/** The T timestamp form, for example "1950-01-01T00:00:00.000". */
const arbTimestamp: fc.Arbitrary<string> = arbValidIso.map((d) => `${d}T00:00:00.000`);

/** Any of the above, sometimes with spaces around it. */
const arbRaw: fc.Arbitrary<string> = fc
  .tuple(
    fc.oneof(
      arbValidIso,
      arbIsoShape,
      arbValidMdy,
      arbMdyShape,
      arbFourChars,
      fc.constantFrom('0', '', 'NULL', 'null', 'TRUE'),
      arbTimestamp,
      arbAnyText,
    ),
    fc.constantFrom('', ' ', '  '),
    fc.constantFrom('', ' ', '  '),
  )
  .map(([v, before, after]) => `${before}${v}${after}`);

describe('installation dates', () => {
  it('01:6.12 "0" gives "no date recorded"', () => {
    expect(installDate('0', 2026)).toBe('no date recorded');
  });

  it('01:6.12 a blank gives "no date recorded"', () => {
    expect(installDate('', 2026)).toBe('no date recorded');
  });

  it('01:6.12 a valid date "1950-01-01" is kept as written', () => {
    expect(installDate('1950-01-01', 2026)).toBe('1950-01-01');
  });

  it('01:6.12 "1950-13-40", not a calendar date, gives "no date recorded"', () => {
    expect(installDate('1950-13-40', 2026)).toBe('no date recorded');
  });

  it('01:6.12 "3/4/1950" gives "1950-03-04"', () => {
    expect(installDate('3/4/1950', 2026)).toBe('1950-03-04');
  });

  it('01:6.12 "12/31/1950" gives "1950-12-31"', () => {
    expect(installDate('12/31/1950', 2026)).toBe('1950-12-31');
  });

  it('01:6.12 a year "1950" gives "1950"', () => {
    expect(installDate('1950', 2026)).toBe('1950');
  });

  it('01:6.12 " 1950 " is trimmed and gives "1950"', () => {
    expect(installDate(' 1950 ', 2026)).toBe('1950');
  });

  it('01:6.12 "2/30/1950", not a calendar date, gives "no date recorded"', () => {
    expect(installDate('2/30/1950', 2026)).toBe('no date recorded');
  });

  it('01:6.12 "1799", before 1800, gives "no date recorded"', () => {
    expect(installDate('1799', 2026)).toBe('no date recorded');
  });

  it('01:6.12 "2027", after the current year 2026, gives "no date recorded"', () => {
    expect(installDate('2027', 2026)).toBe('no date recorded');
  });

  it('01:6.12 "NULL" gives "no date recorded"', () => {
    expect(installDate('NULL', 2026)).toBe('no date recorded');
  });

  it('01:6.12 the timestamp "1950-01-01T00:00:00.000" gives "no date recorded"', () => {
    expect(installDate('1950-01-01T00:00:00.000', 2026)).toBe('no date recorded');
  });

  it('01:6.12 "9863-01-01", a year out of range, gives "no date recorded"', () => {
    expect(installDate('9863-01-01', 2026)).toBe('no date recorded');
  });

  it('01:6.12 "1/1/9863", a year out of range, gives "no date recorded"', () => {
    expect(installDate('1/1/9863', 2026)).toBe('no date recorded');
  });

  /** **Validates: Requirements 01:6.12** */
  it('P01.8: an installation date shows as written, as YYYY-MM-DD from M/D/YYYY, as a year, or as "no date recorded", only with a year from 1800 to the current year, never "0"', () => {
    expect(NO_DATE_RECORDED).toBe('no date recorded');
    // currentYear is drawn from 1900 to 2100, so the upper bound moves.
    fc.assert(
      fc.property(arbRaw, fc.integer({ min: 1900, max: 2100 }), (raw, currentYear) => {
        const shown = installDate(raw, currentYear);
        expect(shown).toBe(expected(raw, currentYear));
        expect(shown).not.toBe('0');
      }),
    );
  });
});
