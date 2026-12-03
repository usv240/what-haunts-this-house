// Finds US street addresses in text: a house number, up to four words, then a street suffix.
// Allowed in fixtures and logs: the brief's test address, and any house number on the made-up
// street EXAMPLE (for example 16 EXAMPLE AVE), which stands in for real New York inventory rows.

const SUFFIXES = [
  'ST', 'STREET', 'AVE', 'AV', 'AVENUE', 'RD', 'ROAD', 'BLVD', 'BOULEVARD', 'DR', 'DRIVE',
  'LN', 'LANE', 'CT', 'COURT', 'PL', 'PLACE', 'WAY', 'TER', 'TERRACE', 'PKWY', 'PARKWAY',
  'HWY', 'HIGHWAY', 'CIR', 'CIRCLE', 'SQ', 'SQUARE', 'TRL', 'TRAIL', 'PIKE', 'ALY', 'ALLEY',
  'LOOP', 'ROW', 'CRES', 'CRESCENT', 'PLZ', 'PLAZA', 'EXPY', 'TPKE', 'TURNPIKE', 'BROADWAY',
];

const SUFFIX_FULL: Record<string, string> = {
  STREET: 'ST', AVENUE: 'AVE', AV: 'AVE', ROAD: 'RD', BOULEVARD: 'BLVD', DRIVE: 'DR',
  LANE: 'LN', COURT: 'CT', PLACE: 'PL', TERRACE: 'TER', PARKWAY: 'PKWY', HIGHWAY: 'HWY',
  CIRCLE: 'CIR', SQUARE: 'SQ', TRAIL: 'TRL', ALLEY: 'ALY', CRESCENT: 'CRES', PLAZA: 'PLZ',
  TURNPIKE: 'TPKE',
};

export const ALLOWED_ADDRESSES: readonly string[] = ['1300 PERDIDO ST'];

/** The made-up street name that fixtures use in place of a real one. */
export const PLACEHOLDER_STREET = 'EXAMPLE';

function addressPattern(): RegExp {
  // Number such as 1300, 12B or 37-10, then 0 to 4 words separated by spaces, then a suffix.
  // Suffix words that follow at once are taken too, so a street named with a suffix word,
  // such as "1 Aly St" or "12 Court Way", is matched whole.
  const suffix = String.raw`(?:` + SUFFIXES.join('|') + String.raw`)\b\.?`;
  return new RegExp(
    String.raw`\b\d{1,6}[A-Za-z]?(?:-\d{1,5})?(?:\s+[A-Za-z0-9.'#&]+){0,4}?\s+` + suffix + String.raw`(?:\s+` + suffix + `)*`,
    'gi',
  );
}

export function normalizeAddress(raw: string): string {
  const words = raw.toUpperCase().replace(/\./g, '').trim().split(/\s+/);
  const last = words[words.length - 1] ?? '';
  words[words.length - 1] = SUFFIX_FULL[last] ?? last;
  return words.join(' ');
}

export function isAllowedAddress(raw: string): boolean {
  const normalized = normalizeAddress(raw);
  if (ALLOWED_ADDRESSES.includes(normalized)) return true;
  // "<number> EXAMPLE <suffix>": exactly the placeholder street name between the number and the suffix.
  const words = normalized.split(' ');
  return words.length === 3 && words[1] === PLACEHOLDER_STREET;
}

/** Street addresses in the text that are not on the allow list. */
export function findAddresses(text: string): string[] {
  const found: string[] = [];
  for (const m of text.matchAll(addressPattern())) {
    if (!isAllowedAddress(m[0])) found.push(m[0]);
  }
  return found;
}

/** Every street address in the text, allowed ones included, with where it is. */
export function findAllAddresses(text: string): Array<{ index: number; text: string }> {
  return [...text.matchAll(addressPattern())].map((m) => ({ index: m.index ?? 0, text: m[0] }));
}

export function redactAddresses(text: string): string {
  return text.replace(addressPattern(), (m) => (isAllowedAddress(m) ? m : '[address removed]'));
}
