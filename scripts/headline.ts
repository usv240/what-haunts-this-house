// Runs the headline query once and prints counts only (spec 04 task 3.1).
//   node scripts/headline.ts            print the totals
//   node scripts/headline.ts --record   also write fixtures/nylsl/grouped-categories.json (counts only, no address)
import { writeFileSync } from 'node:fs';
import { HEADLINE_URL, sumByCategory } from './lib/headline.ts';

const res = await fetch(HEADLINE_URL, { headers: { 'User-Agent': 'what-haunts-this-house/0.1 (+https://github.com/usv240/what-haunts-this-house)' } });
const rows: unknown = await res.json();
const meta = (await (await fetch('https://health.data.ny.gov/api/views/j63k-4n92.json')).json()) as { rowsUpdatedAt?: number };
if (process.argv.includes('--record')) {
  writeFileSync(new URL('../fixtures/nylsl/grouped-categories.json', import.meta.url), `${JSON.stringify(rows, null, 2)}\n`);
}
console.log(JSON.stringify({ status: res.status, groups: Array.isArray(rows) ? rows.length : -1, rowsUpdatedAt: meta.rowsUpdatedAt ? new Date(meta.rowsUpdatedAt * 1000).toISOString().slice(0, 10) : null, totals: sumByCategory(rows) }));
