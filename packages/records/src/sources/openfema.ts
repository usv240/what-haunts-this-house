// Sources 4 and 8: OpenFEMA disaster declarations (v2) and NFIP redacted claims (v3), with paging.
import type { Budget } from '../budget.ts';
import { PAGE_SIZE } from '../limits.ts';
import type { HttpsUrl } from '../types.ts';
import { type CallDeps, getParsed, isObject, ParseError, str, withParams } from './common.ts';

export const DISASTERS_BASE = 'https://www.fema.gov/api/open/v2/DisasterDeclarationsSummaries';
export const CLAIMS_BASE = 'https://www.fema.gov/api/open/v3/NfipClaims';
const DISASTER_SELECT = 'disasterNumber,declarationType,incidentType,declarationTitle,declarationDate,incidentBeginDate';

export interface Declaration {
  disasterNumber: number;
  declarationType: string | null;
  incidentType: string | null;
  declarationTitle: string | null;
  declarationDate: string | null;
  incidentBeginDate: string | null;
}

export interface Paged<T> {
  count: number;
  rows: T[];
  /** False when the budget ended before every page was read (01:5.7, 01:10.4). */
  complete: boolean;
}

function disasterFilter(state: string, countyFips: string): string {
  return `fipsStateCode eq '${state}' and fipsCountyCode eq '${countyFips.slice(2)}'`;
}

export function disastersUrl(state: string, countyFips: string, skip = 0): HttpsUrl {
  return withParams(DISASTERS_BASE, {
    $filter: disasterFilter(state, countyFips),
    $select: DISASTER_SELECT,
    $orderby: 'declarationDate desc',
    $count: 'true',
    $top: String(PAGE_SIZE),
    $skip: String(skip),
  });
}

/** The link shown in the source panel: every declaration for the county. */
export function disastersLink(state: string, countyFips: string): HttpsUrl {
  return withParams(DISASTERS_BASE, { $filter: disasterFilter(state, countyFips), $orderby: 'declarationDate desc' });
}

export function claimsUrl(zip5: string, skip = 0): HttpsUrl {
  return withParams(CLAIMS_BASE, {
    $filter: `reportedZipCode eq '${zip5}'`,
    $select: 'yearOfLoss',
    $top: String(PAGE_SIZE),
    $skip: String(skip),
    $count: 'true',
  });
}

export function claimsLink(zip5: string): HttpsUrl {
  return withParams(CLAIMS_BASE, { $filter: `reportedZipCode eq '${zip5}'`, $select: 'yearOfLoss' });
}

function page(json: unknown, entity: string): { count: number; rows: unknown[] } {
  if (!isObject(json) || !isObject(json.metadata) || !Array.isArray(json[entity])) throw new ParseError();
  const count = json.metadata.count;
  return { count: typeof count === 'number' && Number.isFinite(count) ? count : json[entity].length, rows: json[entity] };
}

export function parseDisasterPage(json: unknown): { count: number; rows: Declaration[] } {
  const p = page(json, 'DisasterDeclarationsSummaries');
  const rows = p.rows.map((r) => {
    if (!isObject(r) || typeof r.disasterNumber !== 'number') throw new ParseError();
    return {
      disasterNumber: r.disasterNumber,
      declarationType: str(r.declarationType),
      incidentType: str(r.incidentType),
      declarationTitle: str(r.declarationTitle),
      declarationDate: str(r.declarationDate),
      incidentBeginDate: str(r.incidentBeginDate),
    };
  });
  return { count: p.count, rows };
}

export function parseClaimsPage(json: unknown): { count: number; rows: number[] } {
  const p = page(json, 'NfipClaims');
  const rows: number[] = [];
  for (const r of p.rows) {
    if (!isObject(r)) throw new ParseError();
    if (typeof r.yearOfLoss === 'number' && Number.isInteger(r.yearOfLoss)) rows.push(r.yearOfLoss);
  }
  return { count: p.count, rows };
}

export type PagedGot<T> = { ok: true; value: Paged<T>; status: number } | { ok: false; kind: 'timeout' | 'error'; status?: number };

/**
 * Reads page 1, then more pages while a page is full and the budget lasts. A budget that ends between pages
 * gives the rows read so far with `complete: false`. A failure on page 1 is a failure.
 */
export async function readPages<T>(
  deps: CallDeps,
  budget: Budget,
  urlFor: (skip: number) => string,
  parsePage: (json: unknown) => { count: number; rows: T[] },
): Promise<PagedGot<T>> {
  const rows: T[] = [];
  let count = 0;
  let status = 200;
  for (let skip = 0; ; skip += PAGE_SIZE) {
    if (skip > 0 && deps.clock.now() >= budget.deadline) return { ok: true, value: { count, rows, complete: false }, status };
    const got = await getParsed(deps, urlFor(skip), budget, parsePage);
    if (!got.ok) {
      if (skip === 0) return got;
      return { ok: true, value: { count, rows, complete: false }, status };
    }
    status = got.status;
    if (skip === 0) count = got.value.count;
    rows.push(...got.value.rows);
    if (got.value.rows.length < PAGE_SIZE) return { ok: true, value: { count, rows, complete: true }, status };
  }
}
