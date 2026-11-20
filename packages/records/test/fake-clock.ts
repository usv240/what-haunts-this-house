// Fake clock for tests (design section 6.1). Time moves only when a test calls advance or runAll.
import { setImmediate as realSetImmediate } from 'node:timers';
import { abortError, type Clock } from '../src/deps.ts';

interface Timer {
  at: number;
  seq: number;
  resolve: () => void;
}

/** Lets every queued promise job run. setImmediate runs after the whole microtask queue drains. */
function flush(): Promise<void> {
  return new Promise((resolve) => realSetImmediate(resolve));
}

export class FakeClock implements Clock {
  private current: number;
  private timers: Timer[] = [];
  private seq = 0;

  constructor(startMs: number) {
    this.current = startMs;
  }

  now(): number {
    return this.current;
  }

  sleep(ms: number, signal?: AbortSignal): Promise<void> {
    if (signal?.aborted) return Promise.reject(abortError());
    if (ms <= 0) return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
      const timer: Timer = { at: this.current + ms, seq: this.seq++, resolve: () => resolve() };
      this.timers.push(timer);
      signal?.addEventListener(
        'abort',
        () => {
          this.timers = this.timers.filter((t) => t !== timer);
          reject(abortError());
        },
        { once: true },
      );
    });
  }

  /** Moves time forward by `ms`, firing due timers in time order and letting promise jobs run between them. */
  async advance(ms: number): Promise<void> {
    if (!(ms >= 0)) throw new RangeError('FakeClock cannot go back in time');
    const target = this.current + ms;
    await flush();
    for (;;) {
      const next = this.earliest();
      if (!next || next.at > target) break;
      this.timers = this.timers.filter((t) => t !== next);
      this.current = next.at;
      next.resolve();
      await flush();
    }
    this.current = target;
    await flush();
  }

  /** Advances until no timer is left. */
  async runAll(): Promise<void> {
    for (let guard = 0; guard < 100_000; guard++) {
      await flush();
      const next = this.earliest();
      if (!next) return;
      await this.advance(next.at - this.current);
    }
    throw new Error('FakeClock.runAll: timers keep being scheduled');
  }

  /** Number of timers waiting. */
  pending(): number {
    return this.timers.length;
  }

  private earliest(): Timer | undefined {
    let best: Timer | undefined;
    for (const t of this.timers) {
      if (!best || t.at < best.at || (t.at === best.at && t.seq < best.seq)) best = t;
    }
    return best;
  }
}
