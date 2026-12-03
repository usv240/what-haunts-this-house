// App helper (design section 9.4): waits at most APP_CLAIMS_WAIT_MS for the claims, then settles for good.
import { APP_CLAIMS_WAIT_MS } from '../limits.ts';
import { MESSAGES } from '../messages.ts';
import type { ClaimsFacts } from '../types.ts';

export function loadClaimsForLetter(
  post: (zip5: string, signal: AbortSignal) => Promise<ClaimsFacts>,
  clock: { sleep(ms: number, signal?: AbortSignal): Promise<void> },
  zip5: string,
): Promise<ClaimsFacts> {
  const request = new AbortController();
  const timer = new AbortController();
  const timedOut: ClaimsFacts = { state: 'failed', message: MESSAGES.claims.timeout };
  return new Promise<ClaimsFacts>((resolve) => {
    let done = false;
    const finish = (r: ClaimsFacts): void => {
      if (done) return;
      done = true;
      resolve(r);
    };
    clock.sleep(APP_CLAIMS_WAIT_MS, timer.signal).then(
      () => {
        request.abort();
        finish(timedOut);
      },
      () => {},
    );
    post(zip5, request.signal).then(
      (r) => {
        timer.abort();
        finish(r);
      },
      () => {
        timer.abort();
        finish({ state: 'failed', message: MESSAGES.claims.error });
      },
    );
  });
}

/** The POST body for the claims route (01:1.6). */
export function claimsBody(zip5: string): string {
  return JSON.stringify({ zip5 });
}
