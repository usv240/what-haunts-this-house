// Rooms and ghost names (spec 02 design section 3). Pure.
import type { Finding, HazardCode, QuietRoom } from '@what-haunts/records';

export type Room = 'roof' | 'attic' | 'walls' | 'ground' | 'basement' | 'yard';
export const ROOMS: readonly Room[] = ['roof', 'attic', 'walls', 'ground', 'basement', 'yard'];

export const ROOM_LABELS: Readonly<Record<Room, string>> = {
  roof: 'Roof, eaves and shutters',
  attic: 'Attic',
  walls: 'Walls and windows',
  ground: 'Ground floor',
  basement: 'Basement and cellar',
  yard: 'Yard and foundation',
};

export const HAZARD_ROOM: Readonly<Record<HazardCode, Room>> = {
  HRCN: 'roof',
  SWND: 'roof',
  TRND: 'roof',
  HAIL: 'roof',
  LTNG: 'roof',
  WFIR: 'roof',
  CWAV: 'walls',
  HWAV: 'walls',
  WNTW: 'walls',
  ISTM: 'walls',
  IFLD: 'ground',
  CFLD: 'ground',
  TSUN: 'ground',
  ERQK: 'yard',
  LNDS: 'yard',
  AVLN: 'yard',
  VLCN: 'yard',
  DRGT: 'yard',
};

type Item = Pick<Finding | QuietRoom, 'kind' | 'hazard'>;

/** Total over every finding and quiet room kind (02:3.2). */
export function roomFor(item: Item): Room {
  switch (item.kind) {
    case 'service-line':
    case 'radon':
      return 'basement';
    case 'flood-zone':
      return 'ground';
    case 'disaster-history':
      return 'attic';
    case 'hazard':
      return item.hazard ? HAZARD_ROOM[item.hazard] : 'yard';
  }
}

export const HAZARD_GHOST_NAMES: Readonly<Record<HazardCode, string>> = {
  HRCN: 'The Shutter Puller',
  SWND: 'The Gust at the Door',
  TRND: 'The Funnel in the Chimney',
  HAIL: 'The Roof Drummer',
  LTNG: 'The Spark on the Ridge',
  WFIR: 'The Smoke at the Eaves',
  CWAV: 'The Frost on the Glass',
  HWAV: 'The Heat in the Walls',
  WNTW: 'The Snow on the Sill',
  ISTM: 'The Ice on the Wires',
  IFLD: 'The Rising Water',
  CFLD: 'The Salt Tide',
  TSUN: 'The Long Wave',
  ERQK: 'The Shaking Ground',
  LNDS: 'The Sliding Hill',
  AVLN: 'The Snow Slide',
  VLCN: 'The Ash Fall',
  DRGT: 'The Dry Well',
};

/** The fixed ghost name for a finding (02:3.4). */
export function ghostName(f: Pick<Finding, 'kind' | 'hazard' | 'record'>): string {
  if (f.kind === 'service-line') return f.record.category === 'unknown' ? 'The Unnamed Pipe' : 'The Pipe Keeper';
  if (f.kind === 'radon') return 'The Cellar Breath';
  if (f.kind === 'flood-zone') return 'The Floorboard Tide';
  return f.hazard ? HAZARD_GHOST_NAMES[f.hazard] : 'The Unnamed Hazard';
}

/** The plain name of the record a quiet room checked (02:3.5). */
export function quietName(q: Pick<QuietRoom, 'kind' | 'record'>): string {
  if (q.kind === 'service-line') return 'Lead service line';
  if (q.kind === 'radon') return 'Radon zone';
  if (q.kind === 'flood-zone') return 'Flood zone';
  if (q.kind === 'disaster-history') return 'Disaster declarations';
  return typeof q.record.name === 'string' ? q.record.name : 'Hazard';
}

/** The motion class for a ghost: where the hazard enters the house (02:7.1). */
export function motionFor(f: Pick<Finding, 'kind' | 'hazard'>): string {
  if (f.kind === 'service-line') return 'm-drip';
  if (f.kind === 'radon') return 'm-seep';
  if (f.kind === 'flood-zone') return 'm-rise';
  switch (f.hazard) {
    case 'HRCN':
      return 'm-tug';
    case 'SWND':
    case 'TRND':
      return 'm-sway';
    case 'WFIR':
    case 'VLCN':
      return 'm-smoke';
    case 'IFLD':
    case 'CFLD':
    case 'TSUN':
      return 'm-rise';
    case 'ERQK':
    case 'LNDS':
    case 'AVLN':
      return 'm-shake';
    case 'HAIL':
      return 'm-hail';
    case 'LTNG':
      return 'm-flicker';
    default:
      return 'm-drift';
  }
}
