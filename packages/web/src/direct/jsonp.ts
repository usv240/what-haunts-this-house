// The Census geocoder by JSONP (spec 01 design section 18, 01:18.3, P01.28).
// The geocoder sends no CORS header, but answers format=jsonp with the reply wrapped in a named callback.
import { abortError, type HttpResponse, NetworkError } from '@what-haunts/records';

export interface ScriptHost {
  createElement(tag: 'script'): { src: string; async: boolean; referrerPolicy: string; onerror: ((e: unknown) => void) | null; remove(): void };
  head: { appendChild(node: unknown): unknown };
}
export type CallbackHost = Record<string, unknown>;

function randomName(): string {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  return `whth_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

/** Rewrites a geocoder URL to the JSONP form with the given callback name. */
export function jsonpUrl(url: string, name: string): string {
  const u = new URL(url);
  u.searchParams.set('format', 'jsonp');
  u.searchParams.set('callback', name);
  return u.toString();
}

/**
 * Loads `url` as a script and resolves with the object the reply passes to its callback. Only a call to the
 * callback name made for this request, with an object, is accepted. On any outcome the tag is removed and the
 * callback is replaced by a no-op and then deleted, so a late reply does nothing.
 */
export function jsonpGet(url: string, signal: AbortSignal, doc: ScriptHost, win: CallbackHost, name: string = randomName()): Promise<HttpResponse> {
  return new Promise<HttpResponse>((resolve, reject) => {
    if (signal.aborted) {
      reject(abortError());
      return;
    }
    const script = doc.createElement('script');
    let settled = false;
    const cleanup = (): void => {
      settled = true;
      script.onerror = null;
      script.remove();
      win[name] = () => {};
      queueMicrotask(() => {
        delete win[name];
      });
      signal.removeEventListener('abort', onAbort);
    };
    const onAbort = (): void => {
      if (settled) return;
      cleanup();
      reject(abortError());
    };
    win[name] = (data: unknown) => {
      if (settled) return;
      cleanup();
      if (typeof data === 'object' && data !== null && !Array.isArray(data)) resolve({ status: 200, json: data });
      else reject(new NetworkError());
    };
    script.onerror = () => {
      if (settled) return;
      cleanup();
      reject(new NetworkError());
    };
    signal.addEventListener('abort', onAbort, { once: true });
    script.async = true;
    script.referrerPolicy = 'no-referrer';
    script.src = jsonpUrl(url, name);
    doc.head.appendChild(script);
  });
}
