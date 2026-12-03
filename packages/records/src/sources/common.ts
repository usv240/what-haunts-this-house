// Shared helpers for the source clients (design section 6).
import { type Budget, callWithBudget } from '../budget.ts';
import { type Clock, type HttpClient, NetworkError } from '../deps.ts';

export class HttpStatusError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`http ${status}`);
    this.name = 'HttpStatusError';
    this.status = status;
  }
}

/** A body that does not have the shape a source promises. Its message never holds a value. */
export class ParseError extends Error {
  constructor() {
    super('unexpected body');
    this.name = 'ParseError';
  }
}

export const isRetryable = (e: unknown): boolean =>
  e instanceof NetworkError || (e instanceof HttpStatusError && e.status >= 500);

export interface CallDeps {
  clock: Clock;
  http: HttpClient;
}

export type Got<T> = { ok: true; value: T; status: number } | { ok: false; kind: 'timeout' | 'error'; status?: number };

/** GET `url` inside the budget, check the status, and parse the body. */
export async function getParsed<T>(
  deps: CallDeps,
  url: string,
  budget: Budget,
  parse: (json: unknown) => T,
): Promise<Got<T>> {
  let status: number | undefined;
  const r = await callWithBudget(
    deps.clock,
    budget,
    async (signal) => {
      const res = await deps.http.get(url, { signal });
      status = res.status;
      if (res.status < 200 || res.status > 299) throw new HttpStatusError(res.status);
      return parse(res.json);
    },
    isRetryable,
  );
  if (r.ok) return { ok: true, value: r.value, status: status ?? 200 };
  return status === undefined ? { ok: false, kind: r.kind } : { ok: false, kind: r.kind, status };
}

export function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** The attributes of each feature in an ArcGIS query body. A body with `error` fails, whatever the status (01:3.3). */
export function arcgisFeatures(json: unknown): Record<string, unknown>[] {
  if (!isObject(json) || 'error' in json || !Array.isArray(json.features)) throw new ParseError();
  return json.features.map((f) => {
    if (!isObject(f) || !isObject(f.attributes)) throw new ParseError();
    return f.attributes;
  });
}

export function str(v: unknown): string | null {
  if (typeof v === 'string') return v;
  if (typeof v === 'number' && Number.isFinite(v)) return String(v);
  return null;
}

/** Builds a URL from a base and parameters, encoded with encodeURIComponent. */
export function withParams(base: string, params: Readonly<Record<string, string>>): `https://${string}` {
  const q = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return `${base}?${q}` as `https://${string}`;
}

/** The point-query parameters shared by the ArcGIS sources. */
export function pointParams(x: number, y: number, outFields: string, format = 'json'): Record<string, string> {
  return {
    geometry: `${x},${y}`,
    geometryType: 'esriGeometryPoint',
    inSR: '4326',
    spatialRel: 'esriSpatialRelIntersects',
    outFields,
    returnGeometry: 'false',
    f: format,
  };
}
