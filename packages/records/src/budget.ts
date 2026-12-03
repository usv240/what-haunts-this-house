// Order, budgets and retries (design section 8).
import type { Clock } from './deps.ts';
import { RETRY_MIN_REMAINING_MS } from './limits.ts';

/** `deadline` is an absolute clock time in milliseconds. */
export interface Budget {
  perCallMs: number;
  deadline: number;
}

export type BudgetResult<T> = { ok: true; value: T } | { ok: false; kind: 'timeout' | 'error' };

const TIMED_OUT: unique symbol = Symbol('timeout');

/**
 * Runs `attempt` until `min(now + perCallMs, deadline)`. A slow attempt is aborted and gives "timeout".
 * A retryable failure with at least RETRY_MIN_REMAINING_MS left gets one more attempt against the same end.
 * There is never a third attempt (01:11.6).
 */
export async function callWithBudget<T>(
  clock: Clock,
  budget: Budget,
  attempt: (signal: AbortSignal) => Promise<T>,
  isRetryable: (e: unknown) => boolean,
): Promise<BudgetResult<T>> {
  const end = Math.min(clock.now() + budget.perCallMs, budget.deadline);
  for (let round = 0; round < 2; round++) {
    const left = end - clock.now();
    if (left <= 0) return { ok: false, kind: 'timeout' };
    const controller = new AbortController();
    const timer = new AbortController();
    const sleeping = clock.sleep(left, timer.signal).then(
      (): typeof TIMED_OUT => TIMED_OUT,
      () => undefined,
    );
    let outcome: { value: T } | { error: unknown } | typeof TIMED_OUT | undefined;
    try {
      outcome = await Promise.race([
        attempt(controller.signal).then(
          (value) => ({ value }),
          (error: unknown) => ({ error }),
        ),
        sleeping,
      ]);
    } finally {
      timer.abort();
    }
    if (outcome === TIMED_OUT || outcome === undefined) {
      controller.abort();
      return { ok: false, kind: 'timeout' };
    }
    if ('value' in outcome) return { ok: true, value: outcome.value };
    const canRetry = round === 0 && isRetryable(outcome.error) && end - clock.now() >= RETRY_MIN_REMAINING_MS;
    if (!canRetry) return { ok: false, kind: 'error' };
  }
  return { ok: false, kind: 'error' };
}
