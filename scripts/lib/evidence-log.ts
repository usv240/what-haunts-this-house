// Append-only, hash-chained evidence log. The only code that writes .kiro/EVIDENCE.md.
import { createHash } from 'node:crypto';
import {
  appendFileSync,
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { dirname } from 'node:path';
import { redactAddresses } from './address.ts';

export const GENESIS = '0'.repeat(64);

export const HEADER =
  '# Evidence log\n\n' +
  'Append-only and hash-chained. Only scripts/evidence.ts writes this file, called by the ' +
  'spec task hook and the Vitest evidence reporter. Each hash is SHA-256 over the previous ' +
  'hash and the entry body. Check the chain with: npm run evidence:verify\n';

export const VIA = ['hook', 'reporter'] as const;
export type Via = (typeof VIA)[number];

export interface Entry {
  seq: number;
  at: string;
  via: Via;
  event: string;
  detail: string;
  prev: string;
  hash: string;
}

export interface NewEntry {
  via: Via;
  event: string;
  detail: string;
}

export type VerifyResult = { ok: true; entries: Entry[] } | { ok: false; error: string };

const MAX_DETAIL = 300;

/** One line of plain text: no newlines, no dashes the copy rules forbid, no emoji, no addresses. */
export function clean(text: string): string {
  const oneLine = text
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const redacted = redactAddresses(oneLine);
  return redacted.length > MAX_DETAIL ? redacted.slice(0, MAX_DETAIL - 3) + '...' : redacted;
}

function body(e: Omit<Entry, 'prev' | 'hash'>): string {
  return [String(e.seq), e.at, e.via, e.event, e.detail].join('\n');
}

export function hashEntry(prev: string, e: Omit<Entry, 'prev' | 'hash'>): string {
  return createHash('sha256').update(prev + '\n' + body(e), 'utf8').digest('hex');
}

export function renderEntry(e: Entry): string {
  return (
    `\n## ${e.seq}\n\n` +
    `- at: ${e.at}\n` +
    `- via: ${e.via}\n` +
    `- event: ${e.event}\n` +
    `- detail: ${e.detail}\n` +
    `- prev: ${e.prev}\n` +
    `- hash: ${e.hash}\n`
  );
}

const ENTRY_RE =
  /\n## (\d+)\n\n- at: (.*)\n- via: (.*)\n- event: (.*)\n- detail: (.*)\n- prev: ([0-9a-f]{64})\n- hash: ([0-9a-f]{64})\n/g;

/** Parses the log and checks every link. The file must be exactly HEADER plus rendered entries. */
export function verifyText(text: string): VerifyResult {
  if (!text.startsWith(HEADER)) return { ok: false, error: 'header missing or changed' };
  const entries: Entry[] = [];
  for (const m of text.slice(HEADER.length).matchAll(ENTRY_RE)) {
    const [, seq, at, via, event, detail, prev, hash] = m as unknown as string[];
    entries.push({ seq: Number(seq), at: at!, via: via as Via, event: event!, detail: detail!, prev: prev!, hash: hash! });
  }
  if (HEADER + entries.map(renderEntry).join('') !== text) {
    return { ok: false, error: 'file holds text outside well-formed entries' };
  }
  let prev = GENESIS;
  for (const [i, e] of entries.entries()) {
    if (e.seq !== i + 1) return { ok: false, error: `entry ${i + 1} has seq ${e.seq}` };
    if (!VIA.includes(e.via)) return { ok: false, error: `entry ${e.seq} has unknown via "${e.via}"` };
    if (e.prev !== prev) return { ok: false, error: `entry ${e.seq} does not link to entry ${i}` };
    if (hashEntry(prev, e) !== e.hash) return { ok: false, error: `entry ${e.seq} hash does not match its body` };
    prev = e.hash;
  }
  return { ok: true, entries };
}

export function verifyFile(path: string): VerifyResult {
  if (!existsSync(path)) return { ok: true, entries: [] };
  return verifyText(readFileSync(path, 'utf8'));
}

function sleep(ms: number): void {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function withLock<T>(path: string, fn: () => T): T {
  const lock = path + '.lock';
  for (let attempt = 0; ; attempt++) {
    try {
      closeSync(openSync(lock, 'wx'));
      break;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err;
      try {
        if (Date.now() - statSync(lock).mtimeMs > 10_000) unlinkSync(lock);
      } catch {
        // The lock went away between the checks; try again.
      }
      if (attempt >= 100) throw new Error('evidence log is locked');
      sleep(50);
    }
  }
  try {
    return fn();
  } finally {
    unlinkSync(lock);
  }
}

/** Appends one entry. Refuses when the existing chain does not verify. */
export function appendEntry(path: string, input: NewEntry, now: Date = new Date()): Entry {
  if (!VIA.includes(input.via)) throw new Error(`unknown via "${input.via}"`);
  mkdirSync(dirname(path), { recursive: true });
  return withLock(path, () => {
    const existing = verifyFile(path);
    if (!existing.ok) throw new Error(`evidence log does not verify: ${existing.error}`);
    const last = existing.entries[existing.entries.length - 1];
    const draft = {
      seq: (last?.seq ?? 0) + 1,
      at: now.toISOString(),
      via: input.via,
      event: clean(input.event) || 'event',
      detail: clean(input.detail) || 'none',
    };
    const prev = last?.hash ?? GENESIS;
    const entry: Entry = { ...draft, prev, hash: hashEntry(prev, draft) };
    if (!existsSync(path)) {
      writeFileSync(path, HEADER, { encoding: 'utf8', flag: 'wx' });
    }
    appendFileSync(path, renderEntry(entry), 'utf8');
    return entry;
  });
}
