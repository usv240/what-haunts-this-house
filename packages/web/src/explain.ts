// Plain lines that explain the house (spec 02 requirements rev 0.3: 02:1.6, 02:3.9 to 02:3.11, 02:4.5). Pure.
import {
  cleanValue,
  COVERED_POPULATION,
  FLOOD_VIEWER_LABEL,
  FLOOD_VIEWER_LINK,
  nearbyLines,
  type Finding,
  formatCount,
  type HttpsUrl,
  NYLSL_DATASET,
  NYLSL_OUTSIDE_NY,
  type QuietRoom,
  type RecordBundle,
  type ScopeWord,
} from '@what-haunts/records';
import { ghostName } from './rooms.ts';

/** EPA's page on the Lead and Copper Rule Revisions, read on Dec 3, 2026 (docs/sources/verified.md Part 7). */
export const LCRR_LINK = 'https://www.epa.gov/ground-water-and-drinking-water/revised-lead-and-copper-rule' as HttpsUrl;
export const LCRR_LABEL = "EPA's Lead and Copper Rule Revisions";
export const LCRR_LINE = 'EPA rules required water systems to prepare and maintain an inventory of service line materials by October 16, 2024.';
export const EPA_WATER_MAP_LINK =
  'https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0' as HttpsUrl;

/** 06:2.8: people served, from EPA's boundaries layer, read Dec 3, 2026 (docs/headline.md, verified.md Part 7). */
export const NY_SYSTEMS = 1_791;
export const NY_PEOPLE_SERVED = 18_094_875;
export const POPULATION_LINK = EPA_WATER_MAP_LINK;
export const POPULATION_LINK_LABEL = "EPA's community water system service area boundaries";
export const POPULATION_LINE =
  `The seven water systems whose service line counts this page reads serve ${formatCount(COVERED_POPULATION)} people, ` +
  `and New York's ${formatCount(NY_SYSTEMS)} community water systems list ${formatCount(NY_PEOPLE_SERVED)} people served, ` +
  "per EPA's community water system service area boundaries, read Dec 3, 2026. " +
  'A person served by two systems counts twice in the New York sum.';

export const NY_ONLY_FIRST_SCREEN =
  'The lead service line record covers New York State only today, from the New York State Lead Service Line Inventory. ' +
  "For an address in another state, the page names the water system that likely serves it, from EPA's service area map. " +
  'That system is the one to ask about the service line.';

export interface NoteLink {
  href: HttpsUrl;
  label: string;
}
export interface RoomNote {
  key: string;
  /** An extra class on the note, for example "nearby". */
  className?: string;
  lines: string[];
  links: NoteLink[];
  /** The words before the links. "Sources:" when absent. */
  lead?: string;
  /** A source the visitor can ask again from this note (06:8.2). */
  retry?: 'flood';
}
export interface FloodNote {
  why: string;
  others: string[];
}

const text = (v: unknown, missing = 'not recorded'): string => {
  const c = typeof v === 'string' ? cleanValue(v).trim() : typeof v === 'number' ? String(v) : '';
  return c === '' ? missing : c;
};

/** The record that raised a ghost, and the value that made it one (02:3.9, P02.7). */
export function raisedBy(f: Pick<Finding, 'kind' | 'record'>, scopeWord: ScopeWord): string {
  const r = f.record;
  switch (f.kind) {
    case 'hazard':
      return `Raised by the FEMA National Risk Index: ${text(r.name)} is rated ${text(r.rating)} for this census tract.`;
    case 'flood-zone':
      return `Raised by the FEMA flood map: zone ${text(r.FLD_ZONE)} at this address is in the special flood hazard area.`;
    case 'radon':
      return `Raised by the EPA radon zone map: zone 1 for ${scopeWord}.`;
    case 'service-line':
      return r.match === 'street-level'
        ? 'Raised by the New York lead service line inventory: a record for a service line on this street.'
        : 'Raised by the New York lead service line inventory: the record for the service line at this address.';
  }
}

/** How a risk index item's ghost is chosen, with both values from its record (02:4.5, P02.8). */
export function ratingRule(item: Pick<Finding | QuietRoom, 'kind' | 'record'>): string | null {
  if (item.kind !== 'hazard') return null;
  const r = item.record;
  return (
    'A hazard is drawn as a ghost only when its own rating for this census tract is Very High or Relatively High. ' +
    `Here, ${text(r.name)} is rated ${text(r.rating)}. ` +
    `RISK_RATNG, ${text(r.RISK_RATNG)}, is the tract's overall rating for all hazards together, and it does not choose the ghosts.`
  );
}

/** The chip label of a quiet flood zone room that has a zone (02:3.10). */
export function floodChip(q: Pick<QuietRoom, 'kind' | 'record'>): string | null {
  if (q.kind !== 'flood-zone' || typeof q.record.FLD_ZONE !== 'string' || q.record.SFHA_TF === 'T') return null;
  return `zone ${text(q.record.FLD_ZONE)}, outside the high-risk area`;
}

/** Why the flood zone room is quiet while other flood records are on file (02:3.10). */
export function floodQuietNote(b: RecordBundle, q: Pick<QuietRoom, 'kind' | 'record'>): FloodNote | null {
  if (floodChip(q) === null) return null;
  const others: string[] = [];
  for (const f of b.findings) if (f.kind === 'hazard' && (f.hazard === 'IFLD' || f.hazard === 'CFLD')) others.push(`${ghostName(f)}: ${f.line}`);
  if (b.claims.state === 'answered' && b.claims.fact && b.claims.fact.count > 0) others.push(b.claims.fact.line);
  const d = b.letterFacts.find((f) => f.kind === 'disaster-history');
  const floods = d?.record['type: Flood'];
  if (typeof floods === 'number' && floods > 0) {
    const noun = floods === 1 ? 'federal disaster declaration' : 'federal disaster declarations';
    others.push(`FEMA lists ${formatCount(floods)} ${noun} with incident type Flood for ${b.place.scopeWord}.`);
  }
  if (others.length === 0) return null;
  return {
    why: `Quiet because the FEMA flood map puts this address in zone ${text(q.record.FLD_ZONE)}, outside the special flood hazard area. Other flood records are on file:`,
    others,
  };
}

/** The basement note for an address outside New York State (02:3.11, H9). */
export function serviceLineNote(b: RecordBundle): RoomNote | null {
  const row = b.checked.find((c) => c.source === 'nylsl');
  if (!row || row.result !== 'skipped' || row.line !== NYLSL_OUTSIDE_NY) return null;
  const lines = ['Lead service line: not read. The lead service line record covers New York State only, and this address is in another state.'];
  const links: NoteLink[] = [];
  const water = b.letterFacts.find((f) => f.kind === 'water-system');
  if (water && water.kind === 'water-system' && water.systems.length > 0) {
    const s = water.systems;
    lines.push(
      s.length === 1
        ? `EPA's service area map names ${s[0]!.name} (${s[0]!.pwsid}) as the water system that likely serves this address. Ask that system what its service line inventory lists for this address.`
        : `EPA's service area map names the water systems that likely serve this address: ${s.map((x) => `${x.name} (${x.pwsid})`).join(', ')}. Ask them what their service line inventories list for this address.`,
    );
    links.push({ href: water.link, label: "EPA's water system record" });
  } else if (b.checked.find((c) => c.source === 'water')?.result === 'no data') {
    lines.push("EPA's service area map shows no community water system at this point.");
    links.push({ href: EPA_WATER_MAP_LINK, label: "EPA's water system service area map" });
  } else if ((b.checked.find((c) => c.source === 'water')?.result ?? 'pending') === 'pending') {
    // Spec 07 task 3: the map has not answered yet while the records arrive.
    lines.push('The EPA water system map is still answering.');
  } else {
    lines.push('The EPA water system map was not read, so no water system is named here.');
  }
  lines.push(LCRR_LINE);
  links.push({ href: LCRR_LINK, label: LCRR_LABEL }, { href: NYLSL_DATASET as HttpsUrl, label: 'New York State Lead Service Line Inventory' });
  return { key: 'note:service-line', lines, links };
}

/** 06:2.3 to 06:2.7: the nearby counts in the basement card, never a ghost and never the address's own line (H10). */
/** 06:8.2: when the flood map failed, the ground floor says so, with FEMA's own viewer and a retry button. Never blank. */
export function floodFailedNote(b: RecordBundle): RoomNote | null {
  const row = b.checked.find((c) => c.source === 'flood');
  if (!row || row.result !== 'failed') return null;
  return {
    key: 'note:flood-failed',
    className: 'failed',
    lines: ['Flood zone: not read.', row.line],
    lead: 'Look up the address point yourself on the',
    links: [{ href: FLOOD_VIEWER_LINK as HttpsUrl, label: FLOOD_VIEWER_LABEL }],
    retry: 'flood',
  };
}

export function nearbyNote(b: RecordBundle): RoomNote | null {
  const r = b.nearby ?? { kind: 'not-covered' };
  if (r.kind === 'not-covered') return null;
  const lines = nearbyLines(r);
  lines.push(`Read from the ${r.system.name} service line layer (${r.system.updated}).`);
  return {
    key: 'note:nearby',
    className: 'nearby',
    lines,
    links: [
      { href: r.system.lookupPage, label: `${r.system.name} service line lookup` },
      { href: r.system.layer, label: `${r.system.name} service line layer` },
    ],
  };
}