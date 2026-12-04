// The privacy warden's sweep (spec 05 requirement 4): tracked files, the built static site and the function's log
// events, scanned for addresses, ZIP codes next to dates, coordinates, tract ids, IP addresses, keys and email addresses.
// It prints where each hit is (kind, file, line, column, length), never the value it found.
//
//   node scripts/privacy-sweep.ts                 sweep the repository and packages/web/out
//   node scripts/privacy-sweep.ts --logs          also the function's log events from the last 24 hours (AWS CLI)
//   node scripts/privacy-sweep.ts --summary       one line of counts, for the agent's SessionStart hook
//   node scripts/privacy-sweep.ts --stop-hook     run check:fixtures and evidence:verify, for the agent's Stop hook
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findQuasi, mask, type QuasiHit, type QuasiKind } from '../packages/mcp/src/quasi.ts';
import { DEFAULT_TRACE, trace } from './lib/trace.ts';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const LOG_GROUP = '/aws/lambda/what-haunts-this-house-routes';

/**
 * Values allowed anywhere: the test address's tract and point (data.md "Recorded fixtures may hold only the test
 * address"), the documentation IP ranges of RFC 5737, and loopback.
 */
export const ALLOWED_VALUES: readonly string[] = ['22071013400', '00000000000', '127.0.0.1', '0.0.0.0'];
/** Documentation ranges (RFC 5737) and private ranges (RFC 1918): neither can name a visitor on the internet. */
const DOC_IP = /^(?:192\.0\.2|198\.51\.100|203\.0\.113|10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}(?:\.\d{1,3})?$/;

/** The tests whose job is to catch or redact a quasi-identifier, so they must hold one. Named one by one (05:4.5). */
export const DETECTOR_TESTS = /^(?:packages\/mcp\/test\/|scripts\/privacy-sweep\.test\.ts$|scripts\/run-record\.test\.ts$|scripts\/check-fixture\.test\.ts$|scripts\/lib\/(?:address|ny-redact|trace)\.test\.ts$|packages\/records\/test\/(?:soql|address-match|records|capture-logger|honesty)\.test\.ts$|packages\/records\/test\/arbitraries\.ts$)/;

/** Points allowed anywhere: the test address point, and the public-land points fixtures/README.md lists. */
export const ALLOWED_POINTS: ReadonlyArray<readonly [number, number]> = [
  [-90.076573245247, 29.952439088887],
  ...listedPoints(),
];

function listedPoints(): Array<[number, number]> {
  const readme = join(ROOT, 'fixtures/README.md');
  if (!existsSync(readme)) return [];
  return [...readFileSync(readme, 'utf8').matchAll(/^- (-?\d+\.\d+), (-?\d+\.\d+):/gm)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
}

function isAllowedPoint(v: string): boolean {
  const nums = (v.match(/-?\d+\.\d+/g) ?? []).map(Number);
  if (nums.length < 2) return false;
  const [a, b] = [nums[0]!, nums[1]!];
  const near = (p: readonly [number, number], x: number, y: number) => Math.abs(p[0] - x) < 5e-4 && Math.abs(p[1] - y) < 5e-4;
  return ALLOWED_POINTS.some((p) => near(p, a, b) || near(p, b, a));
}

export interface Rule {
  path: RegExp;
  kinds: readonly QuasiKind[];
  why: string;
}

/** Where a kind of hit is expected, and why. Anything else is a finding. */
export const RULES: readonly Rule[] = [
  { path: /^fixtures\//, kinds: ['zip-date', 'tract'], why: 'recorded fixtures: dates and ids in the recorded replies for the test address and the listed public-land points' },
  { path: DETECTOR_TESTS, kinds: ['address', 'coordinates', 'zip-date', 'tract', 'ip', 'locid', 'key', 'email'], why: 'detector and redactor tests: synthetic values they must catch' },
  { path: /(^|\/)test\/|\.test\.tsx?$|^tests\//, kinds: ['coordinates', 'zip-date', 'tract', 'locid'], why: 'tests: synthetic points, dates and ids' },
  { path: /^scripts\/lib\/address\.ts$/, kinds: ['address'], why: 'the address matcher names the made-up streets it must take whole' },
  { path: /^scripts\/record-fixtures\.ts$/, kinds: ['coordinates', 'tract'], why: 'the recorder names the public-land points and the test tract' },
  { path: /^function log$/, kinds: ['tract'], why: 'data.md allows the tract and the county FIPS code in a log line' },
  { path: /^packages\/mcp\/src\/|^powers\/haunted-records\/|^scripts\/privacy-sweep\.ts$|^scripts\/run-record\.ts$/, kinds: ['locid', 'key'], why: 'the detectors name the patterns they refuse' },
  { path: /^\.kiro\/steering\/|^\.kiro\/specs\/|^docs\/|^README\.md$|^powers\/haunted-records\/dev\.kiro\//, kinds: ['locid'], why: 'rules that name the Locid field to ban it' },
  { path: /^docs\/sources\/verified\.md$/, kinds: ['coordinates', 'tract', 'zip-date'], why: 'the source checks with the test address point and tract' },
  { path: /^docs\/history-rewrite\.md$/, kinds: ['zip-date'], why: 'commit hashes and dates, no address' },
  { path: /^docs\/research\/|^\.kiro\/specs\/06-field-study-and-first-screen\//, kinds: ['zip-date'], why: 'source notes: Federal Register document numbers and ArcGIS item ids next to dates, no address' },
  { path: /^packages\/web\/src\/opening\.ts$|^packages\/web\/out\/[^/]+\.html$/, kinds: ['zip-date'], why: 'the Federal Register URL of the cited cost line, no address' },
  { path: /^\.kiro\/EVIDENCE\.md$/, kinds: ['zip-date', 'tract'], why: 'hashes and times in the evidence log' },
  { path: /^package-lock\.json$|^packages\/web\/out\/_next\//, kinds: ['ip', 'coordinates', 'zip-date', 'tract'], why: 'version numbers, hashes and bundled library code' },
];

export interface Finding {
  file: string;
  where: string;
  kind: QuasiKind;
  expected: string | null;
}

/** Street words of the synthetic streets the tests use (packages/records/test/arbitraries.ts STREET_CORE_WORDS). */
const SYNTHETIC_STREETS = new Set(['EXAMPLE', 'OTHER', 'EXAMPLETON', 'OTHERWOOD', 'EXAMPLEMOOR', 'OTHERBROOK', '999']);
/** Public buildings, not homes: Buffalo City Hall, used for the New York geocoder fixture (fixtures/README.md). */
const PUBLIC_BUILDINGS = ['65 NIAGARA SQ'];
/** ZIP codes that may sit next to a date: the test address's, the placeholder of edited rows, and 10000, the smallest ZIP fast-check draws (spec 05 task notes). */
const ALLOWED_ZIPS = ['70112', '00000', '10000'];

/**
 * The fixture check's matcher was made for JSON values, so in prose it also takes "01 row" or "8 in parallel once the
 * place". In the sweep an address is a finding only when every street word is capitalized, as an address is written.
 */
function looksLikeAddress(v: string): boolean {
  const words = v.replace(/\.$/, '').split(/\s+/).slice(1);
  if (words.length === 0 || !words.every((w) => /^[A-Z0-9]/.test(w))) return false;
  const upper = v.toUpperCase().replace(/\./g, '');
  if (PUBLIC_BUILDINGS.some((p) => upper.endsWith(p))) return false;
  if (/\b1300 PERDIDO ST$/.test(upper)) return false;
  const core = upper.split(/\s+/).slice(1, -1);
  return !(core.length > 0 && core.every((w) => SYNTHETIC_STREETS.has(w) || /^\d+$/.test(w)));
}

function allowedValue(text: string, hit: QuasiHit): boolean {
  const v = text.slice(hit.index, hit.index + hit.length);
  if (hit.kind === 'ip' && DOC_IP.test(v)) return true;
  if (hit.kind === 'address' && !looksLikeAddress(v)) return true;
  if (hit.kind === 'coordinates' && isAllowedPoint(v)) return true;
  // GitHub Actions run ids are 11 digits too.
  if (hit.kind === 'tract' && /(?:\bruns?\/?|\brun ids?|#)[,:]?\s*(?:\d{11}(?:,\s*|,?\s+and\s+))*$/i.test(text.slice(Math.max(0, hit.index - 120), hit.index))) return true;
  if (hit.kind === 'zip-date' && ALLOWED_ZIPS.some((z) => new RegExp(`(?<!\\d)${z}(?!\\d)`).test(v))) return true;
  if (hit.kind === 'locid' && /^\s*:?\s*"?0{5}/.test(text.slice(hit.index + hit.length, hit.index + hit.length + 10))) return true;
  return ALLOWED_VALUES.some((a) => v === a || v.includes(a));
}

/** Every hit in one file, each marked with the rule that expects it, or null for a finding. */
export function sweepText(file: string, text: string): Finding[] {
  const out: Finding[] = [];
  for (const hit of findQuasi(text, { allowTestAddresses: true })) {
    if (allowedValue(text, hit)) continue;
    const rule = RULES.find((r) => r.path.test(file) && r.kinds.includes(hit.kind));
    out.push({ file, where: mask(text, hit), kind: hit.kind, expected: rule ? rule.why : null });
  }
  return out;
}

const TEXT_EXT = /\.(ts|tsx|mts|js|mjs|cjs|json|md|txt|yml|yaml|html|css|svg|map|toml)$/i;

function walk(dir: string, root: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((e) => {
    const full = join(dir, e);
    return statSync(full).isDirectory() ? walk(full, root) : [relative(root, full).split(sep).join('/')];
  });
}

export function trackedFiles(root: string = ROOT): string[] {
  const out = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' });
  return out.split('\n').filter((f) => f && TEXT_EXT.test(f));
}

export function sweepFiles(files: readonly string[], root: string = ROOT): Finding[] {
  return files.flatMap((f) => {
    const full = join(root, f);
    if (!existsSync(full) || statSync(full).size > 5_000_000) return [];
    return sweepText(f, readFileSync(full, 'utf8'));
  });
}

/** The function's log messages from the last 24 hours, through the AWS CLI. Null when the CLI cannot read them. */
export function logEvents(): string | null {
  const r = spawnSync('aws', ['logs', 'filter-log-events', '--log-group-name', LOG_GROUP, '--start-time', String(Date.now() - 86_400_000), '--query', 'events[].message', '--output', 'json', '--region', 'us-east-1'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
}

/**
 * Log lines before the sweep: request ids (hex runs can hold 5 or 11 digits), the leading time of each line, and the
 * county FIPS code that data.md allows are taken out, so a hit left is about a value the code wrote.
 */
export function cleanLog(messages: readonly string[]): string {
  return messages
    .map((m) =>
      m
        .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[request id]')
        .replace(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z\s*/, '')
        .replace(/"countyFips":"\d{5}"/g, '"countyFips":"[county]"')
        .replace(/\s+$/, ''),
    )
    .join('\n');
}

export interface Report {
  files: number;
  site: number;
  logLines: number | null;
  findings: Finding[];
  expected: Finding[];
}

export function report(r: Report): string {
  const lines = [
    `Swept ${r.files} tracked files, ${r.site} files of the built site, and ${r.logLines === null ? 'no log events (the AWS CLI could not read them)' : `${r.logLines} log events from the last 24 hours`}.`,
    `Findings: ${r.findings.length}. Expected hits, each with its rule: ${r.expected.length}.`,
  ];
  for (const f of r.findings) lines.push(`FINDING ${f.file}: ${f.where}`);
  const byRule = new Map<string, number>();
  for (const e of r.expected) byRule.set(`${e.kind} in ${e.file.split('/').slice(0, 2).join('/')} (${e.expected})`, (byRule.get(`${e.kind} in ${e.file.split('/').slice(0, 2).join('/')} (${e.expected})`) ?? 0) + 1);
  for (const [k, n] of [...byRule].sort()) lines.push(`expected ${n}: ${k}`);
  return lines.join('\n');
}

export function run(opts: { logs: boolean }, root: string = ROOT): Report {
  const tracked = trackedFiles(root);
  const site = walk(join(root, 'packages/web/out'), root).filter((f) => TEXT_EXT.test(f));
  const all = [...sweepFiles(tracked, root), ...sweepFiles(site, root)];
  let logLines: number | null = null;
  if (opts.logs) {
    const raw = logEvents();
    if (raw !== null) {
      const messages = JSON.parse(raw || '[]') as string[];
      logLines = messages.length;
      all.push(...sweepText('function log', cleanLog(messages)));
    }
  }
  return { files: tracked.length, site: site.length, logLines, findings: all.filter((f) => f.expected === null), expected: all.filter((f) => f.expected !== null) };
}

/** The same commands as npm run check:fixtures and npm run evidence:verify, run with node directly. */
function check(args: string[]): { ok: boolean; tail: string } {
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' });
  return { ok: r.status === 0, tail: `${r.stdout}${r.stderr}`.trim().split('\n').slice(-1).join('') };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2);
  if (argv.includes('--stop-hook')) {
    const fx = check(['scripts/check-fixture.ts', '--all']);
    const ev = check(['scripts/evidence.ts', 'verify']);
    const sweep = run({ logs: false });
    const did = `check:fixtures ${fx.ok ? 'ok' : 'FAILED'}; evidence:verify ${ev.ok ? 'ok' : 'FAILED'}; sweep findings ${sweep.findings.length}`;
    trace(DEFAULT_TRACE, 'privacy-warden-stop', '', did);
    process.stdout.write(`privacy-warden stop hook: ${did}. ${fx.tail} ${ev.tail}\n`);
    // A finding is for the agent to explain in its report; a failed check is an error.
    process.exitCode = fx.ok && ev.ok ? 0 : 1;
  } else if (argv.includes('--summary')) {
    const r = run({ logs: false });
    trace(DEFAULT_TRACE, 'privacy-warden-start', '', `summary: ${r.findings.length} findings, ${r.expected.length} expected`);
    process.stdout.write(`Privacy sweep at session start: ${r.files} tracked files and ${r.site} built site files, ${r.findings.length} findings, ${r.expected.length} expected hits. Run node scripts/privacy-sweep.ts --logs for the full list with the function logs.\n`);
  } else {
    const r = run({ logs: argv.includes('--logs') });
    process.stdout.write(report(r) + '\n');
    process.exitCode = r.findings.length === 0 ? 0 : 1;
  }
}
