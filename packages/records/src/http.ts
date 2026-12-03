// HTTP clients and the real clock (design section 4). No node:* import, so the page can bundle this file.
import { abortError, type Clock, type HttpClient, NetworkError } from './deps.ts';

export const USER_AGENT = 'what-haunts-this-house/0.1 (+https://github.com/usv240/what-haunts-this-house)';

export const realClock: Clock = {
  now: () => Date.now(),
  sleep(ms, signal) {
    if (signal?.aborted) return Promise.reject(abortError());
    if (ms <= 0) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const t = setTimeout(resolve, ms);
      signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(t);
          reject(abortError());
        },
        { once: true },
      );
    });
  },
};

/**
 * GET with `fetch`. The server version sends the descriptive User-Agent (01:11.7). The browser version passes
 * `userAgent: null`, because a browser cannot set it, and sends no credentials and no referrer (01:18.3).
 * An error never holds the URL (01:16.3).
 */
export function fetchHttpClient(
  options: { userAgent: string | null; fetchImpl?: typeof fetch } = { userAgent: USER_AGENT },
): HttpClient {
  return {
    async get(url, init) {
      const f = options.fetchImpl ?? globalThis.fetch;
      let res: Response;
      try {
        res = await f(url, {
          method: 'GET',
          signal: init.signal,
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          headers: options.userAgent === null ? { Accept: 'application/json' } : { Accept: 'application/json', 'User-Agent': options.userAgent },
        });
      } catch (e) {
        if (init.signal.aborted) throw abortError();
        void e;
        throw new NetworkError();
      }
      let json: unknown;
      try {
        json = await res.json();
      } catch {
        if (init.signal.aborted) throw abortError();
        throw new NetworkError();
      }
      return { status: res.status, json };
    },
  };
}

export const silentLogger = { log(): void {} };
