// Source 9: lead service line counts within 250 meters of the address (spec 06 requirement 2, design section 2).
// Layers, fields, calls and results: docs/sources/verified.md Part 7. Counts only: never outFields, a row or geometry.
import { formatCount } from '../classify.ts';
import { cleanValue } from '../honesty.ts';
import { OTHERS_BELOW } from '../messages.ts';
import type { FailureKind, HttpsUrl, NearbyClass, NearbyResult, NearbySide, NearbySystem } from '../types.ts';
import { isObject, ParseError, withParams } from './common.ts';

export const NEARBY_DISTANCE_M = 250;
/** Under this many lines in all, no class count is shown (06:2.4, H10). */
export const NEARBY_FEW_BELOW = 10;
export const NEARBY_WITHIN = 'within 250 meters of this address';
export const NEARBY_FEW_LINE = 'Fewer than 10 service lines are listed within 250 meters of this address.';
export const NO_CLASS = 'no class recorded';

export interface NearbyField {
  field: string;
  side: 'System side' | 'Customer side' | null;
}

export interface CoveredSystem extends NearbySystem {
  fields: readonly NearbyField[];
  oidField: string;
  /** Population_Served_Count from EPA's boundaries layer, read Dec 3, 2026 (verified.md Part 7). */
  populationServed: number;
}

const one = (field: string): readonly NearbyField[] => [{ field, side: null }];
const two = (system: string, customer: string): readonly NearbyField[] => [
  { field: system, side: 'System side' },
  { field: customer, side: 'Customer side' },
];

/** The covered list, keyed by PWSID, in the order of design section 2. Every value is from verified.md Part 7. */
export const COVERED_SYSTEMS: readonly CoveredSystem[] = [
  {
    pwsid: 'PA1510001',
    name: 'Philadelphia Water Department',
    layer: 'https://services2.arcgis.com/POWz8dBwmjnei8fu/arcgis/rest/services/PWD_PFI/FeatureServer/0',
    fields: one('SLClass'),
    oidField: 'OBJECTID',
    lookupPage: 'https://water.phila.gov/service-line/',
    updated: 'layer last edited Nov 28, 2026',
    populationServed: 1_600_000,
  },
  {
    pwsid: 'TX0150018',
    name: 'San Antonio Water System',
    layer: 'https://utility.arcgis.com/usrsvcs/servers/ab122966be944210a6a06f8161ffb49c/rest/services/ServiceLine/ServiceLineInventory/FeatureServer/0',
    fields: two('sys_mat', 'cus_mat'),
    oidField: 'OBJECTID',
    lookupPage: 'https://experience.arcgis.com/experience/1204c39bf0234d54ad74e4a2ae4c4269/',
    updated: "updated June 2026, by the system's own update table",
    populationServed: 1_999_472,
  },
  {
    pwsid: 'TX0570004',
    name: 'Dallas Water Utilities',
    layer: 'https://services2.arcgis.com/rwnOSbfKSwyTBcwN/arcgis/rest/services/ServiceLine_viewing_270d198a2a4f44cdbc63b617e6c52ff2/FeatureServer/0',
    fields: one('bothsidesstatus'),
    oidField: 'OBJECTID',
    lookupPage: 'https://dallascityhall.com/departments/waterutilities/Pages/Lead-and-Copper-.aspx',
    updated: 'layer last edited Dec 2, 2026',
    populationServed: 1_356_479,
  },
  {
    pwsid: 'CO0116001',
    name: 'Denver Water',
    layer: 'https://services.arcgis.com/czCXlxn6hYtK4vdg/arcgis/rest/services/LRP_Inventory_LCRR_DEMO/FeatureServer/0',
    fields: one('lsli_final_lead_cat'),
    oidField: 'OBJECTID',
    lookupPage: 'https://experience.arcgis.com/experience/26531bf694514f75806ab04f2d236647',
    updated: 'layer last edited Nov 10, 2026',
    populationServed: 1_287_000,
  },
  {
    pwsid: 'MI0001800',
    name: 'Detroit Water and Sewerage Department',
    layer: 'https://utility.arcgis.com/usrsvcs/servers/785ae3fe403c46e48434c9f3108f9c10/rest/services/Service_Lines_Public/FeatureServer/0',
    fields: one('FEDERALCLASSIFICATION'),
    oidField: 'OBJECTID',
    lookupPage: 'https://experience.arcgis.com/experience/bad3aa3323f94e4daa11f2a7f9ebfe4c',
    updated: 'service item modified Mar 11, 2026',
    populationServed: 633_218,
  },
  {
    pwsid: 'DC0000002',
    name: 'DC Water',
    layer: 'https://geo.dcwater.com/arcgis/rest/services/Public/WaterServiceInfo_LPRAP/MapServer/1',
    fields: one('Display_Category'),
    oidField: 'OBJECTID',
    lookupPage: 'https://www.dcwater.com/resources/open-data-portal/service-line-materials-dashboard',
    updated: 'web map item modified Oct 2, 2026',
    populationServed: 632_323,
  },
  {
    pwsid: 'PA5020038',
    name: 'Pittsburgh Water',
    layer: 'https://services5.arcgis.com/jAsbh6V9IpseXByp/arcgis/rest/services/PGH2O_Water_Service_Line_Material/FeatureServer/0',
    fields: two('FinalReportedMaterialPublic', 'FinalReportedMaterialPrivate'),
    oidField: 'OBJECTID',
    lookupPage: 'https://www.pgh2o.com/your-water/community-lead-response',
    updated: 'layer last edited Oct 29, 2026',
    populationServed: 520_000,
  },
];

/** 8,028,492, the sum of the seven systems' Population_Served_Count (verified.md Part 7). */
export const COVERED_POPULATION = COVERED_SYSTEMS.reduce((n, s) => n + s.populationServed, 0);

export function coveredSystem(pwsid: string | null): CoveredSystem | undefined {
  return pwsid === null ? undefined : COVERED_SYSTEMS.find((s) => s.pwsid === pwsid);
}

export function systemInfo(s: CoveredSystem): NearbySystem {
  return { pwsid: s.pwsid, name: s.name, layer: s.layer, lookupPage: s.lookupPage, updated: s.updated };
}

/** The statistics call of verified.md Part 7: a count of the OID field grouped by one class field, at 250 meters. */
export function nearbyUrl(s: CoveredSystem, field: string, x: number, y: number): HttpsUrl {
  return withParams(`${s.layer}/query`, {
    where: '1=1',
    geometry: `${x},${y}`,
    geometryType: 'esriGeometryPoint',
    inSR: '4326',
    distance: String(NEARBY_DISTANCE_M),
    units: 'esriSRUnit_Meter',
    spatialRel: 'esriSpatialRelIntersects',
    outStatistics: JSON.stringify([{ statisticType: 'count', onStatisticField: s.oidField, outStatisticFieldName: 'n' }]),
    groupByFieldsForStatistics: field,
    returnGeometry: 'false',
    f: 'json',
  });
}

/**
 * The classes of one statistics reply. A body with `error`, a feature without attributes or a count that is not
 * a whole number fails. Labels lose control, format and emoji characters (copy.md); a blank label is NO_CLASS,
 * and classes that clean to the same label are added together.
 */
export function parseNearby(json: unknown, field: string): NearbyClass[] {
  if (!isObject(json) || 'error' in json || !Array.isArray(json.features)) throw new ParseError();
  const out = new Map<string, number>();
  for (const f of json.features) {
    if (!isObject(f) || !isObject(f.attributes)) throw new ParseError();
    const n = f.attributes.n;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) throw new ParseError();
    const raw = f.attributes[field];
    const label = typeof raw === 'string' || typeof raw === 'number' ? cleanValue(String(raw)).replace(/\s+/g, ' ').trim() : '';
    const key = label === '' ? NO_CLASS : label;
    out.set(key, (out.get(key) ?? 0) + n);
  }
  return [...out.entries()].map(([label, count]) => ({ label, count }));
}

/** Answered, or few when every side lists under 10 lines. A few result keeps no class count. */
export function buildNearby(s: CoveredSystem | NearbySystem, sides: NearbySide[], fetchedAt: string): NearbyResult {
  const system = 'fields' in s ? systemInfo(s) : s;
  const total = Math.max(0, ...sides.map((x) => x.total));
  if (total < NEARBY_FEW_BELOW) return { kind: 'few', system, total, fetchedAt, link: system.layer };
  return { kind: 'answered', system, sides, total, fetchedAt, link: system.layer };
}

/** The plain failure message for a covered system's layer (06:2.7, copy.md). */
export function nearbyMessage(name: string, kind: FailureKind): string {
  const what = kind === 'timeout' ? 'did not answer in time.' : 'sent an error.';
  return `The ${name} service line map ${what} ${OTHERS_BELOW}`;
}

/** The checked list's label for source 9. */
export function nearbyLabel(name: string): string {
  return `${name} service line inventory, counts within 250 meters`;
}

export type Quote = (label: string) => string;
const quoted: Quote = (label) => `"${label}"`;

const classList = (side: NearbySide, q: Quote): string => side.classes.map((c) => `${q(c.label)}: ${formatCount(c.count)}`).join(', ');
const noun = (n: number): string => (n === 1 ? 'service line' : 'service lines');

/** The first line of an answered result (H10). */
export function nearbyHeadLine(r: Extract<NearbyResult, { kind: 'answered' }>): string {
  const two = r.sides.some((s) => s.side !== null);
  const tail = two ? ', each with a class for the system side and one for the customer side' : ', by the class the system gives each line';
  return `The ${r.system.name} service line inventory lists ${formatCount(r.total)} ${noun(r.total)} ${NEARBY_WITHIN}${tail}.`;
}

export const NEARBY_NOT_OWN_LINE = 'These counts are for the area. They do not say what the line for this address is made of.';
export const NEARBY_LOOK_UP = "To find the record for this address, look it up on the water system's own service line page.";

/**
 * The page's lines for a result, in order (06:2.3 to 06:2.5, 06:2.7). Class labels go through `q`, so the
 * page's own wording can be checked apart from the record values (P06.2). Not-covered gives no lines.
 */
export function nearbyLines(r: NearbyResult, q: Quote = quoted): string[] {
  switch (r.kind) {
    case 'not-covered':
      return [];
    case 'failed':
    case 'timed-out':
      return [r.message, NEARBY_LOOK_UP];
    case 'few':
      return [NEARBY_FEW_LINE, NEARBY_LOOK_UP];
    case 'answered': {
      const sides = r.sides.map((s) => {
        const list = s.classes.length === 0 ? 'no class listed' : classList(s, q);
        return s.side === null ? `By class: ${list}.` : `${s.side}: ${list}. Total ${formatCount(s.total)}.`;
      });
      return [nearbyHeadLine(r), ...sides, NEARBY_NOT_OWN_LINE, NEARBY_LOOK_UP];
    }
  }
}

/** The checked row's line. */
export function nearbyCheckedLine(r: NearbyResult): string {
  if (r.kind === 'answered') return nearbyHeadLine(r);
  if (r.kind === 'few') return NEARBY_FEW_LINE;
  if (r.kind === 'failed' || r.kind === 'timed-out') return r.message;
  return '';
}

/** The letter fact for an answered or few result (06:2.6), or null. */
export function nearbyLetterLine(r: NearbyResult, q: Quote = quoted): string | null {
  if (r.kind === 'few') return NEARBY_FEW_LINE;
  if (r.kind !== 'answered') return null;
  const parts = r.sides.map((s) => `${s.side === null ? '' : `${s.side.toLowerCase()}, `}${s.classes.length === 0 ? 'no class listed' : classList(s, q)}`);
  return `The ${r.system.name} service line inventory lists ${formatCount(r.total)} ${noun(r.total)} ${NEARBY_WITHIN}: ${parts.join('; ')}. ${NEARBY_NOT_OWN_LINE}`;
}
