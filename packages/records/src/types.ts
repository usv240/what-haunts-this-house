// Data shapes (design section 5).

export type SourceId = 'geocoder' | 'flood' | 'nri' | 'disasters' | 'nylsl' | 'water' | 'radon' | 'claims';
/** Sources 2 to 8. The geocoder is not a record source. */
export type RecordSourceId = Exclude<SourceId, 'geocoder'>;
/** One value for each record source, so a missing or extra source is a type error (01:11.9). */
export type PerSource<T> = { readonly [K in RecordSourceId]: T };

/** A source link. A link without https:// is a type error (01:14.1, H6). */
export type HttpsUrl = `https://${string}`;
export type RecordValue = string | number | boolean | null;
export type RecordFields = Readonly<Record<string, RecordValue>>;

/** "this county", "this parish", "this borough", "this city" or "this area" (01:2.8). */
export type ScopeWord = 'this county' | 'this parish' | 'this borough' | 'this city' | 'this area';

export interface Place {
  /** 01:2.3. Shown to the visitor, never logged. */
  matchedAddress: string;
  /** "1300 PERDIDO ST" */
  housePart: string;
  zip5: string | null;
  /** The point: longitude and latitude. */
  x: number;
  y: number;
  /** "22" */
  state: string;
  /** "22071" */
  countyFips: string;
  /** "Orleans Parish", from the Counties layer (01:2.2). Null when the layer is missing. */
  countyName: string | null;
  scopeWord: ScopeWord;
  /** "22071013400" */
  tract: string;
}

export type FailureKind = 'timeout' | 'error';

export type SourceResult<T> =
  | { state: 'answered'; data: T; fetchedAt: string; link: HttpsUrl }
  | { state: 'failed'; kind: FailureKind; message: string; retried?: boolean }
  | { state: 'skipped'; message: string }
  /** Source 8 only (01:10.9). */
  | { state: 'pending' };

export type CheckedResult = 'answered' | 'no data' | 'failed' | 'skipped' | 'pending';

/** One row of the list of sources checked (01:14.4). Only source 8 may be pending. Source 9 has a row only when it was read (06:2.1). */
export type Checked =
  | { source: Exclude<RecordSourceId, 'claims'>; label: string; result: Exclude<CheckedResult, 'pending'>; line: string }
  | { source: 'claims'; label: string; result: CheckedResult; line: string }
  | { source: 'nearby'; label: string; result: 'answered' | 'failed'; line: string };

export type Scope = 'address' | 'point' | 'street' | 'tract' | 'county' | 'zip';

export type HazardCode =
  | 'AVLN' | 'CFLD' | 'CWAV' | 'DRGT' | 'ERQK' | 'HAIL' | 'HWAV' | 'HRCN' | 'ISTM'
  | 'LNDS' | 'LTNG' | 'IFLD' | 'SWND' | 'TRND' | 'TSUN' | 'VLCN' | 'WFIR' | 'WNTW';

interface Item {
  /** Stable, for example "hazard:HRCN". */
  id: string;
  source: RecordSourceId;
  scope: Scope;
  /** The template line, after finalizeLine. */
  line: string;
  /** Every raw and derived value the line uses (01:15.6). */
  record: RecordFields;
  /** 01:14.1 */
  link: HttpsUrl;
  /** NRI_VER, the inventory update date, and so on (01:14.3). */
  version?: string;
  /** ISO time (01:12.6). */
  fetchedAt: string;
  /** 01:5.7 */
  partial?: boolean;
}

/** Disasters, the water system and NFIP claims never make a finding (01:5.3, 01:8, 01:10.7). */
export type FindingKind = 'service-line' | 'hazard' | 'flood-zone' | 'radon';
export interface Finding extends Item {
  kind: FindingKind;
  hazard?: HazardCode;
}

export type QuietKind = FindingKind | 'disaster-history';
export interface QuietRoom extends Item {
  kind: QuietKind;
  hazard?: HazardCode;
}

export interface WaterSystem {
  pwsid: string;
  name: string;
  /** "Modeled" or "System Sourced", as recorded. */
  symbology: string;
  providerType: string | null;
  populationServed: number | null;
  /** The ECHO Detailed_Facility_Report link (01:14.3). */
  facilityReport: HttpsUrl | null;
}

export interface YearCount {
  year: number;
  count: number;
}

export interface DisasterHistoryFact extends Item {
  kind: 'disaster-history';
  /** The distinct declarations, newest first (01:5.5). */
  declarations: DeclarationSummary[];
}

export interface DeclarationSummary {
  disasterNumber: number;
  incidentType: string;
  title: string;
  /** YYYY-MM-DD, or "" when not recorded. */
  date: string;
}
export interface WaterSystemFact extends Item {
  kind: 'water-system';
  systems: WaterSystem[];
}
/** 01:8.7 */
export interface WaterSystemUnknownFact extends Item {
  kind: 'water-system-unknown';
  locality: string;
}
export interface NfipClaimsFact extends Item {
  kind: 'nfip-claims';
  count: number;
  /** Null when not every row could be read (01:10.4). */
  years: YearCount[] | null;
}

export type LetterFact = DisasterHistoryFact | WaterSystemFact | WaterSystemUnknownFact | NfipClaimsFact;

/** Source 8, which may still be running when the bundle is returned (01:10.9). */
export type ClaimsFacts =
  | { state: 'answered'; fact: NfipClaimsFact | null; noDataLine?: string }
  | { state: 'failed'; message: string }
  | { state: 'skipped'; message: string }
  | { state: 'pending' };

export const QUIET_HOUSE_LINE = 'No high ratings on these records.';

// Source 9: lead service line counts within 250 meters (spec 06 requirement 2, H10). ---------------------

/** One class as the system names it, after cleanValue, with its count. A blank class is "no class recorded". */
export interface NearbyClass {
  label: string;
  count: number;
}
export interface NearbySide {
  /** Null for a system with one class field. */
  side: 'System side' | 'Customer side' | null;
  field: string;
  classes: NearbyClass[];
  total: number;
}
/** The covered system read for the counts: what the page needs to name and link it. */
export interface NearbySystem {
  pwsid: string;
  name: string;
  layer: HttpsUrl;
  lookupPage: HttpsUrl;
  /** For example "layer last edited Nov 28, 2026". */
  updated: string;
}
export type NearbyResult =
  | { kind: 'not-covered' }
  | { kind: 'answered'; system: NearbySystem; sides: NearbySide[]; total: number; fetchedAt: string; link: HttpsUrl }
  /** Under 10 lines in all: no class count is kept (06:2.4). */
  | { kind: 'few'; system: NearbySystem; total: number; fetchedAt: string; link: HttpsUrl }
  | { kind: 'failed' | 'timed-out'; system: NearbySystem; message: string };

export interface RecordBundle {
  version: 1;
  place: Place;
  findings: Finding[];
  quietRooms: QuietRoom[];
  /** Disasters and the water system. NFIP claims are in `claims`. */
  letterFacts: Array<DisasterHistoryFact | WaterSystemFact | WaterSystemUnknownFact>;
  claims: ClaimsFacts;
  /** Source 9 (06:2.1). Never a finding and never the address's own line (06:2.6). */
  nearby: NearbyResult;
  /** One per record source, in source order (01:14.4). */
  checked: Checked[];
  /** Failure and skipped messages, in source order. */
  messages: string[];
  /** 01:15.7, H7 */
  floodInsuranceStatement: boolean;
  /** Set if and only if there is no finding (01:15.5). */
  quietHouseLine: typeof QUIET_HOUSE_LINE | null;
}

export type RecordsResponse =
  | { state: 'bundle'; bundle: RecordBundle }
  /** 01:1.2 and the geocoder failures in requirement 2. */
  | { state: 'refused'; message: string };
