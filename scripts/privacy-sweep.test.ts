// Spec 05 task 5.1: the privacy warden's sweep (05:4.1). Synthetic values only.
import { describe, expect, it } from 'vitest';
import { report, sweepText } from './privacy-sweep.ts';

describe('privacy sweep', () => {
  it('05:4.1 a source file with a real-looking address, a ZIP code and date, a point, an IP and a key gives five findings', () => {
    const text = [
      'const a = "77 Maplewood Ln";',
      'const z = "zip 14202 lost 2019-05-01";',
      'const p = [42.93412, -78.87611];',
      'const ip = "8.8.4.4";',
      'const k = "AKIAABCDEFGHIJKLMNOP";',
    ].join('\n');
    const f = sweepText('packages/web/src/x.ts', text);
    expect(f.map((x) => x.kind)).toEqual(['address', 'zip-date', 'coordinates', 'ip', 'key']);
    expect(f.every((x) => x.expected === null)).toBe(true);
  });

  it('05:4.1 the test address, its tract, documentation IPs and the placeholder street are not findings', () => {
    const f = sweepText('README.md', '1300 Perdido St, tract 22071013400, from 198.51.100.7 and 203.0.113.9, 16 Example Ave');
    expect(f).toEqual([]);
  });

  it('05:4.1 a hit in a test file or a fixture is expected, with its rule', () => {
    const [t] = sweepText('packages/mcp/test/quasi.test.ts', 'from 8.8.4.4');
    expect(t!.expected).toMatch(/^detector and redactor tests/);
    const [g] = sweepText('packages/web/test/view.test.ts', 'tract 36029001402');
    expect(g!.expected).toMatch(/^tests: synthetic/);
    // The test ZIP code next to a year of loss is allowed outright, so it is not a hit at all.
    expect(sweepText('fixtures/claims/70112-page-1.json', '"reportedZipCode":"70112","dateOfLoss":"2005-08-29"')).toEqual([]);
  });

  it('06:2.9 research notes and spec 06 may hold Federal Register document numbers and ArcGIS item ids next to dates, and nothing else', () => {
    const [r] = sweepText('docs/research/judge-2.md', 'https://www.federalregister.gov/documents/2024/10/30/2024-23549/x');
    expect(r!.expected).toMatch(/^source notes/);
    const [a] = sweepText('docs/agent-runs/x.md', 'https://www.federalregister.gov/documents/2024/10/30/2024-23549/x');
    expect(a!.expected).toBeNull();
    const [o] = sweepText('packages/web/src/opening.ts', 'https://www.govinfo.gov/content/pkg/FR-2024-10-30/html/2024-23549.htm');
    expect(o!.expected).toMatch(/^the Federal Register URL/);
  });

  it('05:4.5 warden finding: a run id after "run," is not a tract, and a tract after other words still is', () => {
    expect(sweepText('docs/x.md', 'the first Pages run, 47059678610, deployed; CI runs 47056476660, 47058029816 and 47059678603')).toEqual([]);
    expect(sweepText('docs/x.md', 'the house is in tract 36029001402').map((f) => f.kind)).toEqual(['tract']);
  });

  it('05:4.5 warden finding: a test file may hold synthetic streets and documentation IPs, but not a real-looking address, key or email', () => {
    expect(sweepText('packages/x/test/a.test.ts', '16 OTHER AVE and 37-10 999 ST from 192.0.2.4').filter((f) => f.expected === null)).toEqual([]);
    const f = sweepText('packages/x/test/a.test.ts', 'const a = "77 Maplewood Ln"; const k = "AKIAZZZZZZZZZZZZZZZZ"; const e = "pat@example.net";');
    expect(f.filter((x) => x.expected === null).map((x) => x.kind)).toEqual(['address', 'key', 'email']);
    expect(sweepText('packages/mcp/test/quasi.test.ts', 'key AKIAABCDEFGHIJKLMNOP write to someone@example.org').filter((x) => x.expected === null)).toEqual([]);
  });

  it('05:4.5 warden finding: hand-written .mjs files get no pass; only bundled site code and the lock file do', () => {
    expect(sweepText('packages/web/next.config.mjs', 'const ip = "8.8.4.4";')[0]!.expected).toBeNull();
    expect(sweepText('packages/web/out/_next/static/chunks/a.js', 'v="8.8.4.4"')[0]!.expected).not.toBeNull();
  });

  it('05:4.5 warden finding: a fixture point is expected only when fixtures/README.md lists it', () => {
    expect(sweepText('fixtures/nfhl/a.json', '{"x": -78.858, "y": 42.936}').filter((f) => f.expected === null)).toEqual([]);
    expect(sweepText('fixtures/nfhl/a.json', '{"x": -78.87612, "y": 42.93411}').filter((f) => f.expected === null).map((f) => f.kind)).toEqual(['coordinates']);
  });

  it('H8 the report names the kind and the place of each finding, never its value', () => {
    const findings = sweepText('packages/web/src/x.ts', 'line\nconst ip = "8.8.4.4";');
    const r = report({ files: 1, site: 0, logLines: 3, findings, expected: [] });
    expect(r).toContain('FINDING packages/web/src/x.ts: ip at line 2, column 13, 7 characters');
    expect(r).toContain('3 log events');
    expect(r).not.toContain('8.8.4.4');
  });
});
