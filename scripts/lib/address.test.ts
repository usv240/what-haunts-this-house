import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { findAddresses, isAllowedAddress, normalizeAddress, redactAddresses } from './address.ts';

describe('address detector', () => {
  it('finds street addresses with a house number and a suffix', () => {
    expect(findAddresses('{"street_address":"16 OTHER AVE","zip":"14202"}')).toEqual(['16 OTHER AVE']);
    expect(findAddresses('at 37-10 999 St in Othertown')).toEqual(['37-10 999 St']);
    expect(findAddresses('16 other avenue')).toEqual(['16 other avenue']);
    expect(findAddresses('16 east other avenue')).toEqual(['16 east other avenue']);
  });

  it('allows the brief test address in its common spellings', () => {
    for (const a of ['1300 Perdido St', '1300 PERDIDO ST', '1300 Perdido Street', '1300 perdido st.']) {
      expect(isAllowedAddress(a)).toBe(true);
    }
    expect(findAddresses('1300 PERDIDO ST, NEW ORLEANS, LA, 70112')).toEqual([]);
  });

  it('allows any house number on the placeholder street EXAMPLE, and nothing that only contains it', () => {
    for (const a of ['16 EXAMPLE AVE', '16 Example Ave', '4 example avenue', '37-10 EXAMPLE ST', '12B EXAMPLE RD.']) {
      expect(isAllowedAddress(a)).toBe(true);
    }
    expect(findAddresses('{"street_address":"16 EXAMPLE AVE","zip_code":"14202"}')).toEqual([]);
    expect(redactAddresses('row for 16 EXAMPLE AVE')).toBe('row for 16 EXAMPLE AVE');
    for (const a of ['16 EXAMPLES AVE', '16 NORTH EXAMPLE AVE', '16 EXAMPLE PARK AVE', '16 MAIN AVE']) {
      expect(isAllowedAddress(a)).toBe(false);
    }
  });

  it('ignores street names without a house number and numbers without a suffix', () => {
    expect(findAddresses('{"street_address":"OTHER RD"}')).toEqual([]);
    expect(findAddresses('Census Tract 134, tract 22071013400, 39 declarations')).toEqual([]);
    expect(findAddresses('{"houseNumber":"1300","streetName":"MAIN","suffixType":"ST"}')).toEqual([]);
  });

  it('takes the whole address when the street name is itself a suffix word', () => {
    expect(findAddresses('lives at 1 Aly St, NY')).toEqual(['1 Aly St']);
    expect(findAddresses('lives at 12 Court Way, NY')).toEqual(['12 Court Way']);
    expect(redactAddresses('lives at 1 Aly St, NY')).toBe('lives at [address removed], NY');
    expect(findAddresses('{"street_address":"16 EXAMPLE AVE","zip_code":"14202"}')).toEqual([]);
  });

  it('normalizes suffixes and case', () => {
    expect(normalizeAddress('1300  Perdido  Street')).toBe('1300 PERDIDO ST');
  });

  it('any other numbered street address is found and redacted', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 99999 }).filter((n) => n !== 1300),
        fc.stringMatching(/^[A-Za-z]{3,12}$/).filter((w) => w.toUpperCase() !== 'EXAMPLE'),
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
