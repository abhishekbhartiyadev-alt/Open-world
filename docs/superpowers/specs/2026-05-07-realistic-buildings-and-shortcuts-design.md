# Realistic Buildings + Section Shortcuts

Date: 2026-05-07
Owner: developer@byldd.com
Scope: portfolio-game

## Goal

Two changes to the portfolio city:

1. Make the 6 store buildings and 10 filler buildings look less "primitive box" — add depth, trim, recessed elements, and street-level dressing.
2. Add `1`–`6` keyboard shortcuts that teleport the player to the corresponding store door, auto-open the StorePanel, and emit a brief toast. On mobile, expose the same jumps as 6 chips in the TopBar.

Out of scope: GLB asset swaps, baked textures, AO maps, instanced geometry, mobile redesign of HUD, audio.

## Part 1 — Building Realism Pass

### Approach

Polish in place. Keep the existing 6 building-type variants in `src/canvas/Stores.tsx` and the 3 filler archetypes in `src/canvas/filler/FillerBuildings.tsx`. Same silhouette, denser detail. No new dependencies, no asset hunt.

### What gets added (per building, where applicable)

- **Window depth:** windows recessed ~6 cm into the wall using a backing dark box + slightly smaller emissive glass plate. Adds a frame shadow.
- **Window frames:** thin trim boxes (mullions + sill) framing each window cluster.
- **Wall trim / molding:** horizontal belt course at floor breaks + base plinth at ground level.
- **Recessed doors:** door inset into a doorframe box, with a small overhead lintel.
- **Rooftop clutter:** per-roof mix of HVAC unit, water tank (cylinder), vent pipes, satellite dish, parapet wall edge.
- **Street-level dressing:** door mat, two planters flanking entrance, address plate next to door (small emissive number), light fixture above door.
- **AC units / drainpipes:** for apartment + filler walls — drainpipe running floor-to-ground on one corner, AC boxes at random window slots.
- **Awnings / signage backplate:** kiosk + glass-shop get a striped awning trim; sign gets a backplate with bolts (small studs).

### Per-variant additions on top of the shared list

| Building       | Extra detail |
|----------------|--------------|
| Garage         | Rooftop water tank, side ladder, oil-stain decal under door (dark plane) |
| Glass-shop     | Steel beam revealed at top of facade, ground-floor vinyl wrap stripe |
| Dome           | Antenna/dish on dome top alongside spike, cable runs from equator band to ground |
| Tower          | Setback ledge planter row at step transition, flagpole on roof |
| Classical      | Frieze relief band above columns (thin extruded box), urns at base of steps |
| Kiosk          | Newspaper rack at side, swing-arm reading lamp on counter |
| Apartment (filler) | Laundry line between two windows (thin lines), rooftop water tank |
| Shop2 (filler)     | Sandwich board on sidewalk, hanging shop sign on a bracket |
| Office (filler)    | Rooftop helipad mark (thin disc + H), fire escape on side wall |

### Implementation notes

- All new geometry stays inside the existing variant component functions; no new files.
- All meshes are `castShadow={false}` unless the silhouette materially changes (avoid shadow-map cost blowup).
- Reuse existing color palette constants (`WALL`, `WALL_DARK`, `ROOF`, `SIGN_BG`); add 2 new constants if needed: `TRIM` (`#4a4f5e`) and `PIPE` (`#3a3f4a`).
- No new collider geometry — props are visual only. The existing wall RigidBody stays the only physics body per building.
- Shared helpers `RecessedWindow`, `Doorframe`, `RoofClutter`, `StreetDressing` live as small functions at the top of `Stores.tsx`. `FillerBuildings.tsx` imports the same helpers (move to `src/canvas/buildings/details.tsx` to avoid circular import — see structure below).

### File structure changes

- **New:** `src/canvas/buildings/details.tsx` — shared helper components: `RecessedWindow`, `Doorframe`, `RoofClutter`, `Planter`, `AddressPlate`, `Awning`, `Drainpipe`. Pure visual, no physics.
- `Stores.tsx` and `FillerBuildings.tsx` import from `./buildings/details`.

This keeps both files focused on layout, with the per-detail rendering reusable and centralized.

## Part 2 — Section Shortcuts

### UX

- Press `1`–`6` → instant teleport. No animation, no fade.
- Mapping (in `STORES` array order):
  - `1` → Web Dev Garage
  - `2` → App Studio
  - `3` → AI Lab
  - `4` → HQ — About Me
  - `5` → Trophy Hall
  - `6` → Blog Kiosk
- After teleport: a 1.6 s toast appears top-center: `Jumped to <store name>`.
- 250 ms after teleport, the StorePanel auto-opens for that store (matches the proximity-trigger flow).
- If player was in car mode: car is exited first (player drops at car position only briefly — invisible to user since teleport runs in same frame), then teleport executes on foot.
- Keys ignored when StorePanel is already open or `paused` is true.
- On mobile (`isMobile === true`), 6 small chips render in TopBar showing store color dot + first letter; tap = same jump.

### Teleport mechanics

The Player `RigidBody` must stay mounted (per the Rapier crash incident — S395). Teleport is performed by directly mutating the Rapier body via `rb.setTranslation` and `rb.setLinvel`.

A new action is added to `playerStore`:

```ts
teleportSeq: number;            // increments on each teleport request
teleportTarget: {
  pos: [number, number, number];
  rotY: number;
  storeId: StoreId;
} | null;
requestTeleport: (
  pos: [number, number, number],
  rotY: number,
  storeId: StoreId,
) => void;
```

`Player.tsx` adds a second effect that watches `teleportSeq`. When it changes:

1. If `mode === 'car'`: zero car velocity, set `mode = 'foot'`, re-enable the player rb.
2. `rb.setTranslation({x, y: 1, z}, true)`.
3. `rb.setLinvel({x:0,y:0,z:0}, true)`; same for angvel.
4. `playerStore.setRotY(rotY)`.
5. After commit, `gameStore.setNearStore(storeId)` and `setPanelOpen(true)` are scheduled via `setTimeout(..., 250)`.

### Toast component

New file `src/hud/Toast.tsx`. Subscribes to a tiny `toastStore` (or extends `gameStore` with a `toast: { text: string; seq: number } | null` slot — pick the latter to avoid a new store). Renders top-center, fades in/out via CSS transition, auto-dismisses after 1.6 s.

### Where the shortcut handler lives

A new hook `useShortcuts()` in `src/controls/useShortcuts.ts`:

- Listens for `keydown` `Digit1`–`Digit6`.
- Maps to `STORES[i].id`.
- Computes door anchor from `STORES[i].position` + a small offset along `-rotY` so the player faces the building (use `Math.sin/cos(rotY) * 3` placed in front of the door pad).
- Calls `playerStore.requestTeleport(pos, rotY + Math.PI, storeId)`.
- Skips if `paused` or `panelOpen`.

Mounted once in `App.tsx` next to the existing `useKeyboard` call.

### Mobile chips

`TopBar.tsx` gets a row below the title chip showing 6 small buttons. Each renders the store color as a left dot and the digit `1`–`6` as the label. `onClick` calls the same `requestTeleport` flow. Visible only when `gameStore.isMobile === true`.

## Data flow

```
keydown 1..6 ─┐
              ├─► useShortcuts() ─► playerStore.requestTeleport(...)
mobile chip ──┘                            │
                                           ▼
                       Player.tsx effect (watches teleportSeq)
                                           │
                       ├─ exits car if needed
                       ├─ rb.setTranslation
                       ├─ rb.setLinvel zero
                       └─ schedules setNearStore + setPanelOpen + toast
```

## Error handling

- Invalid store index (shouldn't happen — array is bounded): silent no-op.
- `rb` not yet mounted when teleport fires: skip with `if (!rbRef.current) return`.
- Multiple rapid presses: each increments `teleportSeq`, each teleport runs to completion. Last one wins on `setNearStore`.

## Testing

- Manual: press `1`–`6` from spawn, from each other store, while in car. Verify no Rapier teardown crash.
- Manual mobile (Chrome devtools mobile emulation): chips visible, taps work.
- Typecheck: `npm run typecheck` (or equivalent) passes.
- Build: `npm run build` succeeds.
- No automated tests exist for canvas / HUD in this project; not adding any here.

## Risks

- **Geometry budget:** the realism pass adds ~30–60 small meshes per building. With 16 buildings total that's ~500–1000 extra meshes. Should still run fine (current scene is well under any mesh-count ceiling), but if frame time regresses, the rooftop-clutter and street-dressing helpers each accept a boolean prop to disable them per building.
- **Teleport into a wall:** door anchors are pre-known good positions from `STORES`; the offset is in front of the door pad along the building's facing vector, which is open ground.
- **Panel autoload race:** the 250 ms `setTimeout` before opening the panel gives Rapier time to settle the new position before proximity logic re-fires. If `panelOpen` is set true and proximity then closes it, this will not happen because `setNearStore(storeId)` runs first and proximity check uses the same id.
