// The headline number (spec 04 requirement 1): service lines by normalized category, from a grouped count.
import { type Category, normalizeCategory } from '../../packages/records/src/normalize/category.ts';

export const HEADLINE_QUERY = '$select=sl_category,count(*) as n&$group=sl_category&$limit=5000';
export const HEADLINE_URL = `https://health.data.ny.gov/resource/j63k-4n92.json?${HEADLINE_QUERY.replace(/ /g, '%20').replace(/\*/g, '%2A')}`;

export type Totals = Record<Category, number> & { total: number };

/** Sums a grouped reply, `[{ sl_category?, n }]`, by normalized category. A missing category is unknown. */
export function sumByCategory(rows: unknown): Totals {
  if (!Array.isArray(rows)) throw new Error('grouped reply is not an array');
  const out: Totals = { lead: 0, 'galvanized requiring replacement': 0, unknown: 0, 'non-lead': 0, 'no service': 0, total: 0 };
  for (const r of rows) {
    const row = r as { sl_category?: unknown; n?: unknown };
    const n = Number(row.n);
    if (!Number.isFinite(n)) throw new Error('count is not a number');
    out[normalizeCategory(typeof row.sl_category === 'string' ? row.sl_category : null)] += n;
    out.total += n;
  }
  return out;
}
