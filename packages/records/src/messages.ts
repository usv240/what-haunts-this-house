// Every fixed message (requirement 13, 01:1.2, 01:17.3, 01:17.4; design section 12.3).
import type { FailureKind, ScopeWord, SourceId } from './types.ts';

export const ADDRESS_HELP = 'Please type a US street address, for example 1300 Perdido St, New Orleans, LA 70112.';
export const NOT_POST = 'Please use the address form.';
export const SERVER_ERROR = 'The records could not be read. Please try again.';
export const OTHERS_BELOW = 'The other records are below.';

export const NYLSL_OUTSIDE_NY = 'This app reads a lead service line inventory only for New York State addresses.';
export const NO_ZIP = 'The matched address has no ZIP code, so this record was not read.';
export const CLAIMS_PENDING = 'The FEMA flood insurance claims for this ZIP code are still loading.';
export const CONNECTICUT_DISASTERS =
  "FEMA's disaster list uses Connecticut's former counties, which do not match the Census planning regions, so this record was not read.";
/** 02:2.5, used only by the built-in samples. */
export const NOT_RECORDED = 'This sample has no recording for this source.';
/** 06:8.2: the flood map failed on both tries. "The other records are below." follows when another source answered. */
export const FLOOD_TWICE = 'The FEMA flood map did not answer, twice.';
/** 06:8.2: FEMA's own viewer, where the visitor can look the point up. */
export const FLOOD_VIEWER_LINK = 'https://msc.fema.gov/portal/search';
export const FLOOD_VIEWER_LABEL = 'FEMA Flood Map Service Center';

export type MessageKind = FailureKind | 'no data';

export const MESSAGES: Readonly<Record<SourceId, Readonly<Record<MessageKind, string>>>> = {
  geocoder: {
    timeout: 'The Census address service did not answer in time. No records were read. Please try again.',
    error: 'The Census address service sent an error. No records were read. Please try again.',
    'no data':
      'We could not find that address in the Census address list. Check the spelling, or add the city, state and ZIP code. No records were read.',
  },
  flood: {
    timeout: 'The FEMA flood map did not answer in time.',
    error: 'The FEMA flood map sent an error.',
    'no data': 'The FEMA flood map has no flood zone for this point.',
  },
  nri: {
    timeout: 'The FEMA National Risk Index did not answer in time.',
    error: 'The FEMA National Risk Index sent an error.',
    'no data': 'The FEMA National Risk Index has no ratings for this census tract.',
  },
  disasters: {
    timeout: 'The FEMA disaster declarations list did not answer in time.',
    error: 'The FEMA disaster declarations list sent an error.',
    'no data': 'FEMA lists no federal disaster declarations for this county.',
  },
  nylsl: {
    timeout: 'The New York lead service line inventory did not answer in time.',
    error: 'The New York lead service line inventory sent an error.',
    'no data': 'The New York lead service line inventory has no record for this address or its street.',
  },
  water: {
    timeout: 'The EPA water system map did not answer in time.',
    error: 'The EPA water system map sent an error.',
    'no data':
      'The EPA water system map shows no community water system at this point. The address may use a private well, or a system EPA has not mapped.',
  },
  radon: {
    timeout: 'The EPA radon zone map did not answer in time.',
    error: 'The EPA radon zone map sent an error.',
    'no data': 'The EPA radon zone map has no zone for this county.',
  },
  claims: {
    timeout: 'The FEMA flood insurance claims list did not answer in time.',
    error: 'The FEMA flood insurance claims list sent an error.',
    'no data': 'FEMA lists no flood insurance claims in this ZIP code.',
  },
};

/** 01:17.3 */
export function tooManyFromClient(seconds: number): string {
  return `Too many lookups from this connection. Please try again in ${seconds} seconds.`;
}
/** 01:17.4 */
export function tooManyOnInstance(seconds: number): string {
  return `This app has had too many lookups in the last minute. Please try again in ${seconds} seconds.`;
}

/**
 * The message for one source and kind (01:13.1), with the scope word in place of "this county" (01:13.6),
 * and "The other records are below." when another record source answered (01:13.5).
 */
export function messageFor(source: SourceId, kind: MessageKind, scopeWord: ScopeWord, othersAnswered = false): string {
  const base = MESSAGES[source][kind].replace('this county', scopeWord);
  return othersAnswered && kind !== 'no data' ? `${base} ${OTHERS_BELOW}` : base;
}
