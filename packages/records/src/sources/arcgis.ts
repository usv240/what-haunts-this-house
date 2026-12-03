// Sources 2, 3, 6 and 7: the four ArcGIS layers (data.md sources 2, 3, 6 and 7).
import { quoteLiteral } from '../soql.ts';
import type { HazardCode, HttpsUrl } from '../types.ts';
import { arcgisFeatures, pointParams, str, withParams } from './common.ts';

// Source 2: FEMA NFHL layer 28. Never EFF_DATE (01:3.2).
export const FLOOD_BASE = 'https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query';
export const FLOOD_FIELDS = 'FLD_ZONE,ZONE_SUBTY,SFHA_TF,DFIRM_ID';
export interface FloodFeature {
  FLD_ZONE: string | null;
  ZONE_SUBTY: string | null;
  SFHA_TF: string | null;
  DFIRM_ID: string | null;
}
export function floodUrl(x: number, y: number, format = 'json'): HttpsUrl {
  return withParams(FLOOD_BASE, pointParams(x, y, FLOOD_FIELDS, format));
}
export function parseFlood(json: unknown): FloodFeature[] {
  return arcgisFeatures(json).map((a) => ({
    FLD_ZONE: str(a.FLD_ZONE),
    ZONE_SUBTY: str(a.ZONE_SUBTY),
    SFHA_TF: str(a.SFHA_TF),
    DFIRM_ID: str(a.DFIRM_ID),
  }));
}

// Source 3: FEMA National Risk Index, census tracts.
export const NRI_BASE =
  'https://services.arcgis.com/XG15cJAlne2vxtgt/arcgis/rest/services/National_Risk_Index_Census_Tracts/FeatureServer/0/query';
export const HAZARDS: ReadonlyArray<readonly [HazardCode, string]> = [
  ['AVLN', 'Avalanche'],
  ['CFLD', 'Coastal Flooding'],
  ['CWAV', 'Cold Wave'],
  ['DRGT', 'Drought'],
  ['ERQK', 'Earthquake'],
  ['HAIL', 'Hail'],
  ['HWAV', 'Heat Wave'],
  ['HRCN', 'Hurricane'],
  ['ISTM', 'Ice Storm'],
  ['LNDS', 'Landslide'],
  ['LTNG', 'Lightning'],
  ['IFLD', 'Inland Flooding'],
  ['SWND', 'Strong Wind'],
  ['TRND', 'Tornado'],
  ['TSUN', 'Tsunami'],
  ['VLCN', 'Volcanic Activity'],
  ['WFIR', 'Wildfire'],
  ['WNTW', 'Winter Weather'],
];
export const NRI_FIELDS = ['NRI_VER', 'RISK_RATNG', ...HAZARDS.map(([c]) => `${c}_RISKR`)].join(',');
export interface NriRecord {
  NRI_VER: string | null;
  RISK_RATNG: string | null;
  ratings: Readonly<Record<HazardCode, string | null>>;
}
export function nriUrl(tract: string, format = 'json'): HttpsUrl {
  return withParams(NRI_BASE, {
    where: `TRACTFIPS=${quoteLiteral(tract)}`,
    outFields: NRI_FIELDS,
    returnGeometry: 'false',
    f: format,
  });
}
export function parseNri(json: unknown): NriRecord | null {
  const a = arcgisFeatures(json)[0];
  if (a === undefined) return null;
  const ratings = {} as Record<HazardCode, string | null>;
  for (const [code] of HAZARDS) ratings[code] = str(a[`${code}_RISKR`]);
  return { NRI_VER: str(a.NRI_VER), RISK_RATNG: str(a.RISK_RATNG), ratings };
}

// Source 6: EPA community water system service area boundaries.
export const WATER_BASE =
  'https://services.arcgis.com/cJ9YHowT8TU7DUyn/arcgis/rest/services/Water_System_Boundaries/FeatureServer/0/query';
export const WATER_FIELDS = 'PWSID,PWS_Name,Symbology_Field,Data_Provider_Type,Population_Served_Count,Detailed_Facility_Report';
export interface WaterFeature {
  PWSID: string | null;
  PWS_Name: string | null;
  Symbology_Field: string | null;
  Data_Provider_Type: string | null;
  Population_Served_Count: number | null;
  Detailed_Facility_Report: string | null;
}
export function waterUrl(x: number, y: number, format = 'json'): HttpsUrl {
  return withParams(WATER_BASE, pointParams(x, y, WATER_FIELDS, format));
}
export function parseWater(json: unknown): WaterFeature[] {
  return arcgisFeatures(json).map((a) => ({
    PWSID: str(a.PWSID),
    PWS_Name: str(a.PWS_Name),
    Symbology_Field: str(a.Symbology_Field),
    Data_Provider_Type: str(a.Data_Provider_Type),
    Population_Served_Count:
      typeof a.Population_Served_Count === 'number' && Number.isFinite(a.Population_Served_Count)
        ? a.Population_Served_Count
        : null,
    Detailed_Facility_Report: str(a.Detailed_Facility_Report),
  }));
}

// Source 7: EPA radon zones, read at the point (01:9.1).
export const RADON_BASE = 'https://geodata.epa.gov/arcgis/rest/services/ORD/ROE_Radon/MapServer/0/query';
export const RADON_FIELDS = 'CountyFIPS,CountyName,StateName,RadonZone';
export interface RadonFeature {
  CountyFIPS: string | null;
  CountyName: string | null;
  StateName: string | null;
  RadonZone: unknown;
}
export function radonUrl(x: number, y: number, format = 'json'): HttpsUrl {
  return withParams(RADON_BASE, pointParams(x, y, RADON_FIELDS, format));
}
export function parseRadon(json: unknown): RadonFeature | null {
  const a = arcgisFeatures(json)[0];
  if (a === undefined) return null;
  return { CountyFIPS: str(a.CountyFIPS), CountyName: str(a.CountyName), StateName: str(a.StateName), RadonZone: a.RadonZone };
}
