// Source 5: New York State Lead Service Line Inventory, Socrata j63k-4n92 (data.md source 5).
import { matchKind, splitHousePart } from '../normalize/address.ts';
import { quoteLiteral } from '../soql.ts';
import { PAGE_SIZE } from '../limits.ts';
import type { HttpsUrl } from '../types.ts';
import { isObject, ParseError, str, withParams } from './common.ts';

export const NYLSL_BASE = 'https://health.data.ny.gov/resource/j63k-4n92.json';
export const NYLSL_METADATA = 'https://health.data.ny.gov/api/views/j63k-4n92.json';
export const NYLSL_DATASET = 'https://health.data.ny.gov/d/j63k-4n92';
/** verified.md Part 1: rowsUpdatedAt on Nov 18, 2026. Used when the metadata call fails (01:6.15). */
export const NYLSL_FALLBACK_UPDATED = '2026-10-06';

export const NYLSL_FIELDS = [
  'locality',
  'street_address',
  'zip_code',
  'current_public_side_sl',
  'customer_sl_material',
  'public_sl_installation_or',
  'customer_sl_installation',
  'sl_category',
  'building_type',
  'note',
] as const;
export type NylslField = (typeof NYLSL_FIELDS)[number];
export type NylslRow = Readonly<Record<NylslField, string | null>>;

/** The street name without its suffix, cut to A to Z, 0 to 9 and space (design section 6). */
export function streetCore(housePart: string): string {
  const { street } = splitHousePart(housePart);
  const words = street.split(' ').filter((w) => w !== '');
  const core = words.length > 1 ? words.slice(0, -1) : words;
  return core.join(' ').replace(/[^A-Z0-9 ]/g, '').trim();
}

export function nylslWhere(housePart: string, zip5: string): string {
  return `zip_code=${quoteLiteral(zip5)} AND upper(street_address) like ${quoteLiteral(`%${streetCore(housePart)}%`)}`;
}

export function nylslUrl(housePart: string, zip5: string): HttpsUrl {
  return withParams(NYLSL_BASE, { $where: nylslWhere(housePart, zip5), $select: NYLSL_FIELDS.join(','), $limit: String(PAGE_SIZE) });
}

/** The source link for the rows used: the dataset filtered to the ZIP and the recorded street address. */
export function nylslLink(zip5: string, streetAddress: string): HttpsUrl {
  return withParams(NYLSL_BASE, { $where: `zip_code=${quoteLiteral(zip5)} AND street_address=${quoteLiteral(streetAddress)}` });
}

export interface MatchedRow {
  row: NylslRow;
  match: 'address' | 'street';
}

/** Parses the rows and keeps only address-level and street-level matches in ZIP5 (01:6.4). */
export function parseNylsl(json: unknown, housePart: string, zip5: string): MatchedRow[] {
  if (!Array.isArray(json)) throw new ParseError();
  const out: MatchedRow[] = [];
  for (const r of json) {
    if (!isObject(r)) throw new ParseError();
    const row = Object.fromEntries(NYLSL_FIELDS.map((f) => [f, str(r[f])])) as NylslRow;
    if (row.zip_code !== zip5 || row.street_address === null) continue;
    const match = matchKind(row.street_address, housePart);
    if (match !== 'none') out.push({ row, match });
  }
  return out;
}

/** `rowsUpdatedAt` (seconds since the epoch) as YYYY-MM-DD. */
export function parseNylslMetadata(json: unknown): string {
  if (!isObject(json) || typeof json.rowsUpdatedAt !== 'number') throw new ParseError();
  return new Date(json.rowsUpdatedAt * 1000).toISOString().slice(0, 10);
}
