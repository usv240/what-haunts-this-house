// The browser HTTP client (spec 01 design section 18): geocoder URLs by JSONP, the rest by fetch.
import { fetchHttpClient, GEOCODER_HOST, type HttpClient } from '@what-haunts/records';
import { type CallbackHost, jsonpGet, type ScriptHost } from './jsonp.ts';

export function browserHttpClient(opts: { doc: ScriptHost; win: CallbackHost; fetchImpl?: typeof fetch }): HttpClient {
  const viaFetch = fetchHttpClient(opts.fetchImpl ? { userAgent: null, fetchImpl: opts.fetchImpl } : { userAgent: null });
  return {
    get(url, init) {
      if (new URL(url).hostname === GEOCODER_HOST) return jsonpGet(url, init.signal, opts.doc, opts.win);
      return viaFetch.get(url, init);
    },
  };
}
