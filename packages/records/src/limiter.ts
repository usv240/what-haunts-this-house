// Rate limits (design section 10, requirement 17).
import type { Clock } from './deps.ts';
import { sha256Hex } from './sha256.ts';

/** The last X-Forwarded-For entry, trimmed, or "no-forwarded-for" (01:17.6). */
export function clientIp(headers: Readonly<Record<string, string | undefined>>): string {
  const key = Object.keys(headers).find((k) => k.toLowerCase() === 'x-forwarded-for');
  const raw = key === undefined ? undefined : headers[key];
  if (raw === undefined) return 'no-forwarded-for';
  const parts = raw.split(',');
  const last = (parts[parts.length - 1] ?? '').trim();
  return last === '' ? 'no-forwarded-for' : last;
}

/** Hex SHA-256 of the salt and the IP (01:17.8). */
export function clientKey(ip: string, salt: Uint8Array): string {
  const ipBytes = new TextEncoder().encode(ip);
  const both = new Uint8Array(salt.length + ipBytes.length);
  both.set(salt);
  both.set(ipBytes, salt.length);
  return sha256Hex(both);
}

export type Hit = { allowed: true } | { allowed: false; retryAfterSeconds: number };

/** Fixed windows: a window starts with the first request after the last one ended (01:17.5). */
export class FixedWindowLimiter {
  private readonly windows = new Map<string, { start: number; count: number }>();
  private readonly clock: Clock;
  private readonly limit: number;
  private readonly windowMs: number;

  constructor(clock: Clock, limit: number, windowMs: number) {
    this.clock = clock;
    this.limit = limit;
    this.windowMs = windowMs;
  }

  hit(key: string): Hit {
    const now = this.clock.now();
    for (const [k, w] of this.windows) if (now >= w.start + this.windowMs) this.windows.delete(k);
    let w = this.windows.get(key);
    if (!w) {
      w = { start: now, count: 0 };
      this.windows.set(key, w);
    }
    w.count++;
    if (w.count <= this.limit) return { allowed: true };
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((w.start + this.windowMs - now) / 1000)) };
  }

  /** For tests: the number of keys held. */
  size(): number {
    return this.windows.size;
  }
}
