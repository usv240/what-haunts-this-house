// Quasi-identifiers: values that, alone or with another value, can point to one home (spec 05 design section 3).
// Used with no allow list by the MCP output guard, and with an allow list by scripts/privacy-sweep.ts.
// A hit holds where the value is and how long it is, never the value itself.
import { findAllAddresses, isAllowedAddress } from '../../../scripts/lib/address.ts';

export type QuasiKind = 'address' | 'zip-date' | 'coordinates' | 'tract' | 'ip' | 'locid' | 'key' | 'email';

export interface QuasiHit {
  kind: QuasiKind;
  index: number;
  length: number;
}

export interface QuasiOptions {
  /** Allow the test address and the placeholder street EXAMPLE (the sweep). The MCP guard allows no address. */
  allowTestAddresses?: boolean;
  /** Exact strings that are allowed wherever they appear, such as the Perdido point and tract in fixtures. */
  allowValues?: readonly string[];
}

const DATE = String.raw`(?:\d{4}-\d{2}-\d{2}|\d{1,2}/\d{1,2}/\d{4}|\d{4}-\d{2}(?!\d))`;
const ZIP = String.raw`(?<!\d)\d{5}(?:-\d{4})?(?!\d)`;
const ZIP_DATE = new RegExp(String.raw`${ZIP}[^\n]{0,40}?${DATE}|${DATE}[^\n]{0,40}?${ZIP}`, 'g');
const DECIMAL = String.raw`-?\d{1,3}\.\d{4,}`;
const COORDS = new RegExp(String.raw`(${DECIMAL})[^\d\n]{1,30}?(${DECIMAL})`, 'g');
const TRACT = /(?<![\d.])\d{11}(?![\d.])/g;
const IP = /(?<![\d.])(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?![\d.])/g;
const LOCID = /\blocid\b/gi;
const KEY = /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----|\bghp_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{20,}/g;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g;

function isLatLon(a: number, b: number): boolean {
  const lat = (v: number) => Math.abs(v) <= 90;
  const lon = (v: number) => Math.abs(v) <= 180;
  return (lat(a) && lon(b)) || (lon(a) && lat(b));
}

export function findQuasi(text: string, opts: QuasiOptions = {}): QuasiHit[] {
  const hits: QuasiHit[] = [];
  const allowed = (value: string) => (opts.allowValues ?? []).some((v) => v === value || value.includes(v));
  const push = (kind: QuasiKind, m: RegExpMatchArray) => {
    if (!allowed(m[0])) hits.push({ kind, index: m.index ?? 0, length: m[0].length });
  };
  for (const a of findAllAddresses(text)) {
    if (opts.allowTestAddresses && isAllowedAddress(a.text)) continue;
    if (!allowed(a.text)) hits.push({ kind: 'address', index: a.index, length: a.text.length });
  }
  for (const m of text.matchAll(ZIP_DATE)) push('zip-date', m);
  for (const m of text.matchAll(COORDS)) if (isLatLon(Number(m[1]), Number(m[2]))) push('coordinates', m);
  for (const m of text.matchAll(TRACT)) push('tract', m);
  for (const m of text.matchAll(IP)) push('ip', m);
  for (const m of text.matchAll(LOCID)) push('locid', m);
  for (const m of text.matchAll(KEY)) push('key', m);
  for (const m of text.matchAll(EMAIL)) push('email', m);
  return hits.sort((a, b) => a.index - b.index);
}

/** Where a hit is, for a report: kind, line, column and length. Never the value. */
export function mask(text: string, hit: QuasiHit): string {
  const before = text.slice(0, hit.index);
  const line = before.split('\n').length;
  const col = hit.index - before.lastIndexOf('\n');
  return `${hit.kind} at line ${line}, column ${col}, ${hit.length} characters`;
}
