// The three read-only, count-only tools of the haunted-records MCP server (spec 05 requirement 2, design section 4).
// Pure: the records service is passed in, so tests use recorded fixtures and never the network.
import type { ClaimsFacts, Finding, RecordBundle, RecordsResponse, RecordsService, Scope, ScopeWord } from '../../records/src/index.ts';
import { HAZARDS } from '../../records/src/sources/arcgis.ts';
import { FLOOD_BASE, NRI_BASE, RADON_BASE } from '../../records/src/sources/arcgis.ts';
import { SOURCE_LABELS } from '../../records/src/service.ts';
import { ghostName, HAZARD_GHOST_NAMES, HAZARD_ROOM, ROOM_LABELS, roomFor } from '../../web/src/rooms.ts';
import { findQuasi } from './quasi.ts';

export interface ToolResult {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

export interface ToolDeps {
  svc: RecordsService;
}

export const COUNT_ONLY =
  'This tool answers with counts only. It does not return an address, a tract id, a ZIP code with a date, coordinates or a Locid.';
export const GUARD_REFUSAL =
  'The answer held a value that could point to one home, so it was not sent. The tools answer with counts, ghost names and scope words only.';

/** Field names a caller may not ask for in any argument value (05:2.6). */
export const QUASI_FIELD_WORDS = /\b(locid|tract|geoid|coordinates?|latitude|longitude|lat|lon|lng|matched ?address|house ?number|street_address|zip_code|date of loss|dateofloss|ip address)\b/i;

export const TOOLS = [
  {
    name: 'records_for_address',
    description:
      'Reads the public records for one US address with the What Haunts This House records service and answers with counts only: the ghost names with their source and scope word, the number of quiet rooms, the number of disaster declarations for the county, whether the flood insurance statement applies, and each source checked with its result. It never returns the address, the ZIP code, the tract id, the coordinates or a date.',
    inputSchema: {
      type: 'object',
      properties: { address: { type: 'string', maxLength: 200, description: 'A US street address, for example 1300 Perdido St, New Orleans, LA 70112.' } },
      required: ['address'],
      additionalProperties: false,
    },
  },
  {
    name: 'claims_count',
    description:
      'The number of FEMA NFIP flood insurance claims recorded in one ZIP code, and the number of years with a claim. It does not echo the ZIP code and lists no year.',
    inputSchema: {
      type: 'object',
      properties: { zip5: { type: 'string', pattern: '^[0-9]{5}$', description: 'A 5-digit ZIP code.' } },
      required: ['zip5'],
      additionalProperties: false,
    },
  },
  {
    name: 'explain_ghost',
    description:
      'Explains one ghost of What Haunts This House by its name, its National Risk Index hazard code or a plain word such as radon, flood, lead or hurricane: the record it comes from, the rating rule that makes it a ghost, its scope word, its room and its source link. No network call.',
    inputSchema: {
      type: 'object',
      properties: { ghost: { type: 'string', maxLength: 80, description: 'A ghost name such as "The Shutter Puller", a hazard code such as HRCN, or a plain word such as radon.' } },
      required: ['ghost'],
      additionalProperties: false,
    },
  },
] as const;

export type ToolName = (typeof TOOLS)[number]['name'];

function text(value: unknown, isError = false): ToolResult {
  const t = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  return isError ? { content: [{ type: 'text', text: t }], isError: true } : { content: [{ type: 'text', text: t }] };
}

/** 05:2.7: the output guard. A hit anywhere sends the refusal instead, never part of the answer. */
export function guard(result: ToolResult): ToolResult {
  const all = result.content.map((c) => c.text).join('\n');
  return findQuasi(all).length > 0 ? text(GUARD_REFUSAL, true) : result;
}

/** The words for a scope, as the page writes them (H1). */
export function scopeWords(scope: Scope, county: ScopeWord): string {
  switch (scope) {
    case 'tract':
      return 'this census tract';
    case 'county':
      return county;
    case 'zip':
      return 'in this ZIP code';
    case 'street':
      return 'this street';
    case 'point':
      return 'the address point';
    case 'address':
      return 'this address';
  }
}

export interface RecordsSummary {
  ghosts: Array<{ name: string; kind: Finding['kind']; source: string; scope: string; room: string; rating?: string }>;
  quietRooms: number;
  disasterDeclarations: number | null;
  declarationsScope: ScopeWord;
  floodInsuranceStatement: boolean;
  sources: Array<{ source: string; result: string }>;
  note: string;
}

/** 05:2.3: the count-only summary of one bundle. */
export function summarize(b: RecordBundle): RecordsSummary {
  const disasters = b.letterFacts.find((f) => f.kind === 'disaster-history');
  return {
    ghosts: b.findings.map((f) => ({
      name: ghostName(f),
      kind: f.kind,
      source: SOURCE_LABELS[f.source],
      scope: scopeWords(f.scope, b.place.scopeWord),
      room: ROOM_LABELS[roomFor(f)],
      // A rating word, never a number or a date. Only National Risk Index ghosts have one.
      ...(f.kind === 'hazard' && typeof f.record.rating === 'string' ? { rating: f.record.rating } : {}),
    })),
    quietRooms: b.quietRooms.length,
    disasterDeclarations: disasters && disasters.kind === 'disaster-history' ? disasters.declarations.length : null,
    declarationsScope: b.place.scopeWord,
    floodInsuranceStatement: b.floodInsuranceStatement,
    sources: b.checked.map((c) => ({ source: c.label, result: c.result })),
    note:
      b.findings.length === 0
        ? 'No high ratings on these records. Each source checked is listed with its result.'
        : 'Counts only. Each ghost is one public record rated high for this place. Ask explain_ghost about any name.',
  };
}

export interface ClaimsSummary {
  claims: number;
  yearsWithClaims: number | null;
  scope: 'in this ZIP code';
}

/** 05:2.4: the claims count and the number of years with a claim. No ZIP code and no year. */
export function claimsSummary(c: ClaimsFacts): ClaimsSummary | string {
  if (c.state === 'answered') {
    if (c.fact === null) return { claims: 0, yearsWithClaims: 0, scope: 'in this ZIP code' };
    return { claims: c.fact.count, yearsWithClaims: c.fact.years ? c.fact.years.filter((y) => y.count > 0).length : null, scope: 'in this ZIP code' };
  }
  if (c.state === 'pending') return 'The FEMA flood insurance claims did not answer in time.';
  return c.message;
}

const SPECIAL_GHOSTS: Record<string, { record: string; ratingRule: string; scope: string; room: string; link: string }> = {
  'the pipe keeper': {
    record: 'The New York State Lead Service Line Inventory row for the address: the material of the public and customer sides, and the installation dates the water system recorded.',
    ratingRule: 'A ghost when the inventory lists the line as lead or as galvanized requiring replacement. New York State only.',
    scope: 'this address, or this street when the row has no house number',
    room: ROOM_LABELS.basement,
    link: 'https://health.data.ny.gov/d/j63k-4n92',
  },
  'the unnamed pipe': {
    record: 'The New York State Lead Service Line Inventory row for the address.',
    ratingRule: 'A ghost when the water system has not yet identified the line\'s material. The page never calls such a line lead or non-lead.',
    scope: 'this address, or this street when the row has no house number',
    room: ROOM_LABELS.basement,
    link: 'https://health.data.ny.gov/d/j63k-4n92',
  },
  'the cellar breath': {
    record: 'The EPA Map of Radon Zones (1993) for the county.',
    ratingRule: 'A ghost when the county is in radon zone 1. Zones 2 and 3 are quiet rooms. EPA advises testing every home.',
    scope: 'this county, this parish or this borough, from the Census county name',
    room: ROOM_LABELS.basement,
    link: RADON_BASE.replace(/\/query$/, ''),
  },
  'the floorboard tide': {
    record: 'The FEMA National Flood Hazard Layer flood zone at the address point (layer 28).',
    ratingRule: 'A ghost when the point is in a special flood hazard area (SFHA_TF is "T"). The page then says a federally backed mortgage there requires flood insurance.',
    scope: 'the address point',
    room: ROOM_LABELS.ground,
    link: FLOOD_BASE.replace(/\/query$/, ''),
  },
};

/** 06:12.4: plain words a person may use for a ghost that is not a National Risk Index hazard. */
export const PLAIN_WORDS: Readonly<Record<string, string>> = {
  radon: 'the cellar breath',
  'radon zone': 'the cellar breath',
  flood: 'the floorboard tide',
  'flood zone': 'the floorboard tide',
  'flood hazard area': 'the floorboard tide',
  'special flood hazard area': 'the floorboard tide',
  lead: 'the pipe keeper',
  'lead pipe': 'the pipe keeper',
  'lead service line': 'the pipe keeper',
  'service line': 'the pipe keeper',
  galvanized: 'the pipe keeper',
  'unknown service line': 'the unnamed pipe',
  'unknown pipe': 'the unnamed pipe',
};

/** The ghost names and hazard codes the tool accepts, for its error message. */
export const EXPLAIN_HELP = `No ghost has that name. Ghost names: ${[
  'The Pipe Keeper',
  'The Unnamed Pipe',
  'The Cellar Breath',
  'The Floorboard Tide',
  ...HAZARDS.map(([code]) => HAZARD_GHOST_NAMES[code]),
].join(', ')}. Hazard codes: ${HAZARDS.map(([code, hazard]) => `${code} (${hazard.toLowerCase()})`).join(', ')}. Plain words such as radon, flood, lead or hurricane work too.`;

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** The query as typed, and with a plural ending taken off ("hurricanes", "tornadoes"). */
function queryForms(ghost: string): string[] {
  const q = ghost.trim().toLowerCase().replace(/\s+/g, ' ');
  const forms = [q];
  if (q.endsWith('es')) forms.push(q.slice(0, -2));
  if (q.endsWith('s')) forms.push(q.slice(0, -1));
  return forms;
}

/** 05:2.5: no network call. 06:12.4: plain words too. */
export function explainGhost(ghost: string): Record<string, string> | null {
  for (const form of queryForms(ghost)) {
    const found = explainOne(form);
    if (found) return found;
  }
  return null;
}

function explainOne(q: string): Record<string, string> | null {
  const key = PLAIN_WORDS[q] ?? q;
  const special = SPECIAL_GHOSTS[key];
  if (special) return { name: titleCase(key), ...special };
  for (const [code, hazard] of HAZARDS) {
    const name = HAZARD_GHOST_NAMES[code];
    if (q === code.toLowerCase() || q === name.toLowerCase() || q === hazard.toLowerCase()) {
      return {
        name,
        record: `The FEMA National Risk Index (December 2025) rating for ${hazard.toLowerCase()} (${code}_RISKR) for the census tract.`,
        ratingRule: 'A ghost when the tract is rated "Very High" or "Relatively High". Every other rating is a quiet room.',
        scope: 'this census tract',
        room: ROOM_LABELS[HAZARD_ROOM[code]],
        link: NRI_BASE.replace(/\/query$/, ''),
      };
    }
  }
  return null;
}

/** 05:2.6: an argument outside the schema, or a value that names a quasi-identifier field. */
export function checkArgs(name: ToolName, args: unknown): string | null {
  if (typeof args !== 'object' || args === null || Array.isArray(args)) return COUNT_ONLY;
  const tool = TOOLS.find((t) => t.name === name)!;
  const allowedKeys = Object.keys(tool.inputSchema.properties);
  for (const [k, v] of Object.entries(args)) {
    if (!allowedKeys.includes(k)) return COUNT_ONLY;
    if (typeof v !== 'string') return COUNT_ONLY;
    if (QUASI_FIELD_WORDS.test(v)) return COUNT_ONLY;
  }
  for (const k of tool.inputSchema.required) if (typeof (args as Record<string, unknown>)[k] !== 'string') return COUNT_ONLY;
  if (name === 'records_for_address' && ((args as { address: string }).address.length > 200 || (args as { address: string }).address.trim() === '')) return COUNT_ONLY;
  if (name === 'claims_count' && !/^\d{5}$/.test((args as { zip5: string }).zip5)) return 'claims_count takes one 5-digit ZIP code.';
  if (name === 'explain_ghost' && (args as { ghost: string }).ghost.length > 80) return COUNT_ONLY;
  return null;
}

export async function callTool(name: string, args: unknown, deps: ToolDeps): Promise<ToolResult> {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return text(`There is no tool named ${JSON.stringify(name).slice(0, 60)}. The tools are records_for_address, claims_count and explain_ghost.`, true);
  const refused = checkArgs(tool.name, args);
  if (refused) return text(refused, true);
  const a = args as Record<string, string>;
  switch (tool.name) {
    case 'records_for_address': {
      const r: RecordsResponse = await deps.svc.lookup(a.address!);
      if (r.state === 'refused') return guard(text(r.message, true));
      return guard(text(summarize(r.bundle)));
    }
    case 'claims_count': {
      const s = claimsSummary(await deps.svc.claims(a.zip5!));
      return guard(typeof s === 'string' ? text(s, true) : text(s));
    }
    case 'explain_ghost': {
      const e = explainGhost(a.ghost!);
      return guard(e ? text(e) : text(EXPLAIN_HELP, true));
    }
  }
}
