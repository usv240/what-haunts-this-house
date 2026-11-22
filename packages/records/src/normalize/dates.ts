// Installation dates from the New York inventory (design section 7.3, 01:6.12).
// The inventory writes "0" when no date was recorded. "0" is never shown and never read as a year.

/** The text shown when the inventory holds "0", a blank or anything that is not a date in range. */
export const NO_DATE_RECORDED = 'no date recorded';

/** The earliest year shown. */
const MIN_YEAR = 1800;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MDY_DATE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const YEAR = /^\d{4}$/;

/** True when year, month and day name a real calendar day, checked with a UTC round trip. */
function isCalendarDay(year: number, month: number, day: number): boolean {
  // setUTCFullYear keeps years below 100 as written, which Date.UTC would not.
  const d = new Date(0);
  d.setUTCFullYear(year, month - 1, day);
  return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
}

/**
 * Reads a recorded installation date. After trimming: YYYY-MM-DD is returned as written,
 * M/D/YYYY as YYYY-MM-DD, and four digits as the year, each only for a real day and a year
 * from 1800 to `currentYear`. Anything else gives "no date recorded".
 */
export function installDate(raw: string | null | undefined, currentYear: number): string {
  if (typeof raw !== 'string') return NO_DATE_RECORDED;
  const text = raw.trim();
  const inRange = (year: number): boolean => year >= MIN_YEAR && year <= currentYear;

  const iso = ISO_DATE.exec(text);
  if (iso) {
    const [year, month, day] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
    return inRange(year) && isCalendarDay(year, month, day) ? text : NO_DATE_RECORDED;
  }

  const mdy = MDY_DATE.exec(text);
  if (mdy) {
    const [month, day, year] = [Number(mdy[1]), Number(mdy[2]), Number(mdy[3])];
    if (!inRange(year) || !isCalendarDay(year, month, day)) return NO_DATE_RECORDED;
    return `${mdy[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  if (YEAR.test(text)) return inRange(Number(text)) ? text : NO_DATE_RECORDED;

  return NO_DATE_RECORDED;
}
