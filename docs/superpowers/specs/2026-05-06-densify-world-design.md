# Densify World — Design Spec

**Date:** 2026-05-06
**Status:** Approved (brainstorm)

## 1. Goal

Make Portfolio City feel inhabited: pedestrians, traffic, animals, secondary buildings, parked cars and street props, plus one interactive basketball court. All within the current 200×200 map. No collision with the player (rails). Hold 60 fps mid-tier mobile.

## 2. Counts (final)

| Group | Count |
|-------|-------|
| Pedestrians (sidewalk loops) | 12 |
| Traffic cars (ring road loops) | 3 |
| Dogs (plaza wander) | 2 |
| Cats (planter naps) | 2 |
| Squirrels (tree darts) | 2 |
| Birds (figure-8 mid-air) | 4 |
| Seagulls (high outer circle) | 4 |
| Filler buildings (facades) | 10 |
| Parked cars | 4 |
| Trash bins | 6 |
| Food carts | 2 |
| Bus stop | 1 |
| Phone booth | 1 |
| ATM | 1 |
| Basketball court (interactive) | 1 |

≈ 14 animals + 15 humanoids/cars + 10 buildings + 15 props.

## 3. Architecture (Hybrid C)

**One shared util:** `useRailFollower(path, speed, mode)` — returns a per-frame transform `{ pos, headingY, t }` driven by closed-loop arc-length parameterization. `mode` selects ground (y stays at terrain) or air (y from path).

**Per-type components compose it:**

```
canvas/
├─ npc/
│  ├─ paths.ts                # exported rail polylines (sidewalk loop, ring road, etc.)
│  ├─ useRailFollower.ts      # shared hook
│  ├─ Pedestrians.tsx         # 12 humanoids on sidewalk loops, walk-cycle anim
│  ├─ Traffic.tsx             # 3 cars on ring loop, wheel spin
│  ├─ Dogs.tsx                # 2 small quadrupeds on plaza loops
│  ├─ Cats.tsx                # 2 sleeping (static) cats on planter tops
│  ├─ Squirrels.tsx           # 2 darting between trees w/ stop-and-go bursts
│  ├─ Birds.tsx               # 4 horizontal figure-8 path + wing flap
│  └─ Seagulls.tsx            # 4 wide outer circle, soaring (low flap rate)
├─ filler/
│  ├─ FillerBuildings.tsx     # 10 facades placed in inner blocks
│  └─ Props.tsx               # parked cars, bins, food carts, bus stop, phone booth, ATM
└─ spots/
   └─ BasketballCourt.tsx     # painted court + hoop + bouncing ball
```

`canvas/GameCanvas.tsx` mounts:

```jsx
<Pedestrians/>
<Traffic/>
<Dogs/> <Cats/> <Squirrels/> <Birds/> <Seagulls/>
<FillerBuildings/>
<Props/>
<BasketballCourt/>
```

All entities are dumb visual nodes. No physics colliders on any of them; player passes through (no bumping). This is the GTA III feel for ambient density.

## 4. Rails / paths

Hand-defined polylines as arrays of `[x, z]` (or `[x, y, z]` for air). Each path is a closed loop; arc-length normalized so multiple entities can be evenly spaced.

| Path id | Use |
|---------|-----|
| `sidewalk-cross-N` `-S` `-E` `-W` | the 4 inner sidewalk strips beside the central cross. Each pedestrian walks a strip end-to-end and U-turns. |
| `ring-clockwise` | full ring road, used by traffic. Lane offset of −1.4 from centerline. |
| `plaza-dog-A`, `plaza-dog-B` | small ovals inside the plaza. |
| `bird-fig8-east`, `-west` | figure-8 horizontal at y=12. |
| `seagull-outer` | circle at radius 70 at y=18. |
| `squirrel-spot-1..2` | short ground bursts between two trees. |

Paths exported from `paths.ts` as constants. No CMS, no editor.

## 5. `useRailFollower` API

```ts
interface RailFollowerOpts {
  path: ReadonlyArray<readonly [number, number, number]>;
  speed: number;            // world units / sec along arc length
  initialT?: number;        // 0..1 starting param along loop
  mode?: 'ground' | 'air';  // air uses path Y, ground sets Y to baseY
  baseY?: number;           // used when mode='ground'
}

interface RailFollowerSample {
  pos: [number, number, number];
  heading: number;          // y-rotation rad, atan2 of tangent
  t: number;                // 0..1 along loop
}

function useRailFollower(opts: RailFollowerOpts): React.RefObject<RailFollowerSample>;
```

Internally it precomputes cumulative arc length and on every frame advances `t` by `speed * dt / totalLength`, then samples position + tangent. Result returned via ref so consumers don't re-render every frame; they read in their own `useFrame` to apply to a `<group>` ref directly.

## 6. Visual design (low-poly + Vice-City palette)

- **Pedestrians**: 4 archetypes (jogger in cyan tank, suit, tourist with camera, skater hood). Each is a simplified version of the player rig: torso, head, legs, arms with the same procedural walk cycle.
- **Traffic cars**: 3 silhouettes (sedan teal, hatchback yellow, taxi cab black-and-white).
- **Dogs**: tiny boxy quadruped, 4 legs, cone tail, two ear cubes. Trot cycle: front-back legs out of phase.
- **Cats**: sleeping curl pose — single rounded box on its side + tail loop. No anim, just gentle Y-bob breathing.
- **Squirrels**: two tiny boxes + a fluffy tail, alternating burst-then-still motion (path traversal on a saw-tooth speed function).
- **Birds**: small wedge body, two wing planes that flap via z-rotation sin wave at 7 Hz.
- **Seagulls**: wider wedge, slower 1.2 Hz flap, mostly soaring.
- **Filler buildings**: 3 archetypes, randomly tinted within a soft palette: tall apartment (5 stories with window grid), squat 2-story shop, mid-rise office. Placed along the inside of the ring road in plausible rows. No proximity sensor. No collision (we still need them to feel solid — so each gets a static `RigidBody` cuboid).
- **Parked cars**: 4 parked along sidewalks near 3 of the stores, all rotated to face the curb. One blue, one mustard, one white, one matte black. Static colliders.
- **Props**:
  - Trash bins: 6 boxy bins, 2 lid styles, placed by lamp posts.
  - Food carts: 2 carts with striped umbrellas, parked at plaza corners.
  - Bus stop: 1 covered bench with a pole sign on the south sidewalk.
  - Phone booth: 1 red booth on east sidewalk, glowing inside light.
  - ATM: 1 wall-mounted cyan-glow ATM on the north face of the AI Lab.
- **Basketball court**: 12×8 painted asphalt rectangle on a grass island; key + 3-point line; one hoop with backboard + chain net (visual mesh, no physics); a basketball that does an idle vertical sin-bounce at one spot.

## 7. Performance

Without instancing the world is fine at this count, but we instance two prop sets that repeat:

- Trash bins → `<Instances>` with 6 instances of one geometry/material.
- Parked cars → 4 separate components (different colors); skip instancing.
- Filler-building windows → static lit emissives, no per-window logic.

Other entities are tiny (each ped is 6–9 boxes). Total added draw calls budgeted: < 200.

`useRailFollower` does NOT trigger React renders per frame (sample stored on a ref).

Auto-quality-step-down already exists; on `quality='low'` we:
- skip seagulls + squirrels
- halve pedestrian count to 6
- skip basketball court bounce animation (still renders)

## 8. Routing / interaction

The basketball court is **not** a store and does not open a panel. It's pure ambient. No new routes, no new HUD elements.

## 9. Out of scope

- Day/night cycle.
- NPC dialogue / interaction.
- Animal collisions or petting interactions.
- AI steering.
- Saved/persisted state.

## 10. Risks

| Risk | Mitigation |
|------|-----------|
| Too many shadow-casters tank perf | Filler buildings + props use `castShadow={quality==='high' && distance<35}` heuristic — but simpler: only castShadow on entities within central plaza radius. |
| Ped paths intersecting store door pads cause visual clipping | Sidewalk paths stop ~3 units short of each store door. |
| Birds clip through tower antenna | Bird altitude (y=12) sits below tower top (y=22). |
| Filler buildings overlap real stores | Placement table hand-curated, plotted on grid in `paths.ts`. |
