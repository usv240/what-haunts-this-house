import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { FakeClock } from './fake-clock.ts';

const START = Date.UTC(2026, 10, 19, 12, 0, 0);

describe('FakeClock', () => {
  it('starts at the given time', () => {
    expect(new FakeClock(START).now()).toBe(START);
  });

  it('sleep resolves only once advance has passed its time', async () => {
    const clock = new FakeClock(START);
    let done = false;
    const p = clock.sleep(1_000).then(() => {
      done = true;
    });
    await clock.advance(999);
    expect(done).toBe(false);
    await clock.advance(1);
    await p;
    expect(done).toBe(true);
    expect(clock.now()).toBe(START + 1_000);
  });

  it('a sleep of zero or less resolves without advancing', async () => {
    const clock = new FakeClock(START);
    await clock.sleep(0);
    await clock.sleep(-5);
    expect(clock.now()).toBe(START);
  });

  it('fires timers in time order, and now() reads each timer time when it fires', async () => {
    const clock = new FakeClock(START);
    const seen: Array<[string, number]> = [];
    const mark = (name: string, ms: number) => clock.sleep(ms).then(() => seen.push([name, clock.now() - START]));
    const all = Promise.all([mark('c', 300), mark('a', 100), mark('b', 200)]);
    await clock.advance(1_000);
    await all;
    expect(seen).toEqual([
      ['a', 100],
      ['b', 200],
      ['c', 300],
    ]);
    expect(clock.now()).toBe(START + 1_000);
  });

  it('runs a sleep that a fired timer schedules within the same advance', async () => {
    const clock = new FakeClock(START);
    let at = -1;
    const p = clock
      .sleep(100)
      .then(() => clock.sleep(100))
      .then(() => {
        at = clock.now() - START;
      });
    await clock.advance(250);
    await p;
    expect(at).toBe(200);
  });

  it('an aborted sleep rejects with an AbortError and never fires', async () => {
    const clock = new FakeClock(START);
    const controller = new AbortController();
    const p = clock.sleep(1_000, controller.signal);
    controller.abort();
    await expect(p).rejects.toMatchObject({ name: 'AbortError' });
    await expect(clock.sleep(10, controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('runAll advances until no timer is left', async () => {
    const clock = new FakeClock(START);
    let fired = 0;
    void clock.sleep(5_000).then(() => fired++);
    void clock.sleep(20_000).then(() => fired++);
    await clock.runAll();
    expect(fired).toBe(2);
    expect(clock.now()).toBe(START + 20_000);
  });

  it('refuses to go back in time', async () => {
    const clock = new FakeClock(START);
    await expect(clock.advance(-1)).rejects.toThrow(RangeError);
  });

  it('for any sleeps and advances, now() never decreases and each sleep fires at its own time', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(fc.integer({ min: 0, max: 5_000 }), { minLength: 1, maxLength: 8 }),
        fc.array(fc.integer({ min: 0, max: 3_000 }), { minLength: 1, maxLength: 8 }),
        async (sleeps, steps) => {
          const clock = new FakeClock(START);
          const firedAt: number[] = [];
          sleeps.forEach((ms, i) => void clock.sleep(ms).then(() => (firedAt[i] = clock.now() - START)));
          let last = clock.now();
          for (const step of steps) {
            await clock.advance(step);
            expect(clock.now()).toBeGreaterThanOrEqual(last);
            last = clock.now();
          }
          await clock.runAll();
          sleeps.forEach((ms, i) => expect(firedAt[i]).toBe(Math.max(ms, 0)));
        },
      ),
      { numRuns: 50 },
    );
  });
});
