// Coordinate allow list for the recorded fixtures (spec 01, task 2.4, criterion 01:16.5).
// Every coordinate pair in a fixture must be the Perdido St point or a made-up point listed in
// fixtures/README.md. Problems name the file and the JSON path only, never the coordinates.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export type Point = { lon: number; lat: number };
export type FoundPair = Point & { path: string };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

const MADE_UP_HEADING = '## Made-up points';
/** A list line such as "- -90.0, 25.0: open water ...", longitude first. */
const POINT_LINE = /^- (-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?):/;

/**
 * The points in the "Made-up points" bullet list of fixtures/README.md, longitude first.
 * Only that list counts. Points named anywhere else, such as the rejected points in the paragraph
 * after the list, are not allowed.
 */
export function readMadeUpPoints(readme: string): Point[] {
  const lines = readme.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === MADE_UP_HEADING);
  if (start < 0) throw new Error(`fixtures/README.md has no "${MADE_UP_HEADING}" section`);
  const points: Point[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('#')) break;
    // A paragraph line ends the list once the list has begun.
    if (points.length > 0 && line.trim() !== '' && !line.startsWith('- ')) break;
    const m = POINT_LINE.exec(line);
    if (!m) continue;
    const lon = Number(m[1]);
    const lat = Number(m[2]);
    if (Math.abs(lon) > 180 || Math.abs(lat) > 90) throw new Error(`fixtures/README.md lists a point out of range: ${line}`);
    points.push({ lon, lat });
  }
  return points;
}

/** Keys whose value holds coordinate arrays: GeoJSON `coordinates`, Esri `rings`, `paths` and `points`. */
const ARRAY_KEYS = new Set(['coordinates', 'rings', 'paths', 'points']);
const LAT_KEY = /^(.*?)(LATITUDE|LAT)$/i;
const LON_SUFFIXES = ['LONGITUDE', 'LONG', 'LON', 'LNG'];
/**
 * Census area centroids (CENTLAT/CENTLON, INTPTLAT/INTPTLON) inside geocoder `geographies`.
 * They are Census-published centroids of a whole tract or county, not a point at an address, and
 * they are kept in the edited New York geocoder fixture as they are in `isRedactedNyGeocoder`.
 * Only these keys are skipped there: any other pair under `geographies` is still checked.
 */
const CENSUS_CENTROID_PREFIXES = new Set(['CENT', 'INTPT']);

function toNumber(v: unknown): number | undefined {
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'string' && /^[+-]?\d+(\.\d+)?$/.test(v.trim())) return Number(v);
  return undefined;
}

function isPairArray(v: unknown): v is number[] {
  return (
    Array.isArray(v) &&
    (v.length === 2 || v.length === 3) &&
    v.every((n) => typeof n === 'number' && Number.isFinite(n)) &&
    Math.abs(v[0] as number) <= 180 &&
    Math.abs(v[1] as number) <= 90
  );
}

function pairsInArray(v: unknown, path: string, out: FoundPair[]): void {
  if (isPairArray(v)) {
    out.push({ lon: v[0] as number, lat: v[1] as number, path });
    return;
  }
  if (Array.isArray(v)) v.forEach((item, i) => pairsInArray(item, `${path}[${i}]`, out));
}

/**
 * Every coordinate pair in a parsed fixture, in these shapes:
 * - an object with numeric `x` and `y` (the geocoder's `coordinates`, an Esri point geometry);
 * - an array of two or three numbers under `coordinates`, `rings`, `paths` or `points`, at any depth;
 * - keys ending in LAT or LATITUDE with a matching LON, LONG, LONGITUDE or LNG key, any case,
 *   as numbers or numeric strings, except the Census centroids inside `geographies`.
 */
export function findCoordinatePairs(data: unknown): FoundPair[] {
  const out: FoundPair[] = [];
  const walk = (v: unknown, path: string, inGeographies: boolean): void => {
    if (Array.isArray(v)) {
      v.forEach((item, i) => walk(item, `${path}[${i}]`, inGeographies));
      return;
    }
    if (!isObj(v)) return;
    const x = toNumber(v.x);
    const y = toNumber(v.y);
    if (typeof v.x === 'number' && typeof v.y === 'number' && x !== undefined && y !== undefined) {
      out.push({ lon: x, lat: y, path });
    }
    for (const key of Object.keys(v)) {
      const m = LAT_KEY.exec(key);
      if (!m) continue;
      const prefix = m[1] ?? '';
      if (inGeographies && CENSUS_CENTROID_PREFIXES.has(prefix.toUpperCase())) continue;
      const lat = toNumber(v[key]);
      const lonKey = Object.keys(v).find((k) =>
        LON_SUFFIXES.some((s) => k.toUpperCase() === `${prefix}${s}`.toUpperCase()),
      );
      const lon = lonKey === undefined ? undefined : toNumber(v[lonKey]);
      if (lat !== undefined && lon !== undefined) out.push({ lon, lat, path: `${path}.${prefix}{lat,lon}` });
    }
    for (const [key, child] of Object.entries(v)) {
      const childPath = `${path}.${key}`;
      if (ARRAY_KEYS.has(key)) pairsInArray(child, childPath, out);
      walk(child, childPath, inGeographies || key === 'geographies');
    }
  };
  walk(data, '$', false);
  // A pair found both as a coordinate array and by the walk is listed once.
  const seen = new Set<string>();
  return out.filter((p) => {
    const id = `${p.path}|${p.lon}|${p.lat}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function jsonFilesUnder(dir: string, rel = ''): string[] {
  const files: string[] = [];
  for (const name of readdirSync(join(dir, rel)).sort()) {
    if (name.startsWith('.')) continue;
    const relPath = rel ? `${rel}/${name}` : name;
    if (statSync(join(dir, relPath)).isDirectory()) files.push(...jsonFilesUnder(dir, relPath));
    else if (name.toLowerCase().endsWith('.json')) files.push(relPath);
  }
  return files;
}

/** The Perdido St point, read from the recorded geocoder fixture. */
export function perdidoPoint(root: string): Point {
  const data = JSON.parse(readFileSync(join(root, 'geocoder', 'perdido.json'), 'utf8')) as {
    result: { addressMatches: { coordinates: { x: number; y: number } }[] };
  };
  const { x, y } = data.result.addressMatches[0]!.coordinates;
  return { lon: x, lat: y };
}

/** The allowed points: Perdido St and the README's made-up points. */
export function allowedPoints(root: string): Point[] {
  return [perdidoPoint(root), ...readMadeUpPoints(readFileSync(join(root, 'README.md'), 'utf8'))];
}

/** One problem per coordinate pair not on the allow list, as "file: JSON path". No coordinates. */
export function unlistedPairs(root: string): string[] {
  const allowed = allowedPoints(root);
  const problems: string[] = [];
  for (const file of jsonFilesUnder(root)) {
    const data: unknown = JSON.parse(readFileSync(join(root, file), 'utf8'));
    for (const p of findCoordinatePairs(data)) {
      if (!allowed.some((a) => a.lon === p.lon && a.lat === p.lat)) {
        problems.push(`${file}: ${p.path} is not the Perdido St point or a point listed in fixtures/README.md`);
      }
    }
  }
  return problems;
}
