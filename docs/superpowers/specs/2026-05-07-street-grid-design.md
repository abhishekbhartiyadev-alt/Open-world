# Street Grid — Phase 1 of City Realism Pivot

**Date:** 2026-05-07
**Status:** Approved (autonomous execution authorized)
**Phase:** 1 of 4 (grid → buildings v2 → life layer → atmosphere)

## Problem

Portfolio game world feels fake. Buildings repeat, streets feel empty, no life, atmosphere flat. World.tsx ships only a 6-road skeleton (center cross + ±50 ring); the rest is empty grass. Civilians and cars route on a tiny set of polylines while ~80% of the map has no road structure at all. Cities are roads first; a real-feeling city needs a real grid before anything else can ride on top.

## Goal (this phase only)

Replace the hand-authored 6-road skeleton with a procedural 7×7 Manhattan grid that:

1. Looks like a city ground plan from the air and from street level (asphalt, lane lines, sidewalks, crosswalks, curbs).
2. Defines 6×6 = 36 building plots that downstream phases (buildings v2, life layer) will use.
3. Stays under the existing browser perf budget (no new shadow casters, no per-frame allocations, draw calls bounded by `Instances`).
4. Wires existing buildings (`MidCityBlocks`, `FillerBuildings`) onto the grid plots so they stop looking randomly scattered.
5. Updates `paths.ts` so traffic and pedestrians follow grid streets, not just the old cross + ring.

Out of scope: building variety, NPC density, weather, sky, post-FX, traffic AI changes, intersection signals.

## Locked design parameters

- Layout: Manhattan, axis-aligned.
- Map radius: 130 (existing — unchanged).
- Block pitch: 30u (road centerline to road centerline).
- Grid extent: roads at x ∈ {−90, −60, −30, 0, 30, 60, 90} and z ∈ {−90, −60, −30, 0, 30, 60, 90}. Same on both axes. Outside the outermost road is grass apron up to MAP_RADIUS = 130.
- Road widths:
  - Main avenues (x = 0, z = 0): **12u** (preserves existing `|x|<6 / |z|<6` clearance used by `MidCityBlocks.pointBlocked`).
  - Side streets (the other six per axis): **8u**.
- Sidewalk: 1.6u wide each side, raised 0.02u (matches existing `SIDEWALK = 1.6` in World.tsx).
- Curb strip: 0.1u dark band along inside edge of each sidewalk (matches existing pattern).
- Plot size: 30u block − 8u road − 2×1.6u sidewalk = ~17u square. Around the 12u main avenues plots adjacent to those avenues are ~15u square. Acceptable for v1; downstream phases tune.
- Crosswalks: at every intersection, four arms.
- Lane dashes (yellow center line): only on main avenues; side streets get no dashes (cheap + reads as side streets).
- Materials: continue existing approach — `meshStandardMaterial` only on asphalt + sidewalks (already in World.tsx); decals (dashes, crosswalks, curbs) use `meshBasicMaterial` with `toneMapped={false}`. No new shadow casters.

## Architecture

```
src/canvas/
  World.tsx                ← shrinks: keeps ground, plaza, fountain, boundary walls only
  street/
    StreetGrid.tsx         ← NEW: top-level component rendering all roads, sidewalks,
                             curbs, dashes, crosswalks via Instances
    streetLayout.ts        ← NEW: pure data — produces road segments, intersections,
                             plot rects from grid params; consumed by StreetGrid
                             AND by MidCityBlocks/FillerBuildings/paths.ts
    StreetProps.tsx        ← NEW: street lamps, hydrants, planters at intersections —
                             instanced
  filler/
    MidCityBlocks.tsx      ← REFACTOR: drop random-radius placement; iterate plots
                             from streetLayout, place 1–2 buildings per plot
    FillerBuildings.tsx    ← REFACTOR: drop hardcoded FILLERS array; pick N plots
                             from streetLayout, place 1 hand-archetype each
  npc/
    paths.ts               ← EXTEND: add gridSidewalkLoops() and gridRingPath()
                             generated from streetLayout — additive, existing
                             SIDEWALKS/ringPath stay
src/data/
  street.ts                ← NEW: GRID constants (BLOCK_PITCH=30, MAIN_ROAD_W=12,
                             SIDE_ROAD_W=8, SIDEWALK_W=1.6, AVENUE_INDICES={0})
                             — single source of truth shared with streetLayout.ts
```

### Why split layout from rendering

`streetLayout.ts` returns plain data: `{ roads: Segment[], intersections: Vec2[], plots: Rect[], avenues: Set<number> }`. Both renderers (`StreetGrid`, `MidCityBlocks`) and the AI layer (`paths.ts`) consume the same data, so building plots and NPC sidewalks always agree with what the eye sees on the ground. No duplication of "where is the road" logic across files.

### Component responsibilities

- **streetLayout.ts** (pure, no React): given GRID_INDICES it returns Segments, Intersections, Plots. Memoizable, deterministic.
- **StreetGrid.tsx**: one component, four `<Instances>` groups: asphalt (per-road plane), sidewalks (per-road strip pair), dashes (per main-avenue segment), crosswalks (per intersection arm). Uses planeGeometry instanced — each instance is a transformed plane. Curbs as instanced thin planes.
- **StreetProps.tsx**: lamps at every intersection's 4 corners (instanced cylinders + boxes), hydrants every other intersection, planters at major intersection corners only. Total instances: ~200 lamps, ~25 hydrants, ~16 planters — all 3 instanced groups, total <30 draw calls.
- **MidCityBlocks**: now iterates `streetLayout.plots`, applies `pointBlocked(plot.center)` for spawn/turf/hospital exclusion, picks 1 building per plot (or skip plot). Building geometry/materials unchanged.
- **FillerBuildings**: instead of FILLERS array of `{x,z,rotY}`, picks 8–10 plots near center, randomizes archetype/tint deterministically by plot index. rotY snapped to face the nearest road.
- **paths.ts**: adds `gridSidewalkLoops()` returning one Path per axis-aligned grid road, hugging its sidewalk centerline. Existing `SIDEWALKS` and `ringPath` stay so current Pedestrians/Traffic don't break; new spawners can opt in.

## Data flow

```
data/street.ts (constants) ─────────────────────┐
                                                ▼
                                    street/streetLayout.ts
                                                │
                ┌───────────────────────────────┼─────────────────────────┐
                ▼                               ▼                         ▼
       canvas/street/StreetGrid       canvas/filler/MidCityBlocks   canvas/npc/paths.ts
       canvas/street/StreetProps      canvas/filler/FillerBuildings
                                                                         │
                                                         existing Pedestrians/Traffic
                                                         consume via useRailFollower
```

## Performance plan

Targets (browser, mid-tier laptop, dpr 1.5):

- Total **new** draw calls from grid: < 35 (vs ~6 today). Achieved via `Instances`/`InstancedMesh`.
- **Zero** new shadow casters. All grid geometry is `receiveShadow` only or basic-material decal.
- **Zero** per-frame allocations: layout computed once via `useMemo`; `useFrame` not used by new code.
- Total triangles for grid: ~3k (mostly flat planes), well under existing tower budget.
- Fog (60–180) and far plane (240) unchanged — outermost ring of roads at ±90 still falls inside fog far, so distant grid fades naturally.

Mitigations if perf regresses:

- Drop crosswalks to main intersections only (3×3 = 9 of 49).
- Drop dashes entirely — side streets already have none.
- Halve street-prop counts (lamps every other intersection, planters off).

## Integration with existing systems

- **GameCanvas.tsx**: add `<StreetGrid />` and `<StreetProps />` inside `<Physics>` after `<World />`. Order: World → StreetGrid → StreetProps → MountainRing → Hospital → FillerBuildings → MidCityBlocks → HiTechCity → Props → BasketballCourt. Buildings render after grid so any z-fight on near-zero y is biased toward buildings.
- **World.tsx**: strip the 6 hardcoded roads, lane dashes, crosswalks, sidewalks, curbs, lamps, hydrants, planters. Keep ground, plaza (24×24 sand tile), fountain, benches, boundary walls. Plaza now sits inside a grid block centered on origin — verified: plaza fits in the 30u block at (0,0) with room.
- **paths.ts**: existing `SIDEWALKS` keys (northX/southX/eastZ/westZ) preserved; existing Pedestrians spawner unchanged. New `gridSidewalkLoops()` available for opt-in by future life-layer phase.
- **MidCityBlocks**: `pointBlocked` simplified — it no longer needs to encode road geometry (the layout already excludes plots that overlap roads); it just guards spawn area, hospital, gang turfs, FillerBuildings positions.

## Error handling / edge cases

- **Plaza intersects center plot**: handled — center plot at (0,0) is reserved as plaza, no building placed there. `streetLayout.plots` carries a `reserved: 'plaza' | 'spawn' | 'hospital' | null` tag.
- **Hospital at (42, 0, 44)** falls inside a plot near (30, 30); that plot's `reserved` set to `'hospital'` and Hospital renders normally — MidCityBlocks skips it.
- **Spawn area at (0, ~8)** falls inside center plaza plot — already reserved.
- **Gang turfs**: each turf center looked up against plot grid; covered plots tagged `reserved: 'turf'`.
- **Outermost road at ±90** is well inside MAP_RADIUS (130). The 40u apron between ±90 road and boundary stays grass + HiTechCity towers (which start at r=56).
- **HiTechCity ring (r=56–108)**: towers at radius 56 fall onto the −60 / +60 grid roads. `streetLayout.plots` tags any plot whose center lies within 6u of a HiTechCity tower position as `reserved: 'tower'` so MidCityBlocks/FillerBuildings skip it. Tower positions are deterministic (seeded in HiTechCity.tsx) — `streetLayout.ts` re-runs the same seeded `buildSpecs()` to know which cells to reserve, or simpler: hard-code the radial bands (r ≤ 14 → plaza/inner; r 56–108 → tower-reserved) and let streetLayout test plot center radius against those bands. Bands chosen because they match HiTechCity's existing ring 1 (r 56–78) and ring 2 (r 84–108).
- **Plot count after reservations**: 6×6 grid = 36 plots. Reserved: plaza (1), hospital (1), gang turfs (≤3), tower-band (plots whose center r ∈ [56, 108]). 30u-pitch plot centers are at r ∈ {15, 33.5, 47, 67, …}; centers in tower band are at r ≈ 67 and r ≈ 90 — that's the outer two rings of plots (~20 plots reserved). Usable plots: 36 − ~25 reserved = **~11 plots** in the inner core for MidCityBlocks/FillerBuildings. Each plot fits 1–3 buildings (subdivide 17×17u plot into 2×2 = 4 sub-plots, place 1–3). Building target: ~30, close to the current 36.

## Testing plan

Browser game with no automated visual tests — verification is empirical:

1. **Build/typecheck**: `npm run build` in portfolio-game must pass clean (no TS errors, no Vite warnings beyond pre-existing chunk-size warning).
2. **Visual ground-plan**: spawn, raise camera, confirm 7×7 grid visible from above, asphalt/sidewalks/crosswalks legible, plots occupied by buildings (not random scatter).
3. **Drive test**: enter car, drive each main avenue and at least 2 side streets end-to-end without geometry pop or collision oddities.
4. **Walk test**: walk from spawn along sidewalk to outer ring, confirm sidewalks connect at intersections (no gaps), curbs read correctly.
5. **Perf**: dev server FPS at "high" quality on existing test hardware ≥ pre-change FPS −5%. If regression worse than that, apply mitigations from Perf section.
6. **NPC continuity**: existing pedestrians and traffic still spawn and follow paths (no crash, no T-pose). New paths not exercised by existing spawners — that's deferred to life-layer phase.

## Decisions deferred to later phases

- Building variety / shopfront detail / lit interiors → Phase 2 (buildings v2).
- Cars actually following grid roads (current Traffic uses ringPath only) → Phase 3 (life layer).
- Sidewalk crowds, ambient sound, time-of-day → Phase 3–4.
- Traffic signals at intersections → Phase 3.

## Files touched

- **New**: `src/data/street.ts`, `src/canvas/street/streetLayout.ts`, `src/canvas/street/StreetGrid.tsx`, `src/canvas/street/StreetProps.tsx`.
- **Modified**: `src/canvas/World.tsx` (strip), `src/canvas/filler/MidCityBlocks.tsx` (refactor placement), `src/canvas/filler/FillerBuildings.tsx` (refactor placement), `src/canvas/npc/paths.ts` (extend, additive), `src/canvas/GameCanvas.tsx` (add new components).
- **Unchanged**: HiTechCity, MountainRing, Hospital, BasketballCourt, NPC AI, combat, vehicles, controls, state.
