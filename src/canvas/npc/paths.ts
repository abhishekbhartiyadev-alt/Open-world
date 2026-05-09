/* Hand-authored polylines (closed loops) used by useRailFollower.
   All `[x, y, z]`. Sidewalks set y=0.02 to sit on pavement.
   Ring lane y=0.02. Air paths use real altitude. */

export type Path = ReadonlyArray<readonly [number, number, number]>;

const SIDEWALK_OFFSET = 5.6; // distance from world centerline to sidewalk strip center
const RING_INNER = 46;       // ring road inner radius (around outer at 50)
const RING_OFFSET = 2.4;     // lane offset from ring centerline (left lane)

/* ── 4 sidewalk loops along the central cross. Each loop is a long thin
      rectangle: an entity walks down one side and back the other side
      of the same sidewalk strip, U-turning at the ends. */
function sidewalkLoop(
  axis: 'x' | 'z',
  side: 1 | -1,
  half = 38,
  inner = SIDEWALK_OFFSET - 0.7,
  outer = SIDEWALK_OFFSET + 0.7,
): Path {
  const a = side * inner;
  const b = side * outer;
  if (axis === 'x') {
    return [
      [-half, 0.02, a], [half, 0.02, a],
      [half, 0.02, b], [-half, 0.02, b],
    ];
  }
  return [
    [a, 0.02, -half], [a, 0.02, half],
    [b, 0.02, half], [b, 0.02, -half],
  ];
}

export const SIDEWALKS = {
  northX: sidewalkLoop('x', -1),
  southX: sidewalkLoop('x', 1),
  eastZ:  sidewalkLoop('z', 1),
  westZ:  sidewalkLoop('z', -1),
};

/* ── Outer ring road clockwise loop (cars). */
export function ringPath(): Path {
  const r = RING_INNER + RING_OFFSET;
  const segs = 48;
  const out: Array<readonly [number, number, number]> = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    out.push([Math.sin(a) * r, 0.6, Math.cos(a) * r] as const);
  }
  return out;
}

/* ── Plaza dog ovals — small rounded loops centered on plaza. */
export function plazaOval(cx: number, cz: number, rx: number, rz: number): Path {
  const segs = 24;
  const out: Array<readonly [number, number, number]> = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    out.push([cx + Math.sin(a) * rx, 0.02, cz + Math.cos(a) * rz] as const);
  }
  return out;
}

/* ── Bird figure-8 (parametric lemniscate-ish) at altitude. */
export function figure8(cx: number, cz: number, size: number, y: number): Path {
  const segs = 48;
  const out: Array<readonly [number, number, number]> = [];
  for (let i = 0; i < segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    // classic figure-8 / lemniscate of Bernoulli scaled
    const x = (size * Math.cos(t)) / (1 + Math.sin(t) * Math.sin(t));
    const z = (size * Math.sin(t) * Math.cos(t)) / (1 + Math.sin(t) * Math.sin(t));
    out.push([cx + x, y + Math.sin(t * 2) * 0.6, cz + z] as const);
  }
  return out;
}

/* ── Seagull wide outer circle. */
export function outerCircle(r: number, y: number): Path {
  const segs = 48;
  const out: Array<readonly [number, number, number]> = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    out.push([Math.sin(a) * r, y + Math.sin(a * 3) * 0.7, Math.cos(a) * r] as const);
  }
  return out;
}

/* ── Squirrel short ground bursts: tight loops between two tree spots. */
export function squirrelLoop(p1: [number, number], p2: [number, number]): Path {
  // tiny rectangle hugging both points
  const [x1, z1] = p1;
  const [x2, z2] = p2;
  return [
    [x1, 0.02, z1],
    [x2, 0.02, z2],
    [x2 + 0.6, 0.02, z2 + 0.4],
    [x1 + 0.6, 0.02, z1 + 0.4],
  ];
}

/* ── Grid-aware sidewalk loops, one per axis-aligned grid road.
   Computed from STREET_LAYOUT so paths stay aligned with the visible grid. */
import { STREET_LAYOUT } from '../street/streetLayout';
import { SIDEWALK_W as GRID_SIDEWALK_W } from '../../data/street';

export function gridSidewalkLoops(): Path[] {
  const loops: Path[] = [];
  for (const r of STREET_LAYOUT.roads) {
    const sidewalkOffset = r.width / 2 + GRID_SIDEWALK_W / 2;
    const half = r.length / 2 - 2;
    if (r.axis === 'x') {
      const lc = r.lineCoord;
      const a = lc + sidewalkOffset;
      const b = lc + sidewalkOffset + 0.6;
      loops.push([
        [-half, 0.02, a], [half, 0.02, a],
        [half, 0.02, b], [-half, 0.02, b],
      ]);
    } else {
      const lc = r.lineCoord;
      const a = lc + sidewalkOffset;
      const b = lc + sidewalkOffset + 0.6;
      loops.push([
        [a, 0.02, -half], [a, 0.02, half],
        [b, 0.02, half], [b, 0.02, -half],
      ]);
    }
  }
  return loops;
}
