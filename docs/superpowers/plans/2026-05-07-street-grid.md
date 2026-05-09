# Street Grid Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 6-road skeleton in World.tsx with a procedural 7×7 Manhattan grid that defines real city blocks for buildings and NPCs to ride on top of.

**Architecture:** Pure-data layout module (`streetLayout.ts`) is the single source of truth. Three React components consume it: `StreetGrid` (asphalt + decals), `StreetProps` (lamps/hydrants/planters), and the existing `MidCityBlocks` / `FillerBuildings` / `paths.ts` (refactored to read plots from layout). All decoration uses `<Instances>` from drei to keep draw calls bounded.

**Tech Stack:** React 18, TypeScript, @react-three/fiber, @react-three/rapier, @react-three/drei (`Instances`/`Instance`).

**No test framework in this project** — verification is `npm run build` (TypeScript + Vite) and `npm run dev` visual smoke. Each task ends with build + (where relevant) visual check.

**Reference spec:** `docs/superpowers/specs/2026-05-07-street-grid-design.md`.

---

## Task 1: Grid constants

**Files:**
- Create: `src/data/street.ts`

- [ ] **Step 1: Create `src/data/street.ts`**

```ts
/* Single source of truth for the street grid. Consumed by streetLayout.ts,
   StreetGrid.tsx, StreetProps.tsx, MidCityBlocks.tsx, FillerBuildings.tsx,
   and paths.ts. */

export const BLOCK_PITCH = 30;          // road centerline to road centerline
export const MAIN_ROAD_W = 12;          // width of main avenues
export const SIDE_ROAD_W = 8;           // width of side streets
export const SIDEWALK_W = 1.6;          // width per sidewalk strip (one side)

/* Grid line indices on each axis. Multiply by BLOCK_PITCH for world coord.
   7 lines per axis → 6×6 = 36 plots. */
export const GRID_INDICES: ReadonlyArray<number> = [-3, -2, -1, 0, 1, 2, 3];

/* Indices that are main avenues (wider, lane-marked). The center cross only. */
export const AVENUE_INDICES: ReadonlySet<number> = new Set([0]);

/* HiTechCity ring band — plots whose center falls inside this radius range
   are reserved (towers already occupy that visual space). */
export const TOWER_BAND_INNER = 51;
export const TOWER_BAND_OUTER = 113;

/* Plaza covers the four innermost plots around origin. */
export const PLAZA_RESERVE_RADIUS = BLOCK_PITCH; // ~30u (covers (±15, ±15) plot centers)
```

- [ ] **Step 2: Build to verify TypeScript clean**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npx tsc --noEmit`
Expected: no errors (file is unused so far, just type-checks).

---

## Task 2: Street layout (pure data)

**Files:**
- Create: `src/canvas/street/streetLayout.ts`

- [ ] **Step 1: Create `src/canvas/street/streetLayout.ts`**

```ts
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
  lineCoord: number;   // x=const for axis 'z', z=const for axis 'x'
  width: number;
  isAvenue: boolean;
  length: number;      // full extent across map
}

export interface Intersection {
  x: number;
  z: number;
  widthX: number;      // width of the road running along the X axis here
  widthZ: number;      // width of the road running along the Z axis here
  isMain: boolean;     // both incoming roads are avenues
}

export type Reservation =
  | 'plaza'
  | 'hospital'
  | 'turf'
  | 'tower'
  | null;

export interface Plot {
  cx: number;
  cz: number;
  halfX: number;       // half width of usable plot interior (excludes road + sidewalk)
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
  const fullExtent = (GRID_INDICES[GRID_INDICES.length - 1] - GRID_INDICES[0]) * BLOCK_PITCH;
  const roads: RoadSegment[] = [];
  for (const idx of GRID_INDICES) {
    const w = roadWidthForIndex(idx);
    const isAvenue = AVENUE_INDICES.has(idx);
    roads.push({ axis: 'x', lineCoord: idx * BLOCK_PITCH, width: w, isAvenue, length: fullExtent });
    roads.push({ axis: 'z', lineCoord: idx * BLOCK_PITCH, width: w, isAvenue, length: fullExtent });
  }

  const intersections: Intersection[] = [];
  for (const ix of GRID_INDICES) {
    for (const iz of GRID_INDICES) {
      const isMain = AVENUE_INDICES.has(ix) && AVENUE_INDICES.has(iz);
      intersections.push({
        x: ix * BLOCK_PITCH,
        z: iz * BLOCK_PITCH,
        widthX: roadWidthForIndex(iz),  // east-west road at this z
        widthZ: roadWidthForIndex(ix),  // north-south road at this x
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
          2 * SIDEWALK_W) / 2;
      const halfZ =
        (BLOCK_PITCH -
          (roadWidthForIndex(izA) / 2 + roadWidthForIndex(izB) / 2) -
          2 * SIDEWALK_W) / 2;
      plots.push({ cx, cz, halfX, halfZ, reserved: plotReservation(cx, cz) });
    }
  }

  return { roads, intersections, plots };
}

/* Stable instance shared across consumers. Cheap to call repeatedly because
   data is small and deterministic; callers should still useMemo. */
export const STREET_LAYOUT = buildStreetLayout();
```

- [ ] **Step 2: Build to verify**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npx tsc --noEmit`
Expected: no errors.

---

## Task 3: StreetGrid renderer

**Files:**
- Create: `src/canvas/street/StreetGrid.tsx`

- [ ] **Step 1: Create `src/canvas/street/StreetGrid.tsx`**

```tsx
import { useMemo } from 'react';
import { Instances, Instance } from '@react-three/drei';
import { STREET_LAYOUT, type RoadSegment } from './streetLayout';
import { SIDEWALK_W } from '../../data/street';

const ASPHALT_COLOR = '#1d1f25';
const SIDEWALK_COLOR = '#c2c5cc';
const CURB_COLOR = '#0d1018';
const DASH_COLOR = '#f5c842';
const CROSSWALK_COLOR = '#eef1f7';

const Y_ASPHALT = 0.012;
const Y_SIDEWALK = 0.020;
const Y_CURB = 0.022;
const Y_DASH = 0.014;
const Y_CROSSWALK = 0.015;

interface RoadPlane {
  pos: [number, number, number];
  size: [number, number]; // width along X, depth along Z
}

interface SidewalkPlane {
  pos: [number, number, number];
  size: [number, number];
}

interface DashInst {
  pos: [number, number, number];
  rotY: number;
  scale: [number, number]; // x, z scale on a 1x1 plane
}

interface CrosswalkInst {
  pos: [number, number, number];
  rotY: number;
}

function buildAsphaltPlanes(): RoadPlane[] {
  const out: RoadPlane[] = [];
  for (const r of STREET_LAYOUT.roads) {
    if (r.axis === 'x') {
      out.push({ pos: [0, Y_ASPHALT, r.lineCoord], size: [r.length, r.width] });
    } else {
      out.push({ pos: [r.lineCoord, Y_ASPHALT, 0], size: [r.width, r.length] });
    }
  }
  return out;
}

function buildSidewalkPlanes(): SidewalkPlane[] {
  const out: SidewalkPlane[] = [];
  for (const r of STREET_LAYOUT.roads) {
    if (r.axis === 'x') {
      out.push({
        pos: [0, Y_SIDEWALK, r.lineCoord + r.width / 2 + SIDEWALK_W / 2],
        size: [r.length, SIDEWALK_W],
      });
      out.push({
        pos: [0, Y_SIDEWALK, r.lineCoord - r.width / 2 - SIDEWALK_W / 2],
        size: [r.length, SIDEWALK_W],
      });
    } else {
      out.push({
        pos: [r.lineCoord + r.width / 2 + SIDEWALK_W / 2, Y_SIDEWALK, 0],
        size: [SIDEWALK_W, r.length],
      });
      out.push({
        pos: [r.lineCoord - r.width / 2 - SIDEWALK_W / 2, Y_SIDEWALK, 0],
        size: [SIDEWALK_W, r.length],
      });
    }
  }
  return out;
}

function buildCurbPlanes(): SidewalkPlane[] {
  const CURB_T = 0.1;
  const out: SidewalkPlane[] = [];
  for (const r of STREET_LAYOUT.roads) {
    if (r.axis === 'x') {
      out.push({ pos: [0, Y_CURB, r.lineCoord + r.width / 2], size: [r.length, CURB_T] });
      out.push({ pos: [0, Y_CURB, r.lineCoord - r.width / 2], size: [r.length, CURB_T] });
    } else {
      out.push({ pos: [r.lineCoord + r.width / 2, Y_CURB, 0], size: [CURB_T, r.length] });
      out.push({ pos: [r.lineCoord - r.width / 2, Y_CURB, 0], size: [CURB_T, r.length] });
    }
  }
  return out;
}

/* Lane dashes: one short rectangle per dash. Only on main avenues, only on
   straight segments (gaps near intersections so it reads correctly). */
function buildDashInstances(): DashInst[] {
  const DASH_LEN = 1.6;
  const DASH_GAP = 1.4;
  const STEP = DASH_LEN + DASH_GAP;
  const INTERSECTION_GAP = 7; // skip dashes within ±7u of any cross-road
  const out: DashInst[] = [];
  const intersectionLines = STREET_LAYOUT.roads
    .map((r) => r.lineCoord)
    .filter((_, i, a) => a.indexOf(_) === i);

  for (const r of STREET_LAYOUT.roads) {
    if (!r.isAvenue) continue;
    const half = r.length / 2;
    for (let t = -half + STEP / 2; t <= half - STEP / 2; t += STEP) {
      // skip near intersections
      let near = false;
      for (const lc of intersectionLines) {
        if (Math.abs(t - lc) < INTERSECTION_GAP) {
          near = true;
          break;
        }
      }
      if (near) continue;
      if (r.axis === 'x') {
        out.push({
          pos: [t, Y_DASH, r.lineCoord],
          rotY: 0,
          scale: [DASH_LEN, 0.18],
        });
      } else {
        out.push({
          pos: [r.lineCoord, Y_DASH, t],
          rotY: 0,
          scale: [0.18, DASH_LEN],
        });
      }
    }
  }
  return out;
}

/* Crosswalk: 6 stripes per arm. We emit one Instance per stripe.
   For every intersection, emit 4 arms (N/S/E/W). */
function buildCrosswalkInstances(): CrosswalkInst[] {
  const STRIPES = 6;
  const STRIPE_W = 0.55;
  const STRIPE_GAP = 0.4;
  const TOTAL = STRIPES * STRIPE_W + (STRIPES - 1) * STRIPE_GAP;
  const out: CrosswalkInst[] = [];
  for (const it of STREET_LAYOUT.intersections) {
    // For each of the 4 arms, place stripes perpendicular to road direction.
    const arms: Array<{ ax: 'x' | 'z'; sign: 1 | -1 }> = [
      { ax: 'x', sign: 1 },
      { ax: 'x', sign: -1 },
      { ax: 'z', sign: 1 },
      { ax: 'z', sign: -1 },
    ];
    for (const arm of arms) {
      // crosswalk centered just past the curb on this arm
      const offset =
        (arm.ax === 'x' ? it.widthX : it.widthZ) / 2 + 0.6 + 0.6;
      const baseX = arm.ax === 'z' ? it.x + arm.sign * offset : it.x;
      const baseZ = arm.ax === 'x' ? it.z + arm.sign * offset : it.z;
      for (let s = 0; s < STRIPES; s++) {
        const o =
          -TOTAL / 2 + s * (STRIPE_W + STRIPE_GAP) + STRIPE_W / 2;
        const px = arm.ax === 'x' ? baseX + o : baseX;
        const pz = arm.ax === 'z' ? baseZ + o : baseZ;
        out.push({
          pos: [px, Y_CROSSWALK, pz],
          rotY: arm.ax === 'x' ? 0 : Math.PI / 2,
        });
      }
    }
  }
  return out;
}

export default function StreetGrid() {
  const asphalt = useMemo(buildAsphaltPlanes, []);
  const sidewalks = useMemo(buildSidewalkPlanes, []);
  const curbs = useMemo(buildCurbPlanes, []);
  const dashes = useMemo(buildDashInstances, []);
  const crosswalks = useMemo(buildCrosswalkInstances, []);

  return (
    <group>
      {/* asphalt — 14 planes, one per road line (cheap, no instancing needed) */}
      {asphalt.map((p, i) => (
        <mesh key={`a-${i}`} position={p.pos} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={p.size} />
          <meshStandardMaterial color={ASPHALT_COLOR} roughness={0.95} metalness={0.05} />
        </mesh>
      ))}

      {/* sidewalks — 28 planes */}
      {sidewalks.map((p, i) => (
        <mesh key={`s-${i}`} position={p.pos} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={p.size} />
          <meshStandardMaterial color={SIDEWALK_COLOR} roughness={1} />
        </mesh>
      ))}

      {/* curbs — 28 thin basic planes */}
      {curbs.map((p, i) => (
        <mesh key={`c-${i}`} position={p.pos} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={p.size} />
          <meshBasicMaterial color={CURB_COLOR} toneMapped={false} />
        </mesh>
      ))}

      {/* lane dashes — instanced (one shared 1×1 plane geometry, transformed) */}
      <Instances limit={Math.max(1, dashes.length)}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={DASH_COLOR} toneMapped={false} />
        {dashes.map((d, i) => (
          <Instance
            key={`d-${i}`}
            position={d.pos}
            rotation={[-Math.PI / 2, 0, d.rotY]}
            scale={[d.scale[0], d.scale[1], 1]}
          />
        ))}
      </Instances>

      {/* crosswalk stripes — instanced */}
      <Instances limit={Math.max(1, crosswalks.length)}>
        <planeGeometry args={[0.55, 4.5]} />
        <meshBasicMaterial color={CROSSWALK_COLOR} toneMapped={false} />
        {crosswalks.map((c, i) => (
          <Instance
            key={`x-${i}`}
            position={c.pos}
            rotation={[-Math.PI / 2, 0, c.rotY]}
          />
        ))}
      </Instances>
    </group>
  );
}
```

- [ ] **Step 2: Build to verify**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npx tsc --noEmit`
Expected: no errors.

---

## Task 4: StreetProps (lamps, hydrants, planters)

**Files:**
- Create: `src/canvas/street/StreetProps.tsx`

- [ ] **Step 1: Create `src/canvas/street/StreetProps.tsx`**

```tsx
import { useMemo } from 'react';
import { Instances, Instance } from '@react-three/drei';
import { STREET_LAYOUT } from './streetLayout';
import { SIDEWALK_W } from '../../data/street';

const LAMP_POLE_COLOR = '#1c1f25';
const LAMP_HEAD_COLOR = '#0e1117';
const LAMP_GLOW_COLOR = '#ffb24a';
const HYDRANT_COLOR = '#d62a2a';
const PLANTER_BOX_COLOR = '#7a6a52';
const PLANTER_LEAF_COLOR = '#3f8d4a';

interface CornerSpot {
  x: number;
  z: number;
  cornerSign: [1 | -1, 1 | -1];
}

function intersectionCorners(): CornerSpot[] {
  const out: CornerSpot[] = [];
  for (const it of STREET_LAYOUT.intersections) {
    const offX = it.widthZ / 2 + SIDEWALK_W * 0.55;
    const offZ = it.widthX / 2 + SIDEWALK_W * 0.55;
    for (const sx of [1, -1] as const) {
      for (const sz of [1, -1] as const) {
        out.push({ x: it.x + sx * offX, z: it.z + sz * offZ, cornerSign: [sx, sz] });
      }
    }
  }
  return out;
}

export default function StreetProps() {
  const corners = useMemo(intersectionCorners, []);
  // lamps: every corner
  const lamps = corners;
  // hydrants: every other intersection (deterministic by hashed position)
  const hydrants = useMemo(
    () =>
      corners.filter((c, i) => i % 7 === 0).slice(0, 24),
    [corners],
  );
  // planters: only at main intersections
  const planters = useMemo(
    () =>
      STREET_LAYOUT.intersections
        .filter((it) => it.isMain)
        .flatMap((it) => {
          const off = it.widthZ / 2 + SIDEWALK_W + 1.5;
          return [
            [it.x + off, it.z + off],
            [it.x - off, it.z + off],
            [it.x + off, it.z - off],
            [it.x - off, it.z - off],
          ] as Array<[number, number]>;
        }),
    [],
  );

  return (
    <group>
      {/* LAMP POLES — instanced thin cylinder */}
      <Instances limit={Math.max(1, lamps.length)}>
        <cylinderGeometry args={[0.08, 0.12, 4.0, 6]} />
        <meshStandardMaterial color={LAMP_POLE_COLOR} roughness={0.6} metalness={0.5} />
        {lamps.map((c, i) => (
          <Instance key={`lp-${i}`} position={[c.x, 2.0, c.z]} />
        ))}
      </Instances>

      {/* LAMP HEADS — instanced box */}
      <Instances limit={Math.max(1, lamps.length)}>
        <boxGeometry args={[0.5, 0.18, 0.4]} />
        <meshStandardMaterial color={LAMP_HEAD_COLOR} metalness={0.4} />
        {lamps.map((c, i) => (
          <Instance
            key={`lh-${i}`}
            position={[
              c.x + c.cornerSign[0] * 0.55,
              3.92,
              c.z + c.cornerSign[1] * 0.55,
            ]}
          />
        ))}
      </Instances>

      {/* LAMP GLOW — instanced flat box, basic material */}
      <Instances limit={Math.max(1, lamps.length)}>
        <boxGeometry args={[0.42, 0.08, 0.32]} />
        <meshBasicMaterial color={LAMP_GLOW_COLOR} toneMapped={false} />
        {lamps.map((c, i) => (
          <Instance
            key={`lg-${i}`}
            position={[
              c.x + c.cornerSign[0] * 0.55,
              3.78,
              c.z + c.cornerSign[1] * 0.55,
            ]}
          />
        ))}
      </Instances>

      {/* HYDRANTS — instanced sphere body */}
      <Instances limit={Math.max(1, hydrants.length)}>
        <cylinderGeometry args={[0.18, 0.22, 0.7, 8]} />
        <meshStandardMaterial color={HYDRANT_COLOR} roughness={0.7} />
        {hydrants.map((c, i) => (
          <Instance key={`hy-${i}`} position={[c.x, 0.35, c.z]} />
        ))}
      </Instances>

      {/* PLANTERS — instanced box body */}
      <Instances limit={Math.max(1, planters.length)}>
        <boxGeometry args={[1.6, 0.7, 1.6]} />
        <meshStandardMaterial color={PLANTER_BOX_COLOR} roughness={0.95} />
        {planters.map((p, i) => (
          <Instance key={`pb-${i}`} position={[p[0], 0.35, p[1]]} />
        ))}
      </Instances>

      {/* PLANTER LEAVES — instanced low-poly icosahedron */}
      <Instances limit={Math.max(1, planters.length)}>
        <icosahedronGeometry args={[0.4, 0]} />
        <meshStandardMaterial color={PLANTER_LEAF_COLOR} roughness={1} />
        {planters.map((p, i) => (
          <Instance key={`pl-${i}`} position={[p[0], 1.0, p[1]]} />
        ))}
      </Instances>
    </group>
  );
}
```

- [ ] **Step 2: Build to verify**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npx tsc --noEmit`
Expected: no errors.

---

## Task 5: Strip World.tsx of hand-authored roads

**Files:**
- Modify: `src/canvas/World.tsx`

- [ ] **Step 1: Replace `World.tsx` with this slimmed-down version**

```tsx
import { RigidBody } from '@react-three/rapier';
import { useMemo } from 'react';

const BLOCK = 100; // boundary wall extent (kept large; MountainRing is the real boundary)

function Tree({ position, scale }: { position: [number, number, number]; scale: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 1.1, 6]} />
        <meshStandardMaterial color="#5a3b22" roughness={1} />
      </mesh>
      <mesh castShadow position={[0, 1.7, 0]}>
        <icosahedronGeometry args={[1.0, 0]} />
        <meshStandardMaterial color="#3f7d40" roughness={1} />
      </mesh>
      <mesh castShadow position={[0.4, 2.1, 0.1]}>
        <icosahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial color="#4d9050" roughness={1} />
      </mesh>
    </group>
  );
}

function Bench({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh castShadow position={[0, 0.45, 0]}>
        <boxGeometry args={[1.7, 0.1, 0.5]} />
        <meshStandardMaterial color="#6e4a2c" roughness={1} />
      </mesh>
      <mesh castShadow position={[0, 0.7, -0.18]}>
        <boxGeometry args={[1.7, 0.45, 0.05]} />
        <meshStandardMaterial color="#6e4a2c" roughness={1} />
      </mesh>
      {[-1, 1].map((sgn) => (
        <mesh key={sgn} castShadow position={[sgn * 0.7, 0.2, 0]}>
          <boxGeometry args={[0.08, 0.4, 0.5]} />
          <meshStandardMaterial color="#0a0c12" />
        </mesh>
      ))}
    </group>
  );
}

export default function World() {
  /* Trees clear of roads, plaza, spawn. With grid present, trees go in plot
     interiors that are reserved (plaza, hospital margin) or in the apron. */
  const trees = useMemo(() => {
    const arr: Array<{ pos: [number, number, number]; scale: number }> = [];
    const spots: Array<[number, number]> = [
      // outer apron between outermost grid road (±90) and boundary (~130)
      [-105, -105], [105, -105], [-105, 105], [105, 105],
      [-105, 0], [105, 0], [0, -105], [0, 105],
      [-105, -52], [105, -52], [-105, 52], [105, 52],
      [-52, -105], [52, -105], [-52, 105], [52, 105],
    ];
    spots.forEach(([x, z], i) => {
      arr.push({ pos: [x, 0, z], scale: 0.95 + ((i * 17) % 9) * 0.06 });
    });
    return arr;
  }, []);

  return (
    <group>
      {/* GROUND — large green plane covers full map; grid asphalt sits on top */}
      <RigidBody type="fixed" colliders="cuboid" friction={1} restitution={0}>
        <mesh receiveShadow position={[0, -0.05, 0]}>
          <boxGeometry args={[BLOCK * 2, 0.1, BLOCK * 2]} />
          <meshStandardMaterial color="#5e8a4c" roughness={1} />
        </mesh>
      </RigidBody>

      {/* Central plaza — fits inside the central 12u main intersection.
          Plaza tile is 14×14 to slightly overhang sidewalk corners and read
          as a real plaza. */}
      <mesh receiveShadow position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#c4a878" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.019, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.5, 6.0, 48]} />
        <meshBasicMaterial color="#f5c842" toneMapped={false} />
      </mesh>
      <mesh receiveShadow position={[0, 0.4, 0]}>
        <cylinderGeometry args={[1.4, 1.6, 0.8, 24]} />
        <meshStandardMaterial color="#cdc1a4" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[1.2, 1.2, 0.1, 24]} />
        <meshStandardMaterial
          color="#5fe9ff"
          emissive="#5fe9ff"
          emissiveIntensity={0.6}
          transparent
          opacity={0.7}
        />
      </mesh>
      <mesh castShadow position={[0, 1.6, 0]}>
        <coneGeometry args={[0.35, 1.4, 6]} />
        <meshStandardMaterial color="#f5c842" emissive="#f5c842" emissiveIntensity={0.6} />
      </mesh>

      {/* TREES — apron only; grid + buildings own the interior */}
      {trees.map((t, i) => (
        <Tree key={i} position={t.pos} scale={t.scale} />
      ))}

      {/* BENCHES around plaza */}
      <Bench position={[0, 0, 6.5]} />
      <Bench position={[0, 0, -6.5]} rotY={Math.PI} />
      <Bench position={[6.5, 0, 0]} rotY={-Math.PI / 2} />
      <Bench position={[-6.5, 0, 0]} rotY={Math.PI / 2} />

      {/* invisible boundary walls (kept) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh visible={false} position={[BLOCK, 5, 0]}>
          <boxGeometry args={[1, 12, BLOCK * 2]} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh visible={false} position={[-BLOCK, 5, 0]}>
          <boxGeometry args={[1, 12, BLOCK * 2]} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh visible={false} position={[0, 5, BLOCK]}>
          <boxGeometry args={[BLOCK * 2, 12, 1]} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh visible={false} position={[0, 5, -BLOCK]}>
          <boxGeometry args={[BLOCK * 2, 12, 1]} />
        </mesh>
      </RigidBody>
    </group>
  );
}
```

- [ ] **Step 2: Build**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npx tsc --noEmit`
Expected: no errors.

---

## Task 6: Wire StreetGrid + StreetProps into GameCanvas

**Files:**
- Modify: `src/canvas/GameCanvas.tsx`

- [ ] **Step 1: Add imports**

Open `src/canvas/GameCanvas.tsx`. After the existing `import MountainRing from './boundary/MountainRing';` line, add:

```tsx
import StreetGrid from './street/StreetGrid';
import StreetProps from './street/StreetProps';
```

- [ ] **Step 2: Render StreetGrid + StreetProps inside `<Physics>`**

In the Physics block, change:

```tsx
<Physics gravity={[0, -20, 0]}>
  <World />
  <MountainRing />
```

to:

```tsx
<Physics gravity={[0, -20, 0]}>
  <World />
  <StreetGrid />
  <StreetProps />
  <MountainRing />
```

- [ ] **Step 3: Build**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npx tsc --noEmit`
Expected: no errors.

---

## Task 7: Refactor MidCityBlocks onto plot grid

**Files:**
- Modify: `src/canvas/filler/MidCityBlocks.tsx`

- [ ] **Step 1: Replace `MidCityBlocks.tsx` with grid-driven placement**

```tsx
import { useMemo } from 'react';
import { RigidBody } from '@react-three/rapier';
import { STREET_LAYOUT, type Plot } from '../street/streetLayout';

interface SubBuilding {
  pos: [number, number, number];
  rotY: number;
  w: number;
  d: number;
  h: number;
  bodyColor: string;
  bandColor: string;
  hasAwning: boolean;
}

const BODY_TONES = ['#1a1f2c', '#22293a', '#15192a', '#2a2236', '#1d2530', '#332238'];
const BAND_TONES = ['#ff3d8a', '#5fe9ff', '#a78bff', '#ffd24a', '#7cf2c7', '#ff7a3a'];

function rand(seed: number): number {
  const s = Math.sin(seed * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

/* Subdivide a plot into a 2x2 grid of sub-plots, place 1 building per
   sub-plot with deterministic randomization. */
function buildingsForPlot(plot: Plot, plotId: number): SubBuilding[] {
  const out: SubBuilding[] = [];
  const subHalfX = plot.halfX / 2;
  const subHalfZ = plot.halfZ / 2;
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const subId = plotId * 13 + i * 5 + j;
      // ~15% chance to leave sub-plot empty for variety
      if (rand(subId * 41) < 0.15) continue;
      const cx = plot.cx + (j === 0 ? -subHalfX : subHalfX);
      const cz = plot.cz + (i === 0 ? -subHalfZ : subHalfZ);
      const padX = subHalfX * 0.85;
      const padZ = subHalfZ * 0.85;
      const w = Math.min(padX * 1.7, 4 + rand(subId * 11) * 3.5);
      const d = Math.min(padZ * 1.7, 4 + rand(subId * 13) * 3.5);
      const h = 6 + rand(subId * 17) * 16;
      out.push({
        pos: [cx, 0, cz],
        rotY: Math.floor(rand(subId * 19) * 4) * (Math.PI / 2),
        w,
        d,
        h,
        bodyColor: BODY_TONES[Math.floor(rand(subId * 23) * BODY_TONES.length)],
        bandColor: BAND_TONES[Math.floor(rand(subId * 29) * BAND_TONES.length)],
        hasAwning: rand(subId * 31) > 0.55,
      });
    }
  }
  return out;
}

function buildAllBuildings(): SubBuilding[] {
  const all: SubBuilding[] = [];
  STREET_LAYOUT.plots.forEach((plot, idx) => {
    if (plot.reserved !== null) return;
    all.push(...buildingsForPlot(plot, idx + 1));
  });
  return all;
}

function Block({ b }: { b: SubBuilding }) {
  const { w, d, h, bodyColor, bandColor, hasAwning } = b;
  return (
    <group position={b.pos} rotation={[0, b.rotY, 0]}>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={bodyColor} roughness={0.7} metalness={0.3} />
        </mesh>
      </RigidBody>
      <mesh position={[0, h + 0.15, 0]}>
        <boxGeometry args={[w + 0.3, 0.25, d + 0.3]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
      <mesh position={[0, h * 0.55, d / 2 + 0.04]}>
        <boxGeometry args={[w * 0.92, 0.12, 0.04]} />
        <meshBasicMaterial color={bandColor} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.6, d / 2 + 0.04]}>
        <planeGeometry args={[w * 0.7, 1.6]} />
        <meshBasicMaterial color={bandColor} transparent opacity={0.35} toneMapped={false} />
      </mesh>
      <mesh position={[0, h * 0.78, d / 2 + 0.04]}>
        <planeGeometry args={[w * 0.65, h * 0.18]} />
        <meshBasicMaterial color="#ffd28a" transparent opacity={0.25} toneMapped={false} />
      </mesh>
      {hasAwning && (
        <mesh position={[0, 2.8, d / 2 + 0.5]}>
          <boxGeometry args={[w * 0.85, 0.12, 0.9]} />
          <meshStandardMaterial color={bandColor} emissive={bandColor} emissiveIntensity={0.5} />
        </mesh>
      )}
      <mesh position={[w / 2 + 0.18, h * 0.4, 0.5]}>
        <boxGeometry args={[0.32, 0.4, 0.5]} />
        <meshStandardMaterial color="#a4a8b3" />
      </mesh>
    </group>
  );
}

export default function MidCityBlocks() {
  const blocks = useMemo(buildAllBuildings, []);
  return (
    <group>
      {blocks.map((b, i) => (
        <Block key={i} b={b} />
      ))}
    </group>
  );
}
```

- [ ] **Step 2: Build**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npx tsc --noEmit`
Expected: no errors.

---

## Task 8: Refactor FillerBuildings onto plot grid

**Files:**
- Modify: `src/canvas/filler/FillerBuildings.tsx`

- [ ] **Step 1: Replace the FILLERS array with a plot-based picker; keep existing Apartment/Shop2Story/Office archetype components untouched**

Open `src/canvas/filler/FillerBuildings.tsx`. Replace the `FILLERS` constant and the default export. Keep `Apartment`, `Shop2Story`, `Office`, and `FillerOne` definitions exactly as they are.

Replace this block:

```ts
const FILLERS: Filler[] = [
  { x: -16, z: -14, rotY: 0,            archetype: 'apartment', tint: '#cdb280' },
  { x: 16,  z: -14, rotY: 0,            archetype: 'shop2',     tint: '#dca473' },
  { x: -16, z: 14,  rotY: Math.PI,      archetype: 'office',    tint: '#a8b2c4' },
  { x: 16,  z: 14,  rotY: Math.PI,      archetype: 'apartment', tint: '#e0c79a' },
  { x: -15, z: -42, rotY: 0,            archetype: 'shop2',     tint: '#caa07a' },
  { x: 15,  z: -42, rotY: 0,            archetype: 'apartment', tint: '#b6a78a' },
  { x: -15, z: 42,  rotY: Math.PI,      archetype: 'office',    tint: '#c5b6a3' },
  { x: 15,  z: 42,  rotY: Math.PI,      archetype: 'shop2',     tint: '#d8b58c' },
  { x: -43, z: -20, rotY: Math.PI / 2,  archetype: 'apartment', tint: '#bda078' },
  { x: 43,  z: 20,  rotY: -Math.PI / 2, archetype: 'office',    tint: '#9ea7b8' },
];
```

with:

```ts
import { STREET_LAYOUT } from '../street/streetLayout';

const ARCHETYPES: Archetype[] = ['apartment', 'shop2', 'office'];
const TINTS: string[] = [
  '#cdb280', '#dca473', '#a8b2c4', '#e0c79a',
  '#caa07a', '#b6a78a', '#c5b6a3', '#d8b58c',
  '#bda078', '#9ea7b8',
];

function pickFillers(): Filler[] {
  // Pick the inner-ring plots whose center radius is below 50 and which are
  // not reserved. Place one hand-archetype in the center of each chosen plot,
  // facing the nearest road (rotY snapped to 0/π/2).
  const inner = STREET_LAYOUT.plots
    .map((p, i) => ({ p, i }))
    .filter(
      ({ p }) =>
        p.reserved === null && Math.hypot(p.cx, p.cz) < 50,
    );
  return inner.map(({ p, i }) => {
    const archetype = ARCHETYPES[i % ARCHETYPES.length];
    const tint = TINTS[i % TINTS.length];
    // face the road that is nearest the plot center
    const rotY =
      Math.abs(p.cx) > Math.abs(p.cz)
        ? p.cx > 0
          ? -Math.PI / 2
          : Math.PI / 2
        : p.cz > 0
        ? Math.PI
        : 0;
    return { x: p.cx, z: p.cz, rotY, archetype, tint };
  });
}

const FILLERS: Filler[] = pickFillers();
```

Also remove the top-of-file unused imports if any become unused after the refactor — `RigidBody` stays (used in the archetype components).

- [ ] **Step 2: Build**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npx tsc --noEmit`
Expected: no errors.

Note: FillerBuildings now overlaps with MidCityBlocks (both place buildings on the same inner plots). Resolve by giving FillerBuildings priority — make MidCityBlocks skip plots that FillerBuildings claimed.

- [ ] **Step 3: Make MidCityBlocks skip FillerBuildings plots**

Open `src/canvas/filler/MidCityBlocks.tsx`. Change `buildAllBuildings`:

```ts
function buildAllBuildings(): SubBuilding[] {
  const all: SubBuilding[] = [];
  // Skip plots that FillerBuildings already claims (inner ring, reserved=null,
  // r < 50). Identify by the same predicate FillerBuildings uses.
  STREET_LAYOUT.plots.forEach((plot, idx) => {
    if (plot.reserved !== null) return;
    if (Math.hypot(plot.cx, plot.cz) < 50) return; // owned by FillerBuildings
    all.push(...buildingsForPlot(plot, idx + 1));
  });
  return all;
}
```

(Note: with the tower band reserving outer plots and FillerBuildings owning inner-r<50 plots, MidCityBlocks effectively has nothing left to place. That's fine — the overall building density now comes from FillerBuildings on the inner ring + HiTechCity on the outer ring. MidCityBlocks becomes a no-op for v1; deletion deferred to a later cleanup task.)

- [ ] **Step 4: Build**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npx tsc --noEmit`
Expected: no errors.

---

## Task 9: Extend paths.ts with grid sidewalk loops

**Files:**
- Modify: `src/canvas/npc/paths.ts`

- [ ] **Step 1: Append new exports — keep existing `SIDEWALKS`, `ringPath`, etc. untouched**

Append to the bottom of `paths.ts`:

```ts
import { STREET_LAYOUT } from '../../canvas/street/streetLayout';
import { SIDEWALK_W } from '../../data/street';

/* One narrow rectangular loop along the inside edge of each grid road's
   sidewalk pair. Useful for grid-aware pedestrian spawners (life-layer phase). */
export function gridSidewalkLoops(): Path[] {
  const loops: Path[] = [];
  for (const r of STREET_LAYOUT.roads) {
    const sidewalkOffset = r.width / 2 + SIDEWALK_W / 2;
    const half = r.length / 2 - 2; // shrink to keep loops inside boundary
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
```

(The `SIDEWALKS` and `ringPath` exports stay — existing Pedestrians/Traffic spawners keep working unchanged.)

Wait — the import path needs adjustment. `paths.ts` is at `src/canvas/npc/paths.ts`. Use:

```ts
import { STREET_LAYOUT } from '../street/streetLayout';
import { SIDEWALK_W } from '../../data/street';
```

(Replace the import line in the snippet above with these correct relative paths.)

- [ ] **Step 2: Build**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npx tsc --noEmit`
Expected: no errors.

---

## Task 10: Final build + dev server smoke

- [ ] **Step 1: Production build**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npm run build`
Expected: `vite build` completes; only the pre-existing chunk-size warning is acceptable.

- [ ] **Step 2: Start dev server in background**

Run: `cd /Users/aryan/Documents/aryan/freelance/portfolio-game && npm run dev`
Expected: Vite dev server prints `Local: http://localhost:5173` (or similar). Note the port.

- [ ] **Step 3: Smoke checks (manual or visual)**

Open the URL. Verify:
1. Game loads, no console errors.
2. Player visible at spawn near plaza.
3. Look up — fountain present at origin, plaza tile present.
4. Walk to nearest sidewalk — sidewalks visible left/right of every road, curbs visible.
5. Look down a main avenue — yellow dashed center line visible, crosswalks at intersections.
6. From player viewpoint, count at least 4 visible buildings on the inner ring.
7. Drive a car (E to enter, WASD) — drive at least one full main avenue and one side street without hitting invisible geometry.
8. FPS ≥ pre-change baseline minus 5% (eyeball the smoothness; if obviously janky, apply mitigations from spec).

- [ ] **Step 4: Stop dev server**

When verified, terminate the dev server (Ctrl-C in terminal).

---

## Self-Review Notes

- Spec coverage: every section of the spec maps to a task above (constants → T1, layout → T2, render → T3+T4, World strip → T5, integration → T6, building refactor → T7+T8, paths → T9, verification → T10).
- Placeholder check: every step has concrete code or concrete commands.
- Type consistency: `Plot`, `RoadSegment`, `Intersection`, `STREET_LAYOUT`, `SIDEWALK_W`, `BLOCK_PITCH` names are consistent across all tasks.
- Known caveat documented: MidCityBlocks becomes effectively a no-op after Task 8 — flagged in the task and accepted for v1.
