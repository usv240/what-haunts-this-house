// Address normalization and inventory row matching (01:6.4, 01:2.6, design section 7.2).
// A row with a different house number is never a match of either kind (H3, P01.6).

/** Long spellings of street suffixes and directions, mapped to their short USPS forms. */
const SHORT_FORMS: ReadonlyMap<string, string> = new Map<string, string>([
  // Suffixes.
  ['ALLEY', 'ALY'],
  ['AVENUE', 'AVE'],
  ['AV', 'AVE'],
  ['AVEN', 'AVE'],
  ['AVN', 'AVE'],
  ['BOULEVARD', 'BLVD'],
  ['BOUL', 'BLVD'],
  ['CIRCLE', 'CIR'],
  ['COURT', 'CT'],
  ['CRESCENT', 'CRES'],
  ['DRIVE', 'DR'],
  ['DRV', 'DR'],
  ['EXPRESSWAY', 'EXPY'],
  ['HEIGHTS', 'HTS'],
  ['HIGHWAY', 'HWY'],
  ['LANE', 'LN'],
  ['PARKWAY', 'PKWY'],
  ['PKY', 'PKWY'],
  ['PLACE', 'PL'],
  ['PLAZA', 'PLZ'],
  ['ROAD', 'RD'],
  ['SQUARE', 'SQ'],
  ['STREET', 'ST'],
  ['STR', 'ST'],
  ['TERRACE', 'TER'],
  ['TERR', 'TER'],
  ['TRAIL', 'TRL'],
  // Directions.
  ['NORTH', 'N'],
  ['SOUTH', 'S'],
  ['EAST', 'E'],
  ['WEST', 'W'],
  ['NORTHEAST', 'NE'],
  ['NORTHWEST', 'NW'],
  ['SOUTHEAST', 'SE'],
  ['SOUTHWEST', 'SW'],
]);
Object.freeze(SHORT_FORMS);

/** A house number: digits, optionally with one letter ("12B") or a "-digits" part ("37-10"). */
const HOUSE_NUMBER = /^\d+(?:[A-Z]|-\d+)?$/;

/**
 * The glossary's "Address normalization": upper case, cut at the first ";", remove periods,
 * collapse spaces, and write suffixes and directions in their short USPS forms.
 */
export function normalizeForMatch(s: string): string {
  const cut = s.toUpperCase().split(';', 1)[0] ?? '';
  return cut
    .replace(/\./g, '')
    .split(/\s+/)
    .filter((t) => t !== '')
    .map((t) => SHORT_FORMS.get(t) ?? t)
    .join(' ');
}

/** Splits a house part into its house number, or null when it has none, and its street, both normalized. */
export function splitHousePart(s: string): { number: string | null; street: string } {
  const tokens = normalizeForMatch(s).split(' ').filter((t) => t !== '');
  const first = tokens[0];
  if (first !== undefined && tokens.length > 1 && HOUSE_NUMBER.test(first)) {
    return { number: first, street: tokens.slice(1).join(' ') };
  }
  return { number: null, street: tokens.join(' ') };
}

/**
 * How an inventory row's street_address matches the house part (01:6.4, H3):
 * "address" when both have the same house number and street, "street" when the row has no house number
 * and the same street, and "none" otherwise.
 */
export function matchKind(row: string, housePart: string): 'address' | 'street' | 'none' {
  const r = splitHousePart(row);
  const h = splitHousePart(housePart);
  if (r.street === '' || r.street !== h.street) return 'none';
  if (r.number === null) return 'street';
  if (h.number !== null && r.number === h.number) return 'address';
  return 'none';
}

/** ZIP5 from the matched address: its last comma-separated part when that is exactly five digits, else null (01:2.6). */
export function zip5Of(matchedAddress: string): string | null {
  const parts = matchedAddress.split(',');
  const last = (parts[parts.length - 1] ?? '').trim();
  return /^\d{5}$/.test(last) ? last : null;
}
