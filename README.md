# Portfolio City — 3D Open-World Portfolio

A drivable 3D open-world freelance portfolio. Inspired by GTA, built on three.js + React.

Each building is a portfolio section. Walk or drive up, press **E**, browse projects, click out to live demos.

## Stores

- **Web Dev Garage** — websites, dashboards, SaaS
- **App Studio** — mobile apps (iOS / Android)
- **AI Lab** — generative AI / LLM systems
- **HQ** — about, resume, contact
- **Trophy Hall** — testimonials and clients
- **Blog Kiosk** — case studies / writings

## Tech

- Vite + React + TypeScript
- three.js, @react-three/fiber, @react-three/drei
- @react-three/rapier (physics)
- zustand (state)
- react-router-dom (deep-linkable store routes)

## Run

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # dist/
npm run preview      # preview prod build
```

## Controls

**Desktop**
- WASD / arrows — move (foot or car)
- Mouse drag — rotate camera
- F — enter / exit nearest car
- E — enter store (when prompt is visible)
- Space — jump (foot) / handbrake (car)
- Esc — close store panel

**Mobile**
- Left thumb joystick — move
- F — enter/exit car
- ▲ — jump / handbrake
- E — enter store

## Customize

- Edit `src/data/stores.ts` to rename stores or move buildings.
- Edit `src/data/projects.ts` to add/remove projects per store.

### Use a custom car model (optional)

The vehicle has a procedural fallback that always works. To swap in a real 3D
car model:

1. Download a CC0 / CC-BY car model in `.glb` format. Recommended sources:
   - **Quaternius — Ultimate Modular Cars** (CC0): https://quaternius.com/packs/ultimatemodularcars.html
   - **Kenney Car Kit** (CC0): https://www.kenney.nl/assets/car-kit
   - **Poly Pizza** (mixed CC0 / CC-BY, attribution as required): https://poly.pizza/
2. Drop the file as `public/models/car.glb`.
3. Reload the page. The vehicle will swap from procedural to your model.
4. If the model is sized or oriented wrong, edit `SCALE`, `ROTATION_Y`, and
   `OFFSET_Y` near the top of `src/canvas/CarVisual.tsx`. Most Quaternius
   models face +Z and are scaled correctly at `SCALE = 1.0`. Some are tiny —
   try `SCALE = 2.0` if the car looks miniature.

**Do not use copyrighted manufacturer assets** (Ferrari, Faraday Future, BMW,
etc. from corporate VR demos). They are not licensed for redistribution.

## Deploy

Push to a Git repo, import into Vercel — `vercel.json` already routes everything to the SPA. No env vars required.

## Roadmap (v2)

- HQ store interior 3D scene
- Day/night cycle + street lights
- Audio loop + sfx
- Light NPC pedestrians
- Gamepad input
# Open-world
