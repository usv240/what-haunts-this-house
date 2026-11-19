import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { findAddresses, isAllowedAddress, normalizeAddress, redactAddresses } from './address.ts';

describe('address detector', () => {
  it('finds street addresses with a house number and a suffix', () => {
    expect(findAddresses('{"street_address":"16 EXAMPLE AVE","zip":"14202"}')).toEqual(['16 EXAMPLE AVE']);
    expect(findAddresses('at 37-10 999 St in Othertown')).toEqual(['37-10 999 St']);
    expect(findAddresses('16 other avenue')).toEqual(['16 other avenue']);
  });

  it('allows the brief test address in its common spellings', () => {
    for (const a of ['1300 Perdido St', '1300 PERDIDO ST', '1300 Perdido Street', '1300 perdido st.']) {
      expect(isAllowedAddress(a)).toBe(true);
    }
    expect(findAddresses('1300 PERDIDO ST, NEW ORLEANS, LA, 70112')).toEqual([]);
  });

  it('ignores street names without a house number and numbers without a suffix', () => {
    expect(findAddresses('{"street_address":"OTHER RD"}')).toEqual([]);
    expect(findAddresses('Census Tract 134, tract 22071013400, 39 declarations')).toEqual([]);
    expect(findAddresses('{"houseNumber":"1300","streetName":"MAIN","suffixType":"ST"}')).toEqual([]);
  });

  it('normalizes suffixes and case', () => {
    expect(normalizeAddress('1300  Perdido  Street')).toBe('1300 PERDIDO ST');
  });

  it('any other numbered street address is found and redacted', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 99999 }).filter((n) => n !== 1300),
        fc.stringMatching(/^[A-Za-z]{3,12}$/),
        fc.constantFrom('St', 'Ave', 'Road', 'Blvd', 'Dr', 'Lane'),
        (n, word, suffix) => {
          const address = `${n} ${word} ${suffix}`;
          expect(findAddresses(`lives at ${address}, NY`)).toEqual([address]);
          expect(redactAddresses(`lives at ${address}, NY`)).toBe('lives at [address removed], NY');
        },
      ),
    );
  });
});
