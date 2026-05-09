# 3D Open-World Portfolio Game — Design Spec

**Date:** 2026-05-06
**Owner:** developer@byldd.com
**Status:** Approved (brainstorm)

## 1. Goal

A GTA-style mini open-world web app that doubles as a freelancer portfolio. Visitor drives/walks around a small city block. Each store building represents one portfolio section (Web Dev, App Dev, AI, About, Trophy Hall, Blog). Walking near a store shows a "Press E" prompt; activating opens a content overlay listing projects with links to live demos.

Success criteria:
- Loads in <5 MB initial bundle and runs 60 fps on mid-tier mobile.
- Visitor can reach every store, open its panel, and click out to a live project link.
- Deep links work: `/store/web-dev` opens directly with overlay visible.
- Mobile users get on-screen joystick + action buttons; desktop gets WASD + mouse + keyboard.

## 2. Tech stack

| Layer | Choice |
|-------|--------|
| Bundler | Vite + TypeScript |
| UI | React 18 |
| 3D | three, @react-three/fiber, @react-three/drei |
| Physics | @react-three/rapier |
| State | zustand |
| Routing | react-router-dom v6 |
| Debug (dev only) | leva |
| Audio | howler.js |
| Deploy | Vercel |
| Lint/Format | eslint + prettier |
| Testing | vitest (unit), Playwright (smoke e2e) |

## 3. World scope

- **Single city block.** Grid of streets forming a square, ~6 building plots around perimeter, central plaza.
- **6 stores** placed around the block, each with a unique signboard and color-coded canopy.
- **Drivable vehicle** parked at spawn point. F to enter/exit.
- **No NPCs, no traffic, no day/night** in v1 (sky stays dawn). Reserved for v2.

### Store roster

| ID | Name | Content type |
|----|------|--------------|
| `web-dev` | Web Dev Garage | Web/SaaS projects (cards w/ screenshot, stack, link) |
| `app-studio` | App Studio | Mobile apps (iOS/Android, store badges, video clip) |
| `ai-lab` | AI Lab | Generative AI / LLM projects (demo gif, repo link) |
| `hq` | HQ / About | Bio, resume PDF, contact, socials |
| `trophy-hall` | Trophy Hall | Testimonials + client logos |
| `blog-kiosk` | Blog Kiosk | Markdown writings / case studies (list w/ excerpt) |

HQ store gets an interior scene in v2; v1 ships overlay only for all 6.

## 4. Architecture

```
Browser
 ├─ React app (Vite + TS)
 │   ├─ <BrowserRouter>
 │   │   ├─ <GameCanvas>            R3F <Canvas>, always mounted
 │   │   │   ├─ <World/>            ground plane, roads, sidewalks, sky, ambient + dir light
 │   │   │   ├─ <Stores/>           6 building meshes + signs + proximity sensors
 │   │   │   ├─ <Player/>           Rapier capsule, animated low-poly char
 │   │   │   ├─ <Vehicle/>          Rapier dynamic car w/ raycast wheels
 │   │   │   ├─ <FollowCamera/>     spring-damped 3rd-person
 │   │   │   └─ <Lighting/>         hemisphere + directional + soft shadow
 │   │   └─ <HUD/>                  DOM overlay (sibling of Canvas)
 │   │       ├─ <ProximityPrompt/>
 │   │       ├─ <StorePanelRoute/>  rendered when path = /store/:id
 │   │       ├─ <MobileControls/>   joystick + 3 buttons
 │   │       ├─ <Minimap/>          2D canvas top-right
 │   │       └─ <TopBar/>           home / sound toggle / fullscreen
 │   └─ <LoadingScreen/>            Suspense fallback w/ progress
 └─ Zustand stores
     ├─ usePlayerStore     pos, rot, mode (foot|car), vehicleId
     ├─ useGameStore       nearStoreId, paused, panelOpen, isMobile
     └─ useSettingsStore   audioOn, quality (low|high)
```

### Data flow

1. Rapier physics tick → mutates player/vehicle rigid bodies.
2. Per frame: read transforms, derive `nearStoreId` (distance to store anchor < threshold).
3. Push to zustand → ProximityPrompt subscribes.
4. E (desktop) or tap (mobile) → `navigate('/store/' + nearStoreId)`.
5. Route change → StorePanelRoute mounts, reads `data/projects.ts` for that id, animates in.
6. Esc / close → `navigate('/')`.
7. Browser back works the same.

## 5. Folder layout

```
portfolio-game/
├─ public/
│  ├─ models/         (kenney glTF packs, optimized via gltfpack)
│  ├─ textures/
│  ├─ audio/
│  └─ images/         (project screenshots — lazy)
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx
│  ├─ canvas/
│  │  ├─ GameCanvas.tsx
│  │  ├─ World.tsx
│  │  ├─ Stores.tsx
│  │  ├─ Player.tsx
│  │  ├─ Vehicle.tsx
│  │  ├─ FollowCamera.tsx
│  │  └─ Lighting.tsx
│  ├─ hud/
│  │  ├─ HUD.tsx
│  │  ├─ ProximityPrompt.tsx
│  │  ├─ StorePanel.tsx
│  │  ├─ MobileControls.tsx
│  │  ├─ Minimap.tsx
│  │  └─ TopBar.tsx
│  ├─ controls/
│  │  ├─ useKeyboard.ts
│  │  ├─ useTouchJoystick.ts
│  │  └─ useGamepad.ts        (stub for v2)
│  ├─ state/
│  │  ├─ playerStore.ts
│  │  ├─ gameStore.ts
│  │  └─ settingsStore.ts
│  ├─ data/
│  │  ├─ projects.ts          (typed content registry)
│  │  └─ stores.ts            (store metadata + world placement)
│  ├─ audio/
│  │  └─ sounds.ts            (howler instances)
│  ├─ utils/
│  │  ├─ device.ts            (isMobile, isTouch)
│  │  └─ asset.ts             (preload helpers)
│  └─ styles/                 (panel + HUD CSS modules)
├─ docs/superpowers/specs/
├─ tests/
│  ├─ unit/                   (vitest)
│  └─ e2e/                    (playwright)
├─ index.html
├─ vite.config.ts
├─ tsconfig.json
└─ package.json
```

## 6. Data model

`src/data/stores.ts`:
```ts
export type StoreId =
  | 'web-dev' | 'app-studio' | 'ai-lab'
  | 'hq' | 'trophy-hall' | 'blog-kiosk';

export interface StoreMeta {
  id: StoreId;
  name: string;
  blurb: string;          // shown above project list
  position: [number, number, number];
  rotation: number;       // y-rad
  color: string;          // canopy color
  modelKey: 'shop-a' | 'shop-b' | 'office' | 'kiosk';
}
```

`src/data/projects.ts`:
```ts
export interface Project {
  id: string;
  storeId: StoreId;
  title: string;
  summary: string;        // 1-2 lines
  tags: string[];         // ["react","stripe"]
  thumb: string;          // /images/projects/x.webp (lazy)
  liveUrl?: string;
  repoUrl?: string;
  featured?: boolean;
}
export const projects: Project[] = [...];
```

Store panel filters projects by `storeId`. Easy to add/remove items, no rebuild of game logic.

## 7. Controls

### Desktop
- **W/A/S/D** or arrows: move (foot) / drive (car)
- **Shift**: sprint (foot only)
- **Space**: jump (foot) / handbrake (car)
- **Mouse**: rotate camera
- **F**: enter/exit nearest vehicle
- **E**: enter store (when prompt visible)
- **Esc**: close store panel
- **M**: mute/unmute

### Mobile
- **Left thumb joystick**: move
- **Right side button A**: jump / handbrake
- **Right side button B**: F (enter/exit car)
- **Right side button E**: open store (visible only when near)
- **Pinch / two-finger drag**: rotate camera
- **Top-right buttons**: home (close panel), mute, fullscreen

`utils/device.ts` detects touch → mounts `<MobileControls/>`. Layout is responsive; both desktop and mobile share identical zustand inputs (`movementVector`, `actions`).

## 8. Asset pipeline

- **Source**: Kenney.nl (City Kit Roads, Car Kit, Character Kit) — CC0.
- **Optimization**: glTF + meshopt via `gltfpack -cc` → produces draco/meshopt compressed `.glb` < 200 KB each.
- **Atlasing**: combine shared textures with `three-gltf-utils` where possible.
- **Loading strategy** (Approach C):
  - Always loaded: world geometry, character, vehicle, store buildings (~3-5 MB total post-compression).
  - Lazy: project screenshots (`/images/projects/*.webp`), markdown bodies (blog), resume PDF — fetched on first hover/proximity to that store, cached in browser.
- **Suspense boundaries**: world wrapped once at root; per-store panels wrap their own `<Suspense>` so a slow image doesn't block driving.

## 9. Routing + deep links

- `/` — game, no panel.
- `/store/:storeId` — game still running underneath (paused), panel open.
- Invalid `:storeId` → redirect `/`.
- 404 → bounce home.
- Vercel `vercel.json`:
  ```json
  { "rewrites": [{ "source": "/(.*)", "destination": "/" }] }
  ```
  All routes resolve to SPA shell; client router handles.
- `<head>` meta updated per route via `react-helmet-async` so shared links show right OG image.

## 10. State (zustand)

```ts
// playerStore
{ pos: Vector3, rot: number, mode: 'foot'|'car',
  velocity: Vector3, vehicleId: string|null,
  set(partial) }

// gameStore
{ nearStoreId: StoreId|null, panelOpen: boolean,
  paused: boolean, isMobile: boolean,
  movementVector: {x:number,y:number}, // -1..1
  actions: { jump:boolean, interact:boolean, vehicle:boolean },
  set(partial) }

// settingsStore (persisted to localStorage)
{ audioOn: boolean, quality: 'low'|'high', set(partial) }
```

Per-frame physics writes to `playerStore` via subscribers, NOT React state. UI components subscribe with selector to avoid re-renders.

## 11. Audio (minimal)

- 1 background loop (low-volume lo-fi, CC0 from Pixabay or Kenney audio).
- 4 UI sfx: prompt-show, panel-open, panel-close, button-click.
- Howler instances created once in `audio/sounds.ts`, gated by `settingsStore.audioOn`.
- Auto-mute on first load until user interacts (browser autoplay policy). Unmute on first input.

## 12. Performance budget

| Metric | Target |
|--------|--------|
| Initial JS gzipped | < 350 KB |
| Initial assets (glb + tex) | < 5 MB |
| Time to interactive (4G mobile) | < 4 s |
| Frame rate (mid Android) | 60 fps; degrade to 30 if `quality=low` auto-detected |
| Frame rate (desktop) | 60 fps locked |

Quality auto-step-down: if first 60 frames avg < 45 fps → set `quality=low` → disable shadows, lower DPR cap (1.0), simplify lighting.

## 13. Build + deploy

- `pnpm dev` — vite dev server.
- `pnpm build` — vite production build, gzip + brotli.
- `pnpm preview` — local serve of dist.
- Vercel: connect git repo, framework preset = Vite, no env vars needed.
- Branch deploys: every PR gets preview URL.

## 14. Testing

- **Unit (vitest)**:
  - `device.ts` mobile detection
  - zustand store reducers
  - distance-to-store math (proximity threshold)
  - data integrity test: every `Project.storeId` resolves to a real store
- **E2E (playwright)** smoke flow:
  1. Load `/`, canvas mounts, no console errors.
  2. Drive forward 2 s, vehicle moves > 5 units.
  3. Walk near `web-dev` store, prompt visible.
  4. Press E, panel opens, at least one project card rendered.
  5. Deep link `/store/ai-lab` → panel for AI Lab visible on load.
  6. Mobile viewport: joystick visible, drag moves player.
- CI: GitHub Actions runs lint + vitest + playwright on PR.

## 15. Phasing / milestones

| Phase | Output |
|-------|--------|
| **M1 — Skeleton** | Vite+R3F+Rapier scaffold, ground, capsule player, follow cam, WASD walk |
| **M2 — World** | Roads, 6 store building placeholders (cubes w/ signs), low-poly city kit swap-in |
| **M3 — Vehicle** | Car spawn, F enter/exit, drive physics, handbrake |
| **M4 — Interaction** | Proximity prompt, route to `/store/:id`, basic StorePanel UI |
| **M5 — Content** | Real projects.ts data, lazy images, panel polish, animations |
| **M6 — Mobile** | Touch joystick, action buttons, responsive HUD, device detect |
| **M7 — Polish** | Audio, minimap, loading screen, perf tuning, OG meta |
| **M8 — Ship** | Vercel deploy, Playwright e2e green, custom domain |

## 16. Out of scope (v2+)

- HQ store interior scene
- NPCs / traffic
- Day/night cycle
- Multiplayer / visitor presence
- CMS-backed content
- Quests / collectibles
- Gamepad input

## 17. Open risks

| Risk | Mitigation |
|------|-----------|
| Rapier vehicle physics tuning eats time | Use Rapier `DynamicRayCastVehicleController`; have car-as-rigidbody fallback ready. |
| Mobile perf below target | Quality auto-step-down (§12); reduce shadow res; cap DPR. |
| Asset bundle exceeds 5 MB | gltfpack + meshopt + texture compression (KTX2/basis); split per-store models lazy if needed. |
| iOS Safari touch + audio policies | Test early on real device; gate audio behind first input. |
