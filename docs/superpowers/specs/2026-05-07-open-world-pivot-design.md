# Open-World Pivot Design

Date: 2026-05-07
Status: Approved (user said "lets go" + "build it")

## Pivot Summary

Drop portfolio identity. Convert voxel city into single-player open-world action sandbox. GTA-style: drive cars, fight bots, wanted level, mountain-walled map.

## Locked Decisions

| Topic | Decision |
|------|----------|
| Multiplayer | None. AI bots only. |
| Bot world | Civilians + cops + gangs + wanted level |
| Combat | Melee + guns. 4 weapons: fist, bat, pistol, shotgun |
| Buildings | Delete all portfolio store buildings. Generic decoration. |
| Weapon access | Bot kill drops + world crates |
| Map boundary | Voxel mountain ring at radius 220m |
| Death | Respawn at hospital. Lose weapons. Keep cash. |
| AI architecture | WorldDirector + per-NPC FSM (hybrid) |
| Hit detection | Gun = raycast. Melee = sensor cone. |
| Wanted | 0–5 stars. Decay after 60s no crime. |

## File Plan

### NEW
- `canvas/npc/Cop.tsx`
- `canvas/npc/Gangster.tsx`
- `canvas/npc/botBehavior.ts`
- `canvas/combat/WeaponHold.tsx`
- `canvas/combat/Bullet.tsx`
- `canvas/combat/DamageFX.tsx`
- `canvas/combat/Pickup.tsx`
- `canvas/boundary/MountainRing.tsx`
- `canvas/landmarks/Hospital.tsx`
- `state/combatStore.ts`
- `state/weaponStore.ts`
- `systems/WorldDirector.tsx`
- `systems/RespawnSystem.tsx`
- `data/weapons.ts`
- `data/bots.ts`
- `data/boundary.ts`
- `hud/HealthBar.tsx`
- `hud/WantedStars.tsx`
- `hud/AmmoCounter.tsx`
- `hud/WeaponWheel.tsx`
- `hud/CashCounter.tsx`
- `hud/Crosshair.tsx`

### DELETE
- `canvas/Stores.tsx`
- `data/projects.ts`
- `data/stores.ts`
- `hud/StorePanel.tsx`
- `hud/ProximityPrompt.tsx` (store-pad version; keep if reused for vehicle prompt)

### EDIT
- `canvas/Player.tsx` — HP, fire input, weapon hold, death event
- `canvas/GameCanvas.tsx` — remove stores, add new systems + boundary + hospital
- `state/gameStore.ts` — add wanted, cash, entity registry
- `hud/HUD.tsx` — swap to new HUD components
- `hud/TopBar.tsx` — remove portfolio branding, show cash/wanted
- `controls/useKeyboard.ts` — add weapon switch keys 1-4

## Data Models

### Weapon (`data/weapons.ts`)
```ts
type Weapon = {
  id: 'fist' | 'bat' | 'pistol' | 'shotgun';
  kind: 'melee' | 'gun';
  damage: number;
  range: number;
  cooldownMs: number;
  ammoMax?: number;
  pellets?: number;
  spread?: number;
};
```

### Bot (`data/bots.ts`)
```ts
type BotArchetype = {
  id: 'civilian' | 'cop' | 'gangster';
  hp: number;
  speed: number;
  weapon: Weapon['id'];
  aggroRadius: number;
  attackRadius: number;
};
```

### State

`gameStore`:
- `wanted: 0..5`
- `cash: number`
- `lastCrimeAt: number`
- `playerPos`, `vehiclePos`, `lastUserLook` (existing)

`combatStore`:
- `hp: Map<string, number>` (entityId → hp; player id is `'player'`)
- `pushDamage(target, amount, source)` event

`weaponStore`:
- `inventory: Set<Weapon['id']>`
- `ammo: Record<Weapon['id'], number>`
- `current: Weapon['id']`
- `cycleNext()`, `select(id)`, `addPickup(id, ammo)`

## System Loops

- **WorldDirector** (every 500ms): compute desired cop count = wanted * 2 cap 8; spawn around player at ring 60m, despawn beyond 80m; gangs constant 6 in turf zones.
- **Bot tick** (every frame, 30Hz throttle): scan threats from spatial hash; advance FSM; move via `useRailFollower` or steering.
- **RespawnSystem** (every frame): if player hp ≤ 0 → fade, teleport to hospital, hp=100, drop weapons, wanted=0.
- **Wanted decay** (every 1s): if `now - lastCrimeAt > 60_000` and wanted > 0, decrement.

## Crime Triggers
- Punch civilian: +1 wanted (one-shot per target)
- Shoot any bot: +1 each shot, capped 1/2s
- Kill cop: +2
- Steal car (existing F press): +0 (sandbox feel)

## HUD Layout
- Top-left: HealthBar (red bar), WantedStars (5 grey/red stars)
- Top-right: CashCounter ($)
- Bottom-right: WeaponWheel (4 slots, current highlighted) + AmmoCounter
- Center: Crosshair (gun mode only)
- Bottom-left: Speedometer (existing, vehicle mode only)
- Minimap: keep

## Controls
| Input | Action |
|------|--------|
| WASD | Move (existing) |
| Mouse | Look (existing) |
| LMB | Fire current weapon |
| 1–4 | Select fist/bat/pistol/shotgun |
| Q | Cycle next weapon |
| F | Enter/exit vehicle (existing) |
| Shift | Sprint (existing) |
| Space | Jump (existing) |

## Boundary
Voxel mountain ring. Procedural via radial-noise heightmap. 220m inner radius, 30m thick, 25m peak. Static cuboid colliders along ring.

## Hospital
Single landmark at fixed coord (e.g. `[40, 0, 40]`). White voxel building, red cross sign. No interior. Trigger zone for respawn = position only (no walk-in).

## Out of Scope
- Save/persistence (in-memory only this iteration)
- Mobile combat HUD (basic only)
- Sound effects (placeholder/none)
- Buyable weapons / shops
- Mission system
- Day/night cycle changes

## Build Verification
- `pnpm typecheck` clean
- `pnpm build` clean
- Manual smoke: spawn → punch civ → wanted 1 → cop arrives → shoot cop → wanted 2 → die → respawn at hospital → drive car → reach mountain wall → blocked

## Implementation Phases
1. State stores + data files
2. Delete portfolio content (stores, projects)
3. Boundary mountain ring + hospital landmark
4. Weapon system (data, hold, fire, bullet, damageFX)
5. Bot AI (FSM, Cop, Gangster, extend Pedestrian)
6. WorldDirector + wanted system
7. Pickups (drops + crates)
8. RespawnSystem
9. HUD overhaul
10. Wire input + verify build
