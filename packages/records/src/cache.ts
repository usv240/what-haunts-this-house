// The 24-hour in-memory cache and the in-flight map for source 8 (design section 9).
import type { Clock } from './deps.ts';
import { CACHE_MAX_ENTRIES, CACHE_TTL_MS } from './limits.ts';
import { sha256Text } from './sha256.ts';
import type { SourceId, SourceResult } from './types.ts';

interface Entry {
  value: unknown;
  fetchedAt: number;
}

interface InFlight {
  promise: Promise<SourceResult<unknown>>;
  startedAt: number;
}

export class MemoryCache {
  private readonly entries = new Map<string, Entry>();
  private readonly inFlight = new Map<string, InFlight>();
  private readonly clock: Clock;
  private readonly maxEntries: number;
  private readonly ttlMs: number;

  constructor(clock: Clock, maxEntries: number = CACHE_MAX_ENTRIES, ttlMs: number = CACHE_TTL_MS) {
    this.clock = clock;
    this.maxEntries = maxEntries;
    this.ttlMs = ttlMs;
  }

  /** Hex SHA-256 of the source and parts, joined by U+0000. Only the hash is ever stored (01:12.3). */
  static key(source: SourceId | 'nearby', ...parts: string[]): string {
    return sha256Text([source, ...parts].join('\u0000'));
  }

  size(): number {
    return this.entries.size;
  }

  capacity(): number {
    return this.maxEntries;
  }

  private dropExpired(): void {
    const now = this.clock.now();
    for (const [key, entry] of this.entries) {
      if (now - entry.fetchedAt >= this.ttlMs) this.entries.delete(key);
    }
  }

  get<T>(key: string): { value: T; fetchedAt: number } | undefined {
    this.dropExpired();
    const entry = this.entries.get(key);
    return entry ? { value: entry.value as T, fetchedAt: entry.fetchedAt } : undefined;
  }

  set<T>(key: string, value: T, fetchedAt: number): void {
    this.dropExpired();
    this.entries.delete(key);
    while (this.entries.size >= this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
    this.entries.set(key, { value, fetchedAt });
  }

  /**
   * A cache hit is returned at once as `settled`. A running call younger than `budgetMs` is joined. An older one
   * is treated as dead and a new call starts. An answered result is cached when it settles (01:10.8, 01:12.4).
   */
  getOrStart<T>(
    key: string,
    start: () => Promise<SourceResult<T>>,
    budgetMs: number,
  ): { settled: SourceResult<T> | undefined; promise: Promise<SourceResult<T>> } {
    const hit = this.get<SourceResult<T>>(key);
    if (hit) return { settled: hit.value, promise: Promise.resolve(hit.value) };
    const now = this.clock.now();
    const running = this.inFlight.get(key);
    if (running && now - running.startedAt < budgetMs) {
      return { settled: undefined, promise: running.promise as Promise<SourceResult<T>> };
    }
    const entry: InFlight = { promise: Promise.resolve(undefined as never), startedAt: now };
    const promise = start().then((result) => {
      if (this.inFlight.get(key) === entry) this.inFlight.delete(key);
      if (result.state === 'answered') this.set(key, result, this.clock.now());
      return result;
    });
    entry.promise = promise as Promise<SourceResult<unknown>>;
    this.inFlight.set(key, entry);
    return { settled: undefined, promise };
  }

  /** The settled result of a running or finished call, without waiting. */
  peek<T>(key: string): SourceResult<T> | undefined {
    return this.get<SourceResult<T>>(key)?.value;
  }
}
