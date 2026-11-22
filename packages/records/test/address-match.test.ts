import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { matchKind, normalizeForMatch, splitHousePart, zip5Of } from '../src/normalize/address.ts';
import { arbHouseNumber, arbHousePart, type HousePart, streetTokens } from './arbitraries.ts';

/** Gives each character of `s` a random letter case. */
const arbCased = (s: string): fc.Arbitrary<string> =>
  fc
    .array(fc.boolean(), { minLength: s.length, maxLength: s.length })
    .map((flips) => [...s].map((ch, i) => (flips[i] ? ch.toUpperCase() : ch.toLowerCase())).join(''));

const arbSpaces = (min: number): fc.Arbitrary<string> => fc.integer({ min, max: 3 }).map((n) => ' '.repeat(n));

/** A made-up ";" tail with the town, as some inventory rows carry. */
const arbTail = fc.option(
  fc.constantFrom('; BUFFALO, NY 14202', ';OTHERTON, NY 14202', '; Exampleville NY', ';'),
  { nil: '' },
);

/**
 * The house part as an inventory row might write it: random letter case, random spacing, periods after
 * random tokens, the long or short spelling of the suffix and the direction, and an optional ";" tail.
 * `number` is the house number to write, or null for a row with no house number.
 */
function arbRowSpelling(hp: HousePart, number: string | null): fc.Arbitrary<string> {
  return fc
    .record({ suffixLong: fc.boolean(), directionLong: fc.boolean() })
    .chain((form) => {
      const tokens = [...(number === null ? [] : [number]), ...streetTokens(hp, form)];
      return fc.tuple(
        fc.tuple(...tokens.map((t) => fc.tuple(arbCased(t), fc.boolean(), arbSpaces(1)))),
        arbSpaces(0),
        arbSpaces(0),
        arbTail,
      );
    })
    .map(([parts, lead, trail, tail]) => {
      const body = parts.map(([t, period, gap], i) => `${t}${period ? '.' : ''}${i < parts.length - 1 ? gap : ''}`);
      return `${lead}${body.join('')}${trail}${tail}`;
    });
}

describe('address normalization and matching', () => {
  it('01:6.4 splitHousePart reads "1300 PERDIDO ST"', () => {
    expect(splitHousePart('1300 PERDIDO ST')).toEqual({ number: '1300', street: 'PERDIDO ST' });
  });

  it('01:6.4 splitHousePart reads a hyphenated house number in "37-10 999 ST"', () => {
    expect(splitHousePart('37-10 999 ST')).toEqual({ number: '37-10', street: '999 ST' });
  });

  it('01:6.4 splitHousePart reads a house number with a letter in "12B EXAMPLE RD"', () => {
    expect(splitHousePart('12B EXAMPLE RD')).toEqual({ number: '12B', street: 'EXAMPLE RD' });
  });

  it('01:6.4 splitHousePart finds no house number in "EXAMPLE AVE"', () => {
    expect(splitHousePart('EXAMPLE AVE')).toEqual({ number: null, street: 'EXAMPLE AVE' });
  });

  it('01:6.4 a row with a ";" tail is an address-level match for its house part', () => {
    expect(normalizeForMatch('16 EXAMPLE AVE; BUFFALO, NY 14202')).toBe('16 EXAMPLE AVE');
    expect(matchKind('16 EXAMPLE AVE; BUFFALO, NY 14202', '16 EXAMPLE AVE')).toBe('address');
  });

  it('01:6.4 normalizeForMatch writes suffixes and directions in short forms', () => {
    expect(normalizeForMatch('  16  east Example  Avenue. ')).toBe('16 E EXAMPLE AVE');
  });

  it('01:6.4 H3 a row with no house number on the same street is a street-level match, and other rows are none', () => {
    expect(matchKind('EXAMPLE AVE', '16 EXAMPLE AVE')).toBe('street');
    expect(matchKind('Example Avenue', '16 EXAMPLE AVE')).toBe('street');
    expect(matchKind('16 OTHER AVE', '16 EXAMPLE AVE')).toBe('none');
    expect(matchKind('OTHER AVE', '16 EXAMPLE AVE')).toBe('none');
    expect(matchKind('18 EXAMPLE AVE', '16 EXAMPLE AVE')).toBe('none');
  });

  it('01:2.6 zip5Of takes a five-digit ZIP from the end of the matched address', () => {
    expect(zip5Of('1300 PERDIDO ST, NEW ORLEANS, LA, 70112')).toBe('70112');
    expect(zip5Of('16 EXAMPLE AVE, BUFFALO, NY, 14202')).toBe('14202');
  });

  it('01:2.6 zip5Of gives null for a ZIP+4 shape', () => {
    expect(zip5Of('16 EXAMPLE AVE, BUFFALO, NY, 14202-0000')).toBeNull();
    expect(zip5Of('1300 PERDIDO ST, NEW ORLEANS, LA, 70112-0000')).toBeNull();
  });

  it('01:2.6 zip5Of gives null when the matched address has no ZIP', () => {
    expect(zip5Of('16 EXAMPLE AVE, BUFFALO, NY')).toBeNull();
    expect(zip5Of('')).toBeNull();
  });

  /** **Validates: Requirements 01:6.4** */
  it('P01.5: an address-level match ignores case, spacing, periods, suffix and direction spelling and a ";" tail', () => {
    fc.assert(
      fc.property(
        arbHousePart.chain((hp) => arbRowSpelling(hp, hp.number).map((row) => [hp, row] as const)),
        ([hp, row]) => {
          expect(matchKind(row, hp.text)).toBe('address');
        },
      ),
    );
  });

  /** **Validates: Requirements 01:6.4, 01:6.6, H3** */
  it('P01.6: a row for another house number is never an address-level match, and a numbered row is never street-level', () => {
    fc.assert(
      fc.property(
        arbHousePart.chain((hp) =>
          arbHouseNumber
            .filter((n) => n.toUpperCase() !== hp.number.toUpperCase())
            .chain((other) =>
              fc.tuple(arbRowSpelling(hp, other), arbRowSpelling(hp, hp.number)).map(([otherRow, sameRow]) => ({
                hp,
                otherRow,
                sameRow,
              })),
            ),
        ),
        ({ hp, otherRow, sameRow }) => {
          const streetOnly = streetTokens(hp, { suffixLong: false, directionLong: false }).join(' ');
          expect(matchKind(otherRow, hp.text)).not.toBe('address');
          expect(matchKind(otherRow, hp.text)).not.toBe('street');
          expect(matchKind(sameRow, hp.text)).not.toBe('street');
          expect(matchKind(otherRow, streetOnly)).not.toBe('street');
          expect(matchKind(sameRow, streetOnly)).not.toBe('street');
        },
      ),
    );
  });
});
