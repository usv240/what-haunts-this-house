// New York redaction. No real New York house number, street or coordinates may reach the disk.
// The fixture recorder edits every New York inventory row and every New York geocoder response in
// memory with these functions, checks the result, and only then writes the file (design 15.2).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { findAddresses } from './address.ts';

export type NyRow = Record<string, unknown>;

/** The placeholder for a row or match with a house number. */
export const NY_ADDRESS = '16 EXAMPLE AVE';
/** The placeholder for a street-level row, which has no house number. */
export const NY_STREET = 'EXAMPLE AVE';

/**
 * The one point every New York fixture uses in place of real coordinates: a made-up point inside
 * Delaware Park, Buffalo, on the Meadow golf course (public park land, no building within 100 m), in Erie County.
 */
export const DELAWARE_PARK_POINT = { lon: -78.858, lat: 42.936 } as const;

/**
 * The inventory fields an edited row may hold: the ten data.md source 5 lists, plus state and location.
 * Every other field is dropped, because any column can be searched and can narrow a row down to one home.
 */
export const NY_KEPT_FIELDS = [
  'locality', 'street_address', 'zip_code', 'state', 'current_public_side_sl', 'customer_sl_material',
  'public_sl_installation_or', 'customer_sl_installation', 'sl_category', 'building_type', 'note', 'location',
] as const;
/** The placeholder ZIP: Buffalo City Hall's, a public building. */
export const NY_ZIP = '14202';
/** The placeholder for a recorded installation date, in the inventory's own YYYY-MM-DD form. */
export const NY_DATE = '1950-01-01';
/** The placeholder for a non-blank note, which can hold a utility location id. */
export const NY_NOTE = 'Locid: 00000';
const DATE_FIELDS = ['public_sl_installation_or', 'customer_sl_installation'] as const;
const KEPT = new Set<string>(NY_KEPT_FIELDS);

/** "0" or blank means no date was recorded (data.md source 5). */
const isNoDate = (v: unknown): boolean => typeof v === 'string' && (v.trim() === '' || v.trim() === '0');
const isBlank = (v: unknown): boolean => typeof v === 'string' && v.trim() === '';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Geocoder street parts that are blanked, because each can hold part of a real street name. */
const BLANK_COMPONENTS = ['preDirection', 'suffixDirection', 'preType', 'preQualifier', 'suffixQualifier'] as const;
/** The address range of the street segment narrows the place down, so it is replaced too. */
const RANGE_COMPONENTS = ['fromAddress', 'toAddress'] as const;
/** The TIGER line id names the street segment. */
const TIGER_PLACEHOLDER = '0';

function hasHouseNumber(street: unknown): boolean {
  return typeof street === 'string' && /^\d/.test(street.trim());
}

/** Replaces everything before the first comma with 16 EXAMPLE AVE and keeps the rest (city, state, ZIP). */
function replaceHousePart(text: string): string {
  const comma = text.indexOf(',');
  return comma < 0 ? NY_ADDRESS : NY_ADDRESS + text.slice(comma);
}

function startsWithPlaceholder(text: unknown): boolean {
  return typeof text === 'string' && (text === NY_ADDRESS || text.startsWith(`${NY_ADDRESS},`));
}

/**
 * Decimal numbers in the text that look like US coordinates (latitude 17 to 72, longitude -180 to -64)
 * and are not the Delaware Park point.
 */
function otherCoordinates(text: string): number[] {
  const found: number[] = [];
  for (const m of text.matchAll(/-?\d{1,3}\.\d{2,}/g)) {
    const v = Number(m[0]);
    const lat = v >= 17 && v <= 72;
    const lon = v >= -180 && v <= -64;
    if ((lat || lon) && v !== DELAWARE_PARK_POINT.lat && v !== DELAWARE_PARK_POINT.lon) found.push(v);
  }
  return found;
}

function holdsNoOtherAddressOrPoint(text: string): boolean {
  return findAddresses(text).length === 0 && otherCoordinates(text).length === 0;
}

/**
 * A copy of an inventory row with only the kept fields. The street, the point, the ZIP, every recorded
 * installation date and a non-blank note are replaced by placeholders. Other kept fields are unchanged.
 */
export function redactNyRow(row: NyRow): NyRow {
  const out: NyRow = {};
  for (const [k, v] of Object.entries(row)) if (KEPT.has(k)) out[k] = v;
  out.street_address = hasHouseNumber(row.street_address) ? NY_ADDRESS : NY_STREET;
  if (isObj(row.location)) {
    out.location = { ...row.location, coordinates: [DELAWARE_PARK_POINT.lon, DELAWARE_PARK_POINT.lat] };
  }
  if ('zip_code' in out) out.zip_code = NY_ZIP;
  for (const k of DATE_FIELDS) if (k in out && !isNoDate(out[k])) out[k] = NY_DATE;
  if ('note' in out && !isBlank(out.note)) out.note = NY_NOTE;
  return out;
}

/** Why an edited row fails, by field name and kind of problem only. Never a value. */
export function nyRowFieldProblems(row: Obj): string[] {
  const out: string[] = [];
  for (const k of Object.keys(row)) if (!KEPT.has(k)) out.push(`${k} is not a kept field`);
  if (row.street_address !== NY_ADDRESS && row.street_address !== NY_STREET) out.push('street_address is not the placeholder');
  if ('zip_code' in row && row.zip_code !== NY_ZIP) out.push('zip_code is not the placeholder');
  for (const k of DATE_FIELDS) {
    if (k in row && !isNoDate(row[k]) && row[k] !== NY_DATE) out.push(`${k} is not "0", blank or the placeholder`);
  }
  if ('note' in row && !isBlank(row.note) && row.note !== NY_NOTE) out.push('note is not blank or the placeholder');
  if ('location' in row) {
    const loc = row.location;
    const c = isObj(loc) && Array.isArray(loc.coordinates) ? (loc.coordinates as unknown[]) : undefined;
    if (!c || c.length !== 2 || c[0] !== DELAWARE_PARK_POINT.lon || c[1] !== DELAWARE_PARK_POINT.lat) {
      out.push('location is not the Delaware Park point');
    }
  }
  return out;
}

/** A copy of a geocoder response with every match moved to 16 EXAMPLE AVE at the Delaware Park point. ZIP, tract and county are kept. */
export function redactNyGeocoder<T>(response: T): T {
  const out = structuredClone(response);
  const result = isObj(out) && isObj(out.result) ? out.result : undefined;
  if (!result) return out;
  // The typed address is echoed back in result.input.
  if (isObj(result.input) && isObj(result.input.address) && typeof result.input.address.address === 'string') {
    result.input.address.address = replaceHousePart(result.input.address.address);
  }
  const matches = Array.isArray(result.addressMatches) ? result.addressMatches : [];
  for (const m of matches) {
    if (!isObj(m)) continue;
    if (typeof m.matchedAddress === 'string') m.matchedAddress = replaceHousePart(m.matchedAddress);
    m.coordinates = { ...(isObj(m.coordinates) ? m.coordinates : {}), x: DELAWARE_PARK_POINT.lon, y: DELAWARE_PARK_POINT.lat };
    if (isObj(m.addressComponents)) {
      const c = m.addressComponents;
      c.streetName = 'EXAMPLE';
      c.suffixType = 'AVE';
      for (const k of BLANK_COMPONENTS) if (k in c) c[k] = '';
      for (const k of RANGE_COMPONENTS) if (k in c) c[k] = '16';
    }
    if (isObj(m.tigerLine) && 'tigerLineId' in m.tigerLine) m.tigerLine.tigerLineId = TIGER_PLACEHOLDER;
  }
  return out;
}

/**
 * True only for an edited inventory row: kept fields only, the placeholder street, ZIP, dates and note,
 * the Delaware Park point, and no other street address or coordinates anywhere.
 */
export function isRedactedNyRow(row: unknown): boolean {
  if (!isObj(row)) return false;
  if (nyRowFieldProblems(row).length > 0) return false;
  return holdsNoOtherAddressOrPoint(JSON.stringify(row));
}

/** True only for an edited geocoder response that holds no other street address and no other coordinates. */
export function isRedactedNyGeocoder(response: unknown): boolean {
  if (!isObj(response) || !isObj(response.result)) return false;
  const result = response.result;
  if (isObj(result.input) && isObj(result.input.address) && 'address' in result.input.address) {
    if (!startsWithPlaceholder(result.input.address.address)) return false;
  }
  const matches = result.addressMatches;
  if (matches !== undefined && !Array.isArray(matches)) return false;
  for (const m of matches ?? []) {
    if (!isObj(m) || !startsWithPlaceholder(m.matchedAddress)) return false;
    const xy = m.coordinates;
    if (!isObj(xy) || xy.x !== DELAWARE_PARK_POINT.lon || xy.y !== DELAWARE_PARK_POINT.lat) return false;
    const c = m.addressComponents;
    if (c !== undefined) {
      if (!isObj(c) || c.streetName !== 'EXAMPLE' || c.suffixType !== 'AVE') return false;
      if (BLANK_COMPONENTS.some((k) => k in c && c[k] !== '')) return false;
      if (RANGE_COMPONENTS.some((k) => k in c && c[k] !== '16')) return false;
    }
    if (m.tigerLine !== undefined) {
      if (!isObj(m.tigerLine) || ('tigerLineId' in m.tigerLine && m.tigerLine.tigerLineId !== TIGER_PLACEHOLDER)) return false;
    }
  }
  if (findAddresses(JSON.stringify(response)).length > 0) return false;
  // Tract and county centroids in geographies are kept, so they are left out of the coordinate scan.
  const withoutGeographies = JSON.stringify(response, (key, value) => (key === 'geographies' ? undefined : value));
  return otherCoordinates(withoutGeographies).length === 0;
}

function jsonFiles(dir: string, match: (name: string) => boolean): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => !name.startsWith('.') && name.toLowerCase().endsWith('.json') && match(name))
    .filter((name) => statSync(join(dir, name)).isFile())
    .sort();
}

/** An inventory file passes when every row in it is edited and the file holds no other address or point. */
function nylslFilePasses(data: unknown, text: string): boolean {
  const items = Array.isArray(data) ? data : [data];
  for (const item of items) {
    if (isObj(item) && ('street_address' in item || 'location' in item)) {
      if (!isRedactedNyRow(item)) return false;
    }
  }
  return holdsNoOtherAddressOrPoint(text);
}

/**
 * Problems for every nylsl/*.json and geocoder/*-ny-*.json file under dir that is not edited.
 * A problem names the file only, never the address or the coordinates it holds.
 */
export function checkNyFixtures(dir: string): string[] {
  const problems: string[] = [];
  const cases: [string, (name: string) => boolean, (data: unknown, text: string) => boolean][] = [
    ['nylsl', () => true, nylslFilePasses],
    ['geocoder', (name) => name.toLowerCase().includes('-ny-'), (data) => isRedactedNyGeocoder(data)],
  ];
  for (const [sub, match, passes] of cases) {
    for (const name of jsonFiles(join(dir, sub), match)) {
      const rel = `${sub}/${name}`;
      const text = readFileSync(join(dir, sub, name), 'utf8');
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        problems.push(`${rel}: does not parse as JSON`);
        continue;
      }
      if (!passes(data, text)) {
        problems.push(`${rel}: not edited for New York (a street address or coordinates other than the placeholders)`);
      }
    }
  }
  return problems;
}
