// Installation dates from the New York inventory (design section 7.3, 01:6.12).
// The inventory writes "0" when no date was recorded. "0" is never shown and never read as a year.

/** The text shown when the inventory holds "0", a blank or anything that is not a valid date. */
export const NO_DATE_RECORDED = 'no date recorded';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Returns `raw` unchanged when it is a valid YYYY-MM-DD calendar date, else "no date recorded". */
export function installDate(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return NO_DATE_RECORDED;
  const m = ISO_DATE.exec(raw);
  if (!m) return NO_DATE_RECORDED;
  const [year, month, day] = [Number(m[1]), Number(m[2]), Number(m[3])];
  // UTC round trip. setUTCFullYear keeps years below 100 as written, which Date.UTC would not.
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day);
  const same = d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
  return same ? raw : NO_DATE_RECORDED;
}
