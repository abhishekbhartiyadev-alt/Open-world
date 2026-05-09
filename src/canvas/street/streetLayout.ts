import {
  BLOCK_PITCH,
  MAIN_ROAD_W,
  SIDE_ROAD_W,
  SIDEWALK_W,
  GRID_INDICES,
  AVENUE_INDICES,
  TOWER_BAND_INNER,
  TOWER_BAND_OUTER,
  PLAZA_RESERVE_RADIUS,
} from '../../data/street';
import { HOSPITAL_POS } from '../../data/boundary';
import { GANG_TURFS } from '../../data/bots';

export interface RoadSegment {
  axis: 'x' | 'z';
  lineCoord: number;
  width: number;
  isAvenue: boolean;
  length: number;
}

export interface Intersection {
  x: number;
  z: number;
  widthX: number;
  widthZ: number;
  isMain: boolean;
}

export type Reservation = 'plaza' | 'hospital' | 'turf' | 'tower' | null;

export interface Plot {
  cx: number;
  cz: number;
  halfX: number;
  halfZ: number;
  reserved: Reservation;
}

export interface StreetLayout {
  roads: RoadSegment[];
  intersections: Intersection[];
  plots: Plot[];
}

export function roadWidthForIndex(idx: number): number {
  return AVENUE_INDICES.has(idx) ? MAIN_ROAD_W : SIDE_ROAD_W;
}

function plotReservation(cx: number, cz: number): Reservation {
  const r = Math.hypot(cx, cz);
  if (r < PLAZA_RESERVE_RADIUS) return 'plaza';
  if (
    Math.hypot(cx - HOSPITAL_POS[0], cz - HOSPITAL_POS[2]) <
    BLOCK_PITCH * 0.7
  ) {
    return 'hospital';
  }
  for (const t of GANG_TURFS) {
    if (Math.hypot(cx - t.pos[0], cz - t.pos[2]) < BLOCK_PITCH * 0.6) {
      return 'turf';
    }
  }
  if (r >= TOWER_BAND_INNER && r <= TOWER_BAND_OUTER) return 'tower';
  return null;
}

export function buildStreetLayout(): StreetLayout {
  const fullExtent =
    (GRID_INDICES[GRID_INDICES.length - 1] - GRID_INDICES[0]) * BLOCK_PITCH;
  const roads: RoadSegment[] = [];
  for (const idx of GRID_INDICES) {
    const w = roadWidthForIndex(idx);
    const isAvenue = AVENUE_INDICES.has(idx);
    roads.push({
      axis: 'x',
      lineCoord: idx * BLOCK_PITCH,
      width: w,
      isAvenue,
      length: fullExtent,
    });
    roads.push({
      axis: 'z',
      lineCoord: idx * BLOCK_PITCH,
      width: w,
      isAvenue,
      length: fullExtent,
    });
  }

  const intersections: Intersection[] = [];
  for (const ix of GRID_INDICES) {
    for (const iz of GRID_INDICES) {
      const isMain = AVENUE_INDICES.has(ix) && AVENUE_INDICES.has(iz);
      intersections.push({
        x: ix * BLOCK_PITCH,
        z: iz * BLOCK_PITCH,
        widthX: roadWidthForIndex(iz),
        widthZ: roadWidthForIndex(ix),
        isMain,
      });
    }
  }

  const plots: Plot[] = [];
  for (let i = 0; i < GRID_INDICES.length - 1; i++) {
    for (let j = 0; j < GRID_INDICES.length - 1; j++) {
      const ixA = GRID_INDICES[j];
      const ixB = GRID_INDICES[j + 1];
      const izA = GRID_INDICES[i];
      const izB = GRID_INDICES[i + 1];
      const cx = ((ixA + ixB) / 2) * BLOCK_PITCH;
      const cz = ((izA + izB) / 2) * BLOCK_PITCH;
      const halfX =
        (BLOCK_PITCH -
          (roadWidthForIndex(ixA) / 2 + roadWidthForIndex(ixB) / 2) -
          2 * SIDEWALK_W) /
        2;
      const halfZ =
        (BLOCK_PITCH -
          (roadWidthForIndex(izA) / 2 + roadWidthForIndex(izB) / 2) -
          2 * SIDEWALK_W) /
        2;
      plots.push({ cx, cz, halfX, halfZ, reserved: plotReservation(cx, cz) });
    }
  }

  return { roads, intersections, plots };
}

export const STREET_LAYOUT = buildStreetLayout();
