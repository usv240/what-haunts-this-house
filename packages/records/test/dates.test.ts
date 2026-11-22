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

/** The oracle: true only for text of the exact form YYYY-MM-DD that names a real calendar day. */
function isCalendarDate(text: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return false;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

/** Valid ISO dates, years 0001 to 9999. */
const arbValidDate: fc.Arbitrary<string> = fc
  .date({ min: new Date('0001-01-01T00:00:00.000Z'), max: new Date('9999-12-31T00:00:00.000Z'), noInvalidDate: true })
  .map((d) => d.toISOString().slice(0, 10));

/** Text in the YYYY-MM-DD shape with months 0 to 19 and days 0 to 39, so most are not real days. */
const arbDateShape: fc.Arbitrary<string> = fc
  .tuple(fc.integer({ min: 0, max: 9999 }), fc.integer({ min: 0, max: 19 }), fc.integer({ min: 0, max: 39 }))
  .map(([y, m, d]) => `${pad(y, 4)}-${pad(m, 2)}-${pad(d, 2)}`);

describe('installation dates', () => {
  it('01:6.12 "0" gives "no date recorded"', () => {
    expect(installDate('0')).toBe('no date recorded');
  });

  it('01:6.12 a blank gives "no date recorded"', () => {
    expect(installDate('')).toBe('no date recorded');
  });

  it('01:6.12 a valid date "1950-01-01" is kept as written', () => {
    expect(installDate('1950-01-01')).toBe('1950-01-01');
  });

  it('01:6.12 "1950-13-40", not a calendar date, gives "no date recorded"', () => {
    expect(installDate('1950-13-40')).toBe('no date recorded');
  });

  /** **Validates: Requirements 01:6.12** */
  it('P01.8: "0", blank and non-dates give "no date recorded", and a valid ISO date is kept as written', () => {
    expect(NO_DATE_RECORDED).toBe('no date recorded');
    fc.assert(
      fc.property(fc.oneof(arbValidDate, arbDateShape, fc.constant('0'), fc.constant(''), arbAnyText), (raw) => {
        const shown = installDate(raw);
        expect(shown).toBe(isCalendarDate(raw) ? raw : 'no date recorded');
        expect(shown).not.toBe('0');
      }),
    );
  });
});
