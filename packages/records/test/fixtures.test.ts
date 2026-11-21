import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkNyFixtures, DELAWARE_PARK_POINT } from '../../../scripts/lib/ny-redact.ts';
import { findCoordinatePairs, readMadeUpPoints, unlistedPairs } from './fixture-points.ts';
import { FIXTURES_ROOT } from './fixtures.ts';

describe('recorded fixtures', () => {
  it('01:16.5 every New York fixture is edited', () => {
    expect(checkNyFixtures(FIXTURES_ROOT)).toEqual([]);
  });

  it('01:16.5 every coordinate pair in the fixtures is the Perdido St point or a point listed in fixtures/README.md', () => {
    expect(unlistedPairs(FIXTURES_ROOT)).toEqual([]);
  });

  it('01:16.5 reads points only from the Made-up points list of fixtures/README.md', () => {
    const points = readMadeUpPoints(readFileSync(join(FIXTURES_ROOT, 'README.md'), 'utf8'));
    expect(points).toEqual([
      { lon: -90.0, lat: 25.0 },
      { lon: -90.125, lat: 29.775 },
      { lon: DELAWARE_PARK_POINT.lon, lat: DELAWARE_PARK_POINT.lat },
      { lon: -72.6808, lat: 41.7652 },
    ]);
    // The rejected points named in the paragraph after the list are not allowed.
    expect(points).not.toContainEqual({ lon: -90.435, lat: 30.03 });
    expect(points).not.toContainEqual({ lon: -90.08, lat: 30.045 });
  });

  it('01:16.5 finds coordinate pairs in each shape and skips Census centroids in geographies', () => {
    // Made-up points in open water in the Gulf of Mexico.
    const data = {
      a: { coordinates: { x: -89.1, y: 25.1 } },
      b: { location: { type: 'Point', coordinates: [-89.2, 25.2] } },
      c: { geometry: { rings: [[[-89.3, 25.3], [-89.4, 25.4]]] } },
      d: { LATITUDE: '25.5', LONGITUDE: '-89.5' },
      e: { CENTLAT: '+25.6', CENTLON: '-089.6' },
      geographies: { Counties: [{ CENTLAT: '+25.7', CENTLON: '-089.7', INTPTLAT: '+25.8', INTPTLON: '-089.8' }] },
    };
    expect(findCoordinatePairs(data).map(({ lon, lat }) => [lon, lat])).toEqual([
      [-89.1, 25.1],
      [-89.2, 25.2],
      [-89.3, 25.3],
      [-89.4, 25.4],
      [-89.5, 25.5],
      [-89.6, 25.6],
    ]);
  });
});
