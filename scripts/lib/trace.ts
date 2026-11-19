// Hook trace: one line per hook run in .cache/kiro-hooks/trace.log (gitignored).
// A line holds the time, the hook, the input's top-level keys and what the script did. Never values.
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_TRACE = fileURLToPath(new URL('../../.cache/kiro-hooks/trace.log', import.meta.url));

const SAFE_KEY = /^[A-Za-z0-9_.-]{1,64}$/;

/** Top-level keys of the hook input, or a marker when it is empty or not a JSON object. Values are never read out. */
export function topLevelKeys(stdin: string): string {
  if (!stdin.trim()) return '(empty)';
  let payload: unknown;
  try {
    payload = JSON.parse(stdin);
  } catch {
    return '(not json)';
  }
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) return '(not an object)';
  const keys = Object.keys(payload).map((k) => (SAFE_KEY.test(k) ? k : '?'));
  return keys.length > 0 ? keys.join(',') : '(none)';
}

export function traceLine(hook: string, stdin: string, did: string, now: Date = new Date()): string {
  const plain = (s: string) => s.replace(/[\r\n\t]+/g, ' ').trim();
  return `${now.toISOString()}\thook=${plain(hook)}\tkeys=${topLevelKeys(stdin)}\tdid=${plain(did)}\n`;
}

/** Appends one line. A trace failure never changes what the hook does. */
export function trace(path: string | undefined, hook: string, stdin: string, did: string, now?: Date): void {
  if (!path) return;
  try {
    mkdirSync(dirname(path), { recursive: true });
    appendFileSync(path, traceLine(hook, stdin, did, now), 'utf8');
  } catch {
    // Ignore: the trace is a debugging aid only.
  }
}
