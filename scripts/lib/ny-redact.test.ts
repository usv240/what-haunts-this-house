// Tests for the New York redaction. Every row and response here is made up and built in memory.
// Made-up coordinates are in open water in Lake Ontario (latitude 43.4 to 43.7, longitude -78.0 to -77.0).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import fc from 'fast-check';
import { afterEach, describe, expect, it } from 'vitest';
import { findAddresses } from './address.ts';
import {
  DELAWARE_PARK_POINT,
  NY_ADDRESS,
  NY_STREET,
  checkNyFixtures,
  isRedactedNyGeocoder,
  isRedactedNyRow,
  redactNyGeocoder,
  redactNyRow,
  type NyRow,
} from './ny-redact.ts';

const LAKE: [number, number] = [-77.512345, 43.512345];

// Made-up ZIP, dates and note. None is a real inventory value.
function madeUpRow(street: string, coordinates: [number, number] = LAKE, extra: Partial<NyRow> = {}): NyRow {
  return {
    locality: 'BUFFALO',
    street_address: street,
    zip_code: '14299',
    state: 'NY',
    current_public_side_sl: 'Lead',
    customer_sl_material: 'Lead',
    public_sl_installation_or: '1922-03-04',
    customer_sl_installation: '0',
    sl_category: 'Lead',
    building_type: 'Single Family',
    note: 'Locid: 12121',
    location: { type: 'Point', coordinates },
    ...extra,
  };
}

interface Street {
  number: string;
  words: string[];
  pre: string;
  suffix: string;
}

function houseText(s: Street, withNumber = true): string {
  return [withNumber ? s.number : '', s.pre, ...s.words, s.suffix].filter(Boolean).join(' ');
}

function madeUpGeocoder(house: string, x: number, y: number, s?: Partial<Street>): Record<string, unknown> {
  return {
    result: {
      input: {
        address: { address: `${house}, Buffalo, NY 14202` },
        benchmark: { id: '4', benchmarkName: 'Public_AR_Current' },
        vintage: { id: '4', vintageName: 'Current_Current' },
      },
      addressMatches: [
        {
          tigerLine: { side: 'L', tigerLineId: '987654321' },
          geographies: {
            'Census Tracts': [
              { GEOID: '36029999999', STATE: '36', COUNTY: '029', TRACT: '999999', CENTLAT: '+43.0000000', CENTLON: '-078.0000000' },
            ],
            Counties: [{ GEOID: '36029', NAME: 'Erie County', STATE: '36', COUNTY: '029' }],
          },
          coordinates: { x, y },
          addressComponents: {
            zip: '14202',
            streetName: s?.words?.join(' ') ?? 'OTHER',
            preType: '',
            city: 'BUFFALO',
            preDirection: s?.pre ?? 'N',
            suffixDirection: 'W',
            fromAddress: '1',
            toAddress: '99',
            state: 'NY',
            suffixType: s?.suffix ?? 'ST',
            suffixQualifier: '',
            preQualifier: '',
          },
          matchedAddress: `${house}, BUFFALO, NY, 14202`,
        },
      ],
    },
  };
}

type Geo = ReturnType<typeof madeUpGeocoder>;
const firstMatch = (g: unknown): Record<string, any> => (g as any).result.addressMatches[0];

describe('redactNyRow', () => {
  it('01:16.5 replaces a row with a house number by 16 EXAMPLE AVE and the Delaware Park point', () => {
    const row = madeUpRow('12 OTHER ST');
    const out = redactNyRow(row);
    expect(out.street_address).toBe(NY_ADDRESS);
    expect(out.location).toEqual({ type: 'Point', coordinates: [DELAWARE_PARK_POINT.lon, DELAWARE_PARK_POINT.lat] });
    expect(row.street_address).toBe('12 OTHER ST');
  });

  it('01:16.5 keeps the kept fields unchanged except the ZIP, the installation dates and the note', () => {
    const row = madeUpRow('12 OTHER ST');
    const out = redactNyRow(row);
    expect(out.zip_code).toBe('14202');
    expect(out.public_sl_installation_or).toBe('1950-01-01');
    expect(out.customer_sl_installation).toBe('0');
    expect(out.note).toBe('Locid: 00000');
    const replaced = ['street_address', 'location', 'zip_code', 'public_sl_installation_or', 'customer_sl_installation', 'note'];
    const keep = (r: NyRow) => Object.fromEntries(Object.entries(r).filter(([k]) => !replaced.includes(k)));
    expect(keep(out)).toEqual(keep(row));
    expect(row.zip_code).toBe('14299');
  });

  it('01:16.5 replaces both installation dates when recorded, and keeps "0" and blank', () => {
    const dated = redactNyRow(madeUpRow('12 OTHER ST', LAKE, { customer_sl_installation: '1933-05-06T00:00:00.000' }));
    expect(dated.public_sl_installation_or).toBe('1950-01-01');
    expect(dated.customer_sl_installation).toBe('1950-01-01');
    const blank = redactNyRow(madeUpRow('12 OTHER ST', LAKE, { public_sl_installation_or: '', customer_sl_installation: '0', note: '' }));
    expect(blank.public_sl_installation_or).toBe('');
    expect(blank.customer_sl_installation).toBe('0');
    expect(blank.note).toBe('');
  });

  it('01:16.5 drops every field that data.md source 5 does not list, apart from state and location', () => {
    const out = redactNyRow(madeUpRow('12 OTHER ST', LAKE, { lead_solder_present: 'No', public_sl_size: '0.75', ':id': 'row-abcd' }));
    expect(Object.keys(out).sort()).toEqual(
      [
        'locality', 'street_address', 'zip_code', 'state', 'current_public_side_sl', 'customer_sl_material',
        'public_sl_installation_or', 'customer_sl_installation', 'sl_category', 'building_type', 'note', 'location',
      ].sort(),
    );
  });

  it('01:16.5 replaces a street-level row by EXAMPLE AVE', () => {
    const out = redactNyRow(madeUpRow('OTHER ST'));
    expect(out.street_address).toBe(NY_STREET);
    expect(out.location).toEqual({ type: 'Point', coordinates: [DELAWARE_PARK_POINT.lon, DELAWARE_PARK_POINT.lat] });
    expect(out.customer_sl_installation).toBe('0');
  });
});

describe('redactNyGeocoder', () => {
  it('01:16.5 replaces the house part, the street parts and the coordinates, and keeps ZIP, tract and county', () => {
    const resp = madeUpGeocoder('12 N OTHER ST W', LAKE[0], LAKE[1]);
    const out = redactNyGeocoder(resp) as Geo;
    const m = firstMatch(out);
    expect(m.matchedAddress).toBe(`${NY_ADDRESS}, BUFFALO, NY, 14202`);
    expect(m.addressComponents.streetName).toBe('EXAMPLE');
    expect(m.addressComponents.suffixType).toBe('AVE');
    expect(m.addressComponents.preDirection).toBe('');
    expect(m.addressComponents.suffixDirection).toBe('');
    expect(m.coordinates).toEqual({ x: DELAWARE_PARK_POINT.lon, y: DELAWARE_PARK_POINT.lat });
    expect(m.addressComponents.zip).toBe('14202');
    expect(m.geographies).toEqual(firstMatch(resp).geographies);
    expect((out as any).result.input.address.address).toBe(`${NY_ADDRESS}, Buffalo, NY 14202`);
    expect(firstMatch(resp).matchedAddress).toBe('12 N OTHER ST W, BUFFALO, NY, 14202');
  });
});

describe('isRedactedNyRow and isRedactedNyGeocoder', () => {
  it('01:16.5 accept only the edited shapes', () => {
    expect(isRedactedNyRow(redactNyRow(madeUpRow('12 OTHER ST')))).toBe(true);
    expect(isRedactedNyRow(redactNyRow(madeUpRow('OTHER ST')))).toBe(true);
    expect(isRedactedNyGeocoder(redactNyGeocoder(madeUpGeocoder('12 OTHER ST', LAKE[0], LAKE[1])))).toBe(true);
    expect(isRedactedNyRow(madeUpRow('12 OTHER ST'))).toBe(false);
    expect(isRedactedNyRow(madeUpRow('OTHER ST'))).toBe(false);
    expect(isRedactedNyGeocoder(madeUpGeocoder('12 OTHER ST', LAKE[0], LAKE[1]))).toBe(false);
  });

  it('01:16.5 reject an edited row with another ZIP, date or note, or a field not in the kept list', () => {
    const row = redactNyRow(madeUpRow('12 OTHER ST'));
    expect(isRedactedNyRow(row)).toBe(true);
    expect(isRedactedNyRow({ ...row, zip_code: '14299' })).toBe(false);
    expect(isRedactedNyRow({ ...row, public_sl_installation_or: '1922-03-04' })).toBe(false);
    expect(isRedactedNyRow({ ...row, customer_sl_installation: '1922-03-04T00:00:00.000' })).toBe(false);
    expect(isRedactedNyRow({ ...row, note: 'Locid: 12121' })).toBe(false);
    expect(isRedactedNyRow({ ...row, lead_solder_present: 'No' })).toBe(false);
    expect(isRedactedNyRow({ ...row, customer_sl_installation: '', note: '' })).toBe(true);
  });

  it('01:16.5 reject an edited row or response that still holds another street address', () => {
    const row = { ...redactNyRow(madeUpRow('12 OTHER ST')), note: 'see 12 OTHER ST' };
    expect(findAddresses(JSON.stringify(row)).length).toBeGreaterThan(0);
    expect(isRedactedNyRow(row)).toBe(false);
    const geo = redactNyGeocoder(madeUpGeocoder('12 OTHER ST', LAKE[0], LAKE[1])) as any;
    geo.result.input.address.address = '12 OTHER ST, Buffalo, NY 14202';
    expect(isRedactedNyGeocoder(geo)).toBe(false);
  });

  it('01:16.5 reject an edited row or response that still holds other coordinates', () => {
    const row = redactNyRow(madeUpRow('12 OTHER ST'));
    expect(isRedactedNyRow({ ...row, location: { type: 'Point', coordinates: LAKE } })).toBe(false);
    expect(isRedactedNyRow({ ...row, extra: { latitude: '43.512345', longitude: '-77.512345' } })).toBe(false);
    const geo = redactNyGeocoder(madeUpGeocoder('12 OTHER ST', LAKE[0], LAKE[1])) as any;
    geo.result.addressMatches[0].coordinates = { x: LAKE[0], y: LAKE[1] };
    expect(isRedactedNyGeocoder(geo)).toBe(false);
  });
});

// Made-up street parts. Words are 3 to 8 capital letters, never EXAMPLE or AVE, and never a word that
// the kept fields of the made-up row or response already hold.
const KEPT_WORDS = new Set(
  (JSON.stringify(madeUpRow('X')) + JSON.stringify(madeUpGeocoder('X', 0, 0)))
    .toUpperCase()
    .split(/[^A-Z]+/)
    .concat(['EXAMPLE', 'AVE']),
);
const arbWord = fc.stringMatching(/^[A-Z]{3,8}$/).filter((w) => !KEPT_WORDS.has(w));
const arbStreet: fc.Arbitrary<Street> = fc.record({
  number: fc.tuple(fc.integer({ min: 1, max: 99999 }), fc.constantFrom('', 'A', 'B')).map(([n, l]) => `${n}${l}`),
  words: fc.array(arbWord, { minLength: 1, maxLength: 3 }),
  pre: fc.constantFrom('', 'N', 'S', 'E', 'W'),
  suffix: fc.constantFrom('ST', 'RD', 'BLVD', 'DR', 'LN', 'CT', 'PL', 'PKWY', 'TER', 'WAY'),
});
// Six decimals with a last digit that is not zero, so the text of each value is exact.
const micro = (min: number, max: number) =>
  fc.integer({ min, max }).filter((n) => n % 10 !== 0).map((n) => n / 1e6);
const arbLake = fc.tuple(micro(-78_000_000, -77_000_001), micro(43_400_001, 43_700_000));

function leaks(text: string, s: Street, coords: [number, number]): string[] {
  const found: string[] = [];
  for (const w of [...s.words, s.suffix].filter((w) => w.length > 2)) {
    if (new RegExp(`\\b${w}\\b`, 'i').test(text)) found.push(`word ${w}`);
  }
  for (const c of coords) if (text.includes(String(c))) found.push(`coordinate ${c}`);
  return found;
}

// Made-up ZIP, dates and note digits. A value is drawn only if its text is not already in every
// redacted row (the placeholders and the kept fields), so any match in the output is a leak.
const REDACTED_TEXT = JSON.stringify(redactNyRow(madeUpRow('12 OTHER ST'))) + JSON.stringify(redactNyRow(madeUpRow('OTHER ST')));
const notInRedacted = (v: string) => !REDACTED_TEXT.includes(v);
const arbZip = fc.integer({ min: 10000, max: 99999 }).map(String).filter(notInRedacted);
const arbDay = fc
  .tuple(fc.integer({ min: 1850, max: 2025 }), fc.integer({ min: 1, max: 12 }), fc.integer({ min: 1, max: 28 }))
  .map(([y, m, d]) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`)
  .filter(notInRedacted);
const arbDate = fc.tuple(arbDay, fc.boolean()).map(([d, long]) => (long ? `${d}T00:00:00.000` : d));
const arbCustomerDate = fc.oneof(fc.constantFrom('0', ''), arbDate);
const arbNoteDigits = fc.integer({ min: 1, max: 99999 }).map((n) => String(n).padStart(5, '0')).filter(notInRedacted);

interface Extras {
  zip: string;
  publicDate: string;
  customerDate: string;
  noteDigits: string;
}
const arbExtras: fc.Arbitrary<Extras> = fc.record({ zip: arbZip, publicDate: arbDate, customerDate: arbCustomerDate, noteDigits: arbNoteDigits });

function extraLeaks(text: string, e: Extras): string[] {
  const found: string[] = [];
  if (text.includes(e.zip)) found.push('zip');
  for (const d of [e.publicDate, e.customerDate].filter((d) => d !== '0' && d !== '')) {
    if (text.includes(d.slice(0, 10))) found.push(`date ${d}`);
  }
  if (text.includes(e.noteDigits)) found.push('note digits');
  return found;
}

describe('redaction property', () => {
  it('01:16.5 any made-up row or geocoder response, once redacted, passes the check and holds no original street word, coordinate, ZIP, date or note digits', () => {
    fc.assert(
      fc.property(arbStreet, fc.boolean(), arbLake, arbExtras, (s, withNumber, coords, e) => {
        const row = madeUpRow(houseText(s, withNumber), coords, {
          zip_code: e.zip,
          public_sl_installation_or: e.publicDate,
          customer_sl_installation: e.customerDate,
          note: `Locid: ${e.noteDigits}`,
        });
        const out = redactNyRow(row);
        expect(isRedactedNyRow(out)).toBe(true);
        const text = JSON.stringify(out);
        expect(leaks(text, s, coords)).toEqual([]);
        expect(extraLeaks(text, e)).toEqual([]);
      }),
    );
    fc.assert(
      fc.property(arbStreet, arbLake, (s, coords) => {
        const out = redactNyGeocoder(madeUpGeocoder(houseText(s), coords[0], coords[1], s));
        expect(isRedactedNyGeocoder(out)).toBe(true);
        expect(leaks(JSON.stringify(out), s, coords)).toEqual([]);
      }),
    );
  });
});

describe('checkNyFixtures', () => {
  let dir = '';
  afterEach(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
    dir = '';
  });

  function write(rel: string, data: unknown): void {
    const full = join(dir, rel);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, JSON.stringify(data));
  }

  it('01:16.5 returns one problem for an unedited row and none for an edited row', () => {
    dir = mkdtempSync(join(tmpdir(), 'ny-redact-'));
    write('nylsl/unedited.json', [madeUpRow('12 OTHER ST')]);
    write('nylsl/edited.json', [redactNyRow(madeUpRow('12 OTHER ST'))]);
    const problems = checkNyFixtures(dir);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/^nylsl\/unedited\.json: /);
    expect(problems[0]).not.toContain('OTHER');
  });

  it('01:16.5 checks geocoder files named -ny- and no other geocoder file', () => {
    dir = mkdtempSync(join(tmpdir(), 'ny-redact-'));
    write('geocoder/unedited-ny-case.json', madeUpGeocoder('12 OTHER ST', LAKE[0], LAKE[1]));
    write('geocoder/edited-ny-case.json', redactNyGeocoder(madeUpGeocoder('12 OTHER ST', LAKE[0], LAKE[1])));
    write('geocoder/other-state.json', madeUpGeocoder('12 OTHER ST', LAKE[0], LAKE[1]));
    expect(checkNyFixtures(dir)).toEqual([expect.stringMatching(/^geocoder\/unedited-ny-case\.json: /)]);
  });

  it('01:16.5 finds no problem in a directory with no New York fixtures', () => {
    dir = mkdtempSync(join(tmpdir(), 'ny-redact-'));
    expect(checkNyFixtures(dir)).toEqual([]);
    expect(checkNyFixtures(join(dir, 'missing'))).toEqual([]);
  });
});
