// The house critic's screenshots (spec 05 requirement 4): the live page at 390 and 1440 px, in the light and night
// themes, after the Perdido sample. It runs scripts/visual-check.ts against the live URL, so the same overlap, axe and
// motion checks run, then keeps the four screenshots the critic scores. The samples make no network call.
//   node scripts/house-shots.ts [--url <https url>]
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { trace, DEFAULT_TRACE } from './lib/trace.ts';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const LIVE = 'https://usv240.github.io/what-haunts-this-house/';
export const OUT = join(ROOT, '.cache', 'house-shots');
/** visual-check names: <theme>-<width>-sample-1.png is the Perdido sample. */
export const KEEP: ReadonlyArray<readonly [string, string]> = [
  ['day-390-sample-1.png', 'light-390.png'],
  ['day-1440-sample-1.png', 'light-1440.png'],
  ['night-390-sample-1.png', 'night-390.png'],
  ['night-1440-sample-1.png', 'night-1440.png'],
  ['day-1440-first.png', 'light-1440-first-screen.png'],
];

const i = process.argv.indexOf('--url');
const url = i >= 0 ? process.argv[i + 1]! : LIVE;
const tmp = mkdtempSync(join(tmpdir(), 'whth-shots-'));
const r = spawnSync(process.execPath, [join(ROOT, 'scripts', 'visual-check.ts'), '--url', url, '--shots', tmp], { encoding: 'utf8' });
mkdirSync(OUT, { recursive: true });
const kept: string[] = [];
for (const [from, to] of KEEP) {
  if (existsSync(join(tmp, from))) {
    copyFileSync(join(tmp, from), join(OUT, to));
    kept.push(to);
  }
}
rmSync(tmp, { recursive: true, force: true });
const tail = `${r.stdout}${r.stderr}`.trim().split('\n').slice(-2).join(' ');
trace(DEFAULT_TRACE, 'house-critic-start', '', `visual check exit ${r.status}; kept ${kept.length} screenshots`);
process.stdout.write(
  `House screenshots of ${url} at 390 and 1440 px, light and night, after the Perdido sample: ${kept.map((k) => `.cache/house-shots/${k}`).join(', ')}. ` +
    `The visual check on the live page exited ${r.status}: ${tail}\n`,
);
