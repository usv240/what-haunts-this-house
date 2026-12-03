// Classification and template lines (design sections 12.1 and 12.2). Every line passes finalizeLine.
import type { Logger } from './deps.ts';
import { cleanValue, finalizeLine } from './honesty.ts';
import { MESSAGES } from './messages.ts';
import { type Category, normalizeCategory, SEVERITY } from './normalize/category.ts';
import { installDate } from './normalize/dates.ts';
import { type FloodFeature, HAZARDS, type NriRecord, type RadonFeature, type WaterFeature } from './sources/arcgis.ts';
import type { MatchedRow } from './sources/nylsl.ts';
import type { Declaration, Paged } from './sources/openfema.ts';
import type {
  DeclarationSummary,
  DisasterHistoryFact,
  Finding,
  HazardCode,
  HttpsUrl,
  NfipClaimsFact,
  QuietRoom,
  RecordFields,
  RecordSourceId,
  Scope,
  ScopeWord,
  WaterSystem,
  WaterSystemFact,
  WaterSystemUnknownFact,
  YearCount,
} from './types.ts';

export const FLOOD_INSURANCE_LINE =
  'A federally backed mortgage for a building in a special flood hazard area requires flood insurance.';
export const RADON_ADVICE = 'EPA advises testing every home for radon.';
export const HIGH_RATINGS: ReadonlySet<string> = new Set(['Very High', 'Relatively High']);

export interface Ctx {
  logger: Logger;
  fetchedAt: string;
  link: HttpsUrl;
  version?: string;
}

/** Thousands separators for counts above 999 (design section 12.2). */
export function formatCount(n: number): string {
  return n.toLocaleString('en-US');
}

const v = (s: string | null | undefined, missing = 'not recorded'): string => {
  const c = cleanValue(s ?? '').trim();
  return c === '' ? missing : c;
};

function item(ctx: Ctx, source: RecordSourceId, scope: Scope, id: string, line: string, record: RecordFields) {
  const base = {
    id,
    source,
    scope,
    line: finalizeLine(source, scope, line, record, ctx.logger),
    record,
    link: ctx.link,
    fetchedAt: ctx.fetchedAt,
  };
  return ctx.version === undefined ? base : { ...base, version: ctx.version };
}

// Source 2. ------------------------------------------------------------------------------------------

export interface FloodOut {
  finding: Finding | null;
  quiet: QuietRoom | null;
  floodInsuranceStatement: boolean;
}

export function classifyFlood(features: FloodFeature[], ctx: Ctx): FloodOut {
  if (features.length === 0) {
    const quiet: QuietRoom = { ...item(ctx, 'flood', 'point', 'flood-zone', MESSAGES.flood['no data'], { features: 0 }), kind: 'flood-zone' };
    return { finding: null, quiet, floodInsuranceStatement: false };
  }
  const pairs = [...new Set(features.map((f) => `${v(f.FLD_ZONE)} / ${v(f.ZONE_SUBTY, 'none')}`))];
  const sfha = features.find((f) => f.SFHA_TF === 'T');
  const shown = sfha ?? features[0]!;
  const zone = v(shown.FLD_ZONE);
  const subtype = cleanValue(shown.ZONE_SUBTY ?? '').trim();
  const record: RecordFields = {
    FLD_ZONE: shown.FLD_ZONE,
    ZONE_SUBTY: shown.ZONE_SUBTY,
    SFHA_TF: shown.SFHA_TF,
    DFIRM_ID: shown.DFIRM_ID,
    zones: pairs.join('; '),
  };
  const tail = subtype === '' ? '' : ` Zone subtype: ${subtype}.`;
  if (sfha) {
    const line = `The FEMA flood map puts this address in flood zone ${zone}, a special flood hazard area.${tail}`;
    const finding: Finding = { ...item(ctx, 'flood', 'point', 'flood-zone', line, record), kind: 'flood-zone' };
    return { finding, quiet: null, floodInsuranceStatement: true };
  }
  const line = `The FEMA flood map puts this address in flood zone ${zone}, outside the special flood hazard area.${tail}`;
  const quiet: QuietRoom = { ...item(ctx, 'flood', 'point', 'flood-zone', line, record), kind: 'flood-zone' };
  return { finding: null, quiet, floodInsuranceStatement: false };
}

// Source 3. ------------------------------------------------------------------------------------------

export function hazardName(code: HazardCode): string {
  return HAZARDS.find(([c]) => c === code)![1];
}

export function classifyHazards(nri: NriRecord, ctx: Ctx): { findings: Finding[]; quiet: QuietRoom[] } {
  const findings: Finding[] = [];
  const quiet: QuietRoom[] = [];
  const ver = v(nri.NRI_VER);
  for (const [code, name] of HAZARDS) {
    const raw = nri.ratings[code];
    const rating = v(raw, 'not recorded');
    const record: RecordFields = { hazard: code, name, rating: raw, NRI_VER: nri.NRI_VER, RISK_RATNG: nri.RISK_RATNG };
    if (raw !== null && HIGH_RATINGS.has(raw)) {
      const line = `The FEMA National Risk Index (${ver}) rates this census tract ${raw} for ${name.toLowerCase()}.`;
      findings.push({ ...item(ctx, 'nri', 'tract', `hazard:${code}`, line, record), kind: 'hazard', hazard: code });
    } else {
      const line = `The FEMA National Risk Index (${ver}) lists ${name.toLowerCase()} for this census tract as: ${rating}.`;
      quiet.push({ ...item(ctx, 'nri', 'tract', `hazard:${code}`, line, record), kind: 'hazard', hazard: code });
    }
  }
  const rank = (f: Finding): number => (f.record.rating === 'Very High' ? 0 : 1);
  findings.sort((a, b) => rank(a) - rank(b));
  return { findings, quiet };
}

// Source 4. ------------------------------------------------------------------------------------------

const isoDay = (s: string | null): string => (s !== null && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '');

export function distinctDeclarations(rows: Declaration[]): DeclarationSummary[] {
  const byNumber = new Map<number, DeclarationSummary>();
  for (const r of rows) {
    const d: DeclarationSummary = {
      disasterNumber: r.disasterNumber,
      incidentType: v(r.incidentType),
      title: v(r.declarationTitle),
      date: isoDay(r.declarationDate),
    };
    const seen = byNumber.get(r.disasterNumber);
    if (!seen || (d.date !== '' && (seen.date === '' || d.date < seen.date))) byNumber.set(r.disasterNumber, d);
  }
  return [...byNumber.values()].sort((a, b) => (a.date === b.date ? b.disasterNumber - a.disasterNumber : a.date < b.date ? 1 : -1));
}

export function classifyDisasters(
  paged: Paged<Declaration>,
  scopeWord: ScopeWord,
  ctx: Ctx,
): { quiet: QuietRoom; fact: DisasterHistoryFact | null } {
  const list = distinctDeclarations(paged.rows);
  if (list.length === 0) {
    const line = MESSAGES.disasters['no data'].replace('this county', scopeWord);
    return { quiet: { ...item(ctx, 'disasters', 'county', 'disaster-history', line, { count: 0 }), kind: 'disaster-history' }, fact: null };
  }
  const partial = !paged.complete;
  const n = list.length;
  const latest = list[0]!;
  const countText = `${partial ? 'at least ' : ''}${formatCount(n)}`;
  const noun = n === 1 && !partial ? 'federal disaster declaration' : 'federal disaster declarations';
  const byType = new Map<string, number>();
  for (const d of list) byType.set(d.incidentType, (byType.get(d.incidentType) ?? 0) + 1);
  const types = [...byType.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const record: Record<string, string | number | boolean | null> = {
    count: n,
    latestDate: latest.date,
    latestTitle: latest.title,
    latestNumber: latest.disasterNumber,
    partial,
  };
  for (const [t, c] of types) record[`type: ${t}`] = c;
  const latestPart = latest.date === '' ? ` The most recent was: ${latest.title}.` : ` The most recent was declared on ${latest.date}: ${latest.title}.`;
  const quietLine = `FEMA lists ${countText} ${noun} for ${scopeWord}.${latestPart}`;
  const factLine = `FEMA lists ${countText} ${noun} for ${scopeWord}: ${types.map(([t, c]) => `${formatCount(c)} ${t}`).join(', ')}.`;
  const quiet: QuietRoom = { ...item(ctx, 'disasters', 'county', 'disaster-history', quietLine, record), kind: 'disaster-history' };
  const fact: DisasterHistoryFact = {
    ...item(ctx, 'disasters', 'county', 'disaster-history-fact', factLine, record),
    kind: 'disaster-history',
    declarations: list,
  };
  if (partial) {
    quiet.partial = true;
    fact.partial = true;
  }
  return { quiet, fact };
}

// Source 5. ------------------------------------------------------------------------------------------

export interface ServiceLineOut {
  finding: Finding | null;
  quiet: QuietRoom | null;
  locality: string | null;
}

const RECORDED_WORD = new Set(['copper', 'plastic']);

export function classifyServiceLine(
  rows: MatchedRow[],
  ctx: Ctx & { currentYear: number; linkFor: (streetAddress: string) => HttpsUrl },
): ServiceLineOut {
  const address = rows.filter((r) => r.match === 'address');
  const used = address.length > 0 ? address : rows.filter((r) => r.match === 'street');
  if (used.length === 0) {
    const quiet: QuietRoom = { ...item(ctx, 'nylsl', 'address', 'service-line', MESSAGES.nylsl['no data'], { rows: 0 }), kind: 'service-line' };
    return { finding: null, quiet, locality: null };
  }
  const street = address.length === 0;
  const scope: Scope = street ? 'street' : 'address';
  const cats = used.map((r) => normalizeCategory(r.row.sl_category));
  const category: Category = SEVERITY.find((c) => cats.includes(c))!;
  const chosen = used[cats.indexOf(category)]!.row;
  const publicDate = installDate(chosen.public_sl_installation_or, ctx.currentYear);
  const customerDate = installDate(chosen.customer_sl_installation, ctx.currentYear);
  const record: RecordFields = {
    ...chosen,
    category,
    match: street ? 'street-level' : 'address-level',
    rows: used.length,
    publicInstalled: publicDate,
    customerInstalled: customerDate,
  };
  const c2: Ctx = { ...ctx, link: ctx.linkFor(chosen.street_address ?? '') };
  let line: string;
  if (street) {
    const head = 'The New York inventory has a record for a service line on this street, with no house number.';
    const tail = 'It may not be the line for this address.';
    line =
      category === 'unknown'
        ? `${head} The water system has not yet identified that line's material. ${tail}`
        : `${head} It lists that line as ${category}. ${tail}`;
  } else if (category === 'unknown') {
    line = 'The water system has not yet identified the material of the service line at this address.';
  } else if (category === 'lead' || category === 'galvanized requiring replacement') {
    line =
      `The New York inventory lists the service line at this address as ${category}. ` +
      `Customer side: ${v(chosen.customer_sl_material)}. Public side: ${v(chosen.current_public_side_sl)}. ` +
      `Public side installed: ${publicDate}. Customer side installed: ${customerDate}.`;
  } else if (category === 'non-lead') {
    const word = cleanValue(chosen.sl_category ?? '').trim();
    line = RECORDED_WORD.has(word.toLowerCase())
      ? `The New York inventory lists the service line at this address as non-lead, recorded as ${word}.`
      : 'The New York inventory lists the service line at this address as non-lead.';
  } else {
    line = 'The New York inventory lists no service line at this address.';
  }
  if (!street && used.length > 1) line += ` The inventory has ${formatCount(used.length)} records for it.`;
  const base = item(c2, 'nylsl', scope, 'service-line', line, record);
  const locality = chosen.locality;
  if (category === 'lead' || category === 'galvanized requiring replacement' || category === 'unknown') {
    return { finding: { ...base, kind: 'service-line' }, quiet: null, locality };
  }
  return { finding: null, quiet: { ...base, kind: 'service-line' }, locality };
}

// Source 6. ------------------------------------------------------------------------------------------

export function toWaterSystem(f: WaterFeature): WaterSystem {
  const report = f.Detailed_Facility_Report;
  return {
    pwsid: v(f.PWSID),
    name: v(f.PWS_Name),
    symbology: v(f.Symbology_Field),
    providerType: f.Data_Provider_Type === '' ? null : f.Data_Provider_Type,
    populationServed: f.Population_Served_Count,
    facilityReport: report !== null && report.startsWith('https://') ? (report as HttpsUrl) : null,
  };
}

export function classifyWater(features: WaterFeature[], ctx: Ctx): WaterSystemFact | null {
  if (features.length === 0) return null;
  const systems = features.map(toWaterSystem);
  const record: Record<string, string | number | boolean | null> = { systems: systems.length };
  systems.forEach((s, i) => {
    record[`PWS_Name ${i + 1}`] = s.name;
    record[`PWSID ${i + 1}`] = s.pwsid;
    record[`Symbology_Field ${i + 1}`] = s.symbology;
    record[`Population_Served_Count ${i + 1}`] = s.populationServed;
  });
  let line: string;
  if (systems.length === 1) {
    const s = systems[0]!;
    line = `${s.name} (${s.pwsid}) is the water system that likely serves this address, by EPA's service area map.`;
    if (s.symbology === 'Modeled') line += ' EPA modeled this boundary.';
  } else {
    line = `These are the water systems that likely serve this address, by EPA's service area map: ${systems.map((s) => `${s.name} (${s.pwsid})`).join(', ')}.`;
  }
  return { ...item(ctx, 'water', 'point', 'water-system', line, record), kind: 'water-system', systems };
}

export function waterUnknown(locality: string | null, ctx: Ctx): WaterSystemUnknownFact {
  const place = v(locality);
  const line = `The inventory does not name the water system. It lists the locality as ${place}.`;
  return { ...item(ctx, 'nylsl', 'street', 'water-system-unknown', line, { locality }), kind: 'water-system-unknown', locality: place };
}

// Source 7. ------------------------------------------------------------------------------------------

export function classifyRadon(feature: RadonFeature | null, scopeWord: ScopeWord, ctx: Ctx): { finding: Finding | null; quiet: QuietRoom | null } {
  const zone = feature?.RadonZone;
  const record: RecordFields = {
    RadonZone: typeof zone === 'number' || typeof zone === 'string' ? zone : null,
    CountyName: feature?.CountyName ?? null,
    StateName: feature?.StateName ?? null,
    CountyFIPS: feature?.CountyFIPS ?? null,
  };
  const z = typeof zone === 'number' ? zone : typeof zone === 'string' && /^\d$/.test(zone.trim()) ? Number(zone) : NaN;
  if (z === 1) {
    const line = `EPA's radon map predicts zone 1 for ${scopeWord}, the zone with the highest predicted indoor radon levels. ${RADON_ADVICE}`;
    return { finding: { ...item(ctx, 'radon', 'county', 'radon', line, record), kind: 'radon' }, quiet: null };
  }
  if (z === 2 || z === 3) {
    const line = `EPA's radon map predicts zone ${z} for ${scopeWord}. ${RADON_ADVICE}`;
    return { finding: null, quiet: { ...item(ctx, 'radon', 'county', 'radon', line, record), kind: 'radon' } };
  }
  const line = `${MESSAGES.radon['no data'].replace('this county', scopeWord)} ${RADON_ADVICE}`;
  return { finding: null, quiet: { ...item(ctx, 'radon', 'county', 'radon', line, record), kind: 'radon' } };
}

// Source 8. ------------------------------------------------------------------------------------------

export function yearCounts(years: number[]): YearCount[] {
  const m = new Map<number, number>();
  for (const y of years) m.set(y, (m.get(y) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([year, count]) => ({ year, count }));
}

export function classifyClaims(paged: Paged<number>, ctx: Ctx): { fact: NfipClaimsFact | null; noDataLine?: string } {
  const count = paged.count;
  if (count === 0) return { fact: null, noDataLine: MESSAGES.claims['no data'] };
  const complete = paged.complete && paged.rows.length >= count;
  const years = complete ? yearCounts(paged.rows) : null;
  const record: Record<string, string | number | boolean | null> = { count, rowsRead: paged.rows.length, complete };
  let line: string;
  const noun = count === 1 ? 'flood insurance claim' : 'flood insurance claims';
  if (years && years.length > 0) {
    const first = years[0]!.year;
    const last = years[years.length - 1]!.year;
    record.yearCount = years.length;
    record.firstYear = first;
    record.lastYear = last;
    for (const y of years) record[`year ${y.year}`] = y.count;
    line =
      years.length === 1
        ? `FEMA lists ${formatCount(count)} ${noun} in this ZIP code, in ${first}.`
        : `FEMA lists ${formatCount(count)} ${noun} in this ZIP code, in ${years.length} years from ${first} to ${last}.`;
  } else {
    line = `FEMA lists ${formatCount(count)} ${noun} in this ZIP code. The years of loss could not all be read in time.`;
  }
  const base = item(ctx, 'claims', 'zip', 'nfip-claims', line, record);
  const fact: NfipClaimsFact = { ...base, kind: 'nfip-claims', count, years };
  if (!complete) fact.partial = true;
  return { fact };
}
