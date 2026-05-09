import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { useGameStore } from '../state/gameStore';
import { usePlayerStore } from '../state/playerStore';
import {
  spawnBot,
  useCombatStore,
} from '../state/combatStore';
import { GANG_TURFS } from '../data/bots';
import { MAP_RADIUS } from '../data/boundary';

const SPAWN_RING = 40;
const DESPAWN_RADIUS = 70;
const CIV_DESPAWN_RADIUS = 60;
const TICK_MS = 500;
const COP_PER_STAR = 1.5;
const COP_CAP = 8;
const GANG_PER_TURF = 3;
const CIV_TARGET = 6;

export default function WorldDirector() {
  const lastTick = useRef(0);

  useFrame(() => {
    const now = performance.now();
    if (now - lastTick.current < TICK_MS) return;
    lastTick.current = now;

    const player = usePlayerStore.getState();
    const wanted = useGameStore.getState().wanted;
    const combat = useCombatStore.getState();

    // count active bots by faction
    let copCount = 0;
    let gangCount = 0;
    let civCount = 0;
    const toDespawn: string[] = [];
    for (const id in combat.bots) {
      const b = combat.bots[id];
      const dx = b.pos[0] - player.pos[0];
      const dz = b.pos[2] - player.pos[2];
      const dist = Math.hypot(dx, dz);
      if (b.state === 'dead' && now - b.spawnAt > 6000) {
        toDespawn.push(id);
        continue;
      }
      if (b.faction === 'civilian' && dist > CIV_DESPAWN_RADIUS) {
        toDespawn.push(id);
        continue;
      }
      if (dist > DESPAWN_RADIUS && b.faction !== 'gangster') {
        toDespawn.push(id);
        continue;
      }
      if (b.faction === 'cop') copCount++;
      else if (b.faction === 'gangster') gangCount++;
      else if (b.faction === 'civilian') civCount++;
    }
    for (const id of toDespawn) combat.removeBot(id);

    // civilian wandering — keep CIV_TARGET around the player
    for (let i = civCount; i < CIV_TARGET; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 14 + Math.random() * 28;
      const x = player.pos[0] + Math.cos(angle) * r;
      const z = player.pos[2] + Math.sin(angle) * r;
      const dist = Math.hypot(x, z);
      if (dist > MAP_RADIUS - 10) continue;
      const bot = spawnBot('civilian', [x, 0, z]);
      bot.state = 'patrol';
      combat.registerBot(bot);
    }

    // cop spawning based on wanted
    const desiredCops = Math.min(COP_CAP, Math.floor(wanted * COP_PER_STAR));
    for (let i = copCount; i < desiredCops; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = SPAWN_RING + (Math.random() - 0.5) * 20;
      const x = player.pos[0] + Math.cos(angle) * r;
      const z = player.pos[2] + Math.sin(angle) * r;
      const dist = Math.hypot(x, z);
      if (dist > MAP_RADIUS - 10) continue;
      const bot = spawnBot('cop', [x, 0, z], Math.atan2(player.pos[0] - x, player.pos[2] - z));
      bot.state = 'chase';
      bot.target = 'player';
      combat.registerBot(bot);
    }

    // gang spawning per turf (always present)
    const turfTotalDesired = GANG_PER_TURF * GANG_TURFS.length;
    if (gangCount < turfTotalDesired) {
      for (const turf of GANG_TURFS) {
        let perTurf = 0;
        for (const id in combat.bots) {
          const b = combat.bots[id];
          if (b.faction !== 'gangster' || b.state === 'dead') continue;
          const ddx = b.pos[0] - turf.pos[0];
          const ddz = b.pos[2] - turf.pos[2];
          if (Math.hypot(ddx, ddz) < turf.radius + 4) perTurf++;
        }
        for (let i = perTurf; i < GANG_PER_TURF; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * turf.radius * 0.8;
          const x = turf.pos[0] + Math.cos(a) * r;
          const z = turf.pos[2] + Math.sin(a) * r;
          const bot = spawnBot('gangster', [x, 0, z]);
          combat.registerBot(bot);
        }
      }
    }
  });

  return null;
}
