// The three ways the page gets records (spec 02 design section 1).
import {
  claimsBody,
  type ClaimsFacts,
  type Clock,
  createRecordsService,
  type HttpClient,
  type LiveRecordsService,
  MemoryCache,
  NOT_RECORDED,
  NetworkError,
  realClock,
  type RecordBundle,
  type RecordsResponse,
  silentLogger,
} from '@what-haunts/records';
import { browserHttpClient } from './direct/http.ts';
import type { CallbackHost, ScriptHost } from './direct/jsonp.ts';

/** The page's view of the records service: a lookup, the claims and asking one source again (06:5.2). */
export type RecordsClient = LiveRecordsService;
export const MODE: 'direct' | 'server' = process.env.NEXT_PUBLIC_WHTH_MODE === 'direct' ? 'direct' : 'server';

let directService: LiveRecordsService | null = null;

/** The static site: the records service runs in the page, with a cache in the page's memory (01:18.4). */
export function directClient(): RecordsClient {
  if (directService) return directService;
  const http = browserHttpClient({ doc: document as unknown as ScriptHost, win: window as unknown as CallbackHost });
  directService = createRecordsService({ clock: realClock, http, logger: silentLogger, cache: new MemoryCache(realClock) });
  return directService;
}

async function postJson(path: string, body: string, signal?: AbortSignal): Promise<unknown> {
  const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: signal ?? null, credentials: 'omit' });
  const json: unknown = await res.json();
  if (res.status === 429 || res.status >= 400) {
    const message = typeof json === 'object' && json !== null && typeof (json as { message?: unknown }).message === 'string' ? (json as { message: string }).message : '';
    return { state: 'refused', message };
  }
  return json;
}

/**
 * The server version: the page posts to our own routes only (01:1.5, 01:1.6). The route sends no progress, so the
 * status rows go from reading to their final state when the bundle arrives. Asking one source again is a new lookup
 * of the matched address: the server's cache answers the sources that answered, and the failed one is asked again.
 */
export function routeClient(): RecordsClient {
  const lookup = async (address: string): Promise<RecordsResponse> => (await postJson('/api/records', JSON.stringify({ address }))) as RecordsResponse;
  return {
    lookup,
    retrySource: async (_source, previous: RecordBundle) => {
      const r = await lookup(previous.place.matchedAddress);
      return r.state === 'bundle' ? r.bundle : previous;
    },
    claims: async (zip5) => {
      const r = (await postJson('/api/claims', claimsBody(zip5))) as ClaimsFacts | { state: 'refused'; message: string };
      return r.state === 'refused' ? { state: 'failed', message: r.message } : r;
    },
  };
}

export function liveClient(): RecordsClient {
  return MODE === 'direct' ? directClient() : routeClient();
}

/** An HTTP client that answers only from recorded fixtures, by a matcher per source (02:2.3). */
export function fixtureHttp(
  routes: ReadonlyArray<readonly [(u: URL) => boolean, unknown]>,
  stage: { delayMs?: (i: number) => number; clock?: Clock } = {},
): HttpClient {
  return {
    async get(url, init) {
      const u = new URL(url);
      const at = routes.findIndex(([m]) => m(u));
      const hit = routes[at];
      // 06:5.3: a sample's replies can come back after a short delay, so the staged reveal plays offline.
      const ms = stage.delayMs && stage.clock ? stage.delayMs(at < 0 ? 0 : at) : 0;
      if (ms > 0 && stage.clock) await stage.clock.sleep(ms, init.signal);
      if (!hit) throw new NetworkError();
      return { status: 200, json: structuredClone(hit[1]) };
    },
  };
}

/** Marks the claims as not recorded for a sample that has no claims recording (02:2.5). */
export function markClaimsNotRecorded(r: RecordsResponse): RecordsResponse {
  if (r.state !== 'bundle') return r;
  const b = r.bundle;
  return {
    state: 'bundle',
    bundle: {
      ...b,
      claims: { state: 'skipped', message: NOT_RECORDED },
      messages: [...b.messages.filter((m) => !m.startsWith('The FEMA flood insurance claims')), NOT_RECORDED],
      checked: b.checked.map((c) => (c.source === 'claims' ? { ...c, result: 'skipped', line: NOT_RECORDED } : c)),
    },
  };
}
