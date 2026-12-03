// Spec 05 task 3.1: the quasi-identifier detector and the output guard (05:2.7, P05.2).
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { findQuasi, mask } from '../src/quasi.ts';
import { GUARD_REFUSAL, guard } from '../src/tools.ts';
import { HAZARD_GHOST_NAMES } from '../../web/src/rooms.ts';

const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] });

const benignWords = fc.constantFrom(
  ...Object.values(HAZARD_GHOST_NAMES),
  'The Pipe Keeper',
  'The Cellar Breath',
  'this census tract',
  'this parish',
  'in this ZIP code',
  'quiet rooms',
  'FEMA National Risk Index',
  'answered',
  'no data',
);
const benign = fc.array(fc.oneof(benignWords, fc.integer({ min: 0, max: 9_999 }).map(String)), { maxLength: 12 }).map((a) => a.join(' '));

const zip = fc.integer({ min: 10_000, max: 99_999 }).map(String);
const date = fc.tuple(fc.integer({ min: 1950, max: 2030 }), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 28 })).map(
  ([y, m, d]) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
);
const quasi = fc.oneof(
  fc.tuple(zip, date).map(([z, d]) => `ZIP ${z} on ${d}`),
  fc.tuple(date, zip).map(([d, z]) => `${d}, ${z}`),
  fc.integer({ min: 1_000_000, max: 99_999_999 }).map((n) => `tract 22071${String(n).padStart(6, '0')}`.replace(/(\d{11})\d*/, '$1')),
  fc.tuple(fc.double({ min: 25, max: 49, noNaN: true }), fc.double({ min: -124, max: -67, noNaN: true })).map(([a, b]) => `${a.toFixed(6)}, ${b.toFixed(6)}`),
  fc.tuple(fc.nat(255), fc.nat(255), fc.nat(255), fc.nat(255)).map((p) => p.join('.')),
  fc.constantFrom('Locid', 'locid 12', 'LOCID'),
);

describe('quasi-identifiers', () => {
  it('05:2.7 finds each kind in a plain example', () => {
    const kinds = (t: string) => findQuasi(t).map((h) => h.kind);
    expect(kinds('70112 and 2024-08-29')).toEqual(['zip-date']);
    expect(kinds('GEOID 22071013400')).toEqual(['tract']);
    expect(kinds('point -90.075, 29.9511 or -90.07512, 29.95112')).toEqual(['coordinates']);
    expect(kinds('from 203.0.113.7')).toEqual(['ip']);
    expect(kinds('the Locid field')).toEqual(['locid']);
    expect(kinds('key AKIAABCDEFGHIJKLMNOP')).toEqual(['key']);
    expect(kinds('write to someone@example.org')).toEqual(['email']);
    expect(kinds('1300 Perdido St')).toEqual(['address']);
    expect(findQuasi('1300 Perdido St and 16 Example Ave', { allowTestAddresses: true })).toEqual([]);
    expect(kinds('version 3.8.1, 42 claims in 1,183 rows, December 2025')).toEqual([]);
  });

  it('05:2.7 a masked hit names the kind and the place, never the value', () => {
    const t = 'line one\nGEOID 22071013400';
    const [hit] = findQuasi(t);
    expect(mask(t, hit!)).toBe('tract at line 2, column 7, 11 characters');
    expect(mask(t, hit!)).not.toContain('22071013400');
  });

  it('P05.2: the guard refuses any text holding a quasi-identifier, and passes text of ghost names, scope words and counts unchanged', () => {
    fc.assert(
      fc.property(benign, quasi, benign, (a, q, b) => {
        expect(guard(text(`${a} ${q} ${b}`))).toEqual({ content: [{ type: 'text', text: GUARD_REFUSAL }], isError: true });
      }),
      { numRuns: 300 },
    );
    fc.assert(
      fc.property(benign, (a) => {
        expect(guard(text(a))).toEqual(text(a));
      }),
      { numRuns: 300 },
    );
  });
});
