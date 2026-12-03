// Source 1: Census geocoder (data.md source 1, verified.md Part 1 and Part 4).
import { zip5Of } from '../normalize/address.ts';
import { scopeWordFor } from '../templates.ts';
import type { HttpsUrl, Place } from '../types.ts';
import { isObject, ParseError, str, withParams } from './common.ts';

export const GEOCODER_BASE = 'https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress';
export const GEOCODER_HOST = 'geocoding.geo.census.gov';

export function buildUrl(address: string): HttpsUrl {
  return withParams(GEOCODER_BASE, {
    address,
    benchmark: 'Public_AR_Current',
    vintage: 'Current_Current',
    layers: 'Census Tracts,Counties',
    format: 'json',
  });
}

export type GeocoderParsed = { kind: 'match'; place: Place } | { kind: 'no-match' };

export function parse(json: unknown): GeocoderParsed {
  if (!isObject(json) || !isObject(json.result) || !Array.isArray(json.result.addressMatches)) throw new ParseError();
  const m: unknown = json.result.addressMatches[0];
  if (m === undefined) return { kind: 'no-match' };
  if (!isObject(m) || !isObject(m.coordinates) || !isObject(m.geographies)) throw new ParseError();
  const matchedAddress = str(m.matchedAddress);
  const x = m.coordinates.x;
  const y = m.coordinates.y;
  const tracts = m.geographies['Census Tracts'];
  const tract: unknown = Array.isArray(tracts) ? tracts[0] : undefined;
  if (matchedAddress === null || typeof x !== 'number' || typeof y !== 'number' || !isObject(tract)) throw new ParseError();
  const geoid = str(tract.GEOID);
  const state = str(tract.STATE);
  const county = str(tract.COUNTY);
  if (geoid === null || state === null || county === null || !/^\d{11}$/.test(geoid)) throw new ParseError();
  if (!/^\d{2}$/.test(state) || !/^\d{3}$/.test(county)) throw new ParseError();
  const counties = m.geographies.Counties;
  const c0: unknown = Array.isArray(counties) ? counties[0] : undefined;
  const countyName = isObject(c0) ? str(c0.NAME) : null;
  const housePart = (matchedAddress.split(',')[0] ?? '').trim();
  const place: Place = {
    matchedAddress,
    housePart,
    zip5: zip5Of(matchedAddress),
    x,
    y,
    state,
    countyFips: `${state}${county}`,
    countyName,
    scopeWord: scopeWordFor(countyName),
    tract: geoid,
  };
  return { kind: 'match', place };
}
