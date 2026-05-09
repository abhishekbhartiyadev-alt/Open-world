import * as THREE from 'three';
import { WEAPONS, type Weapon } from '../../data/weapons';
import { useCombatStore, PLAYER_ID } from '../../state/combatStore';
import { useGameStore } from '../../state/gameStore';
import { useWeaponStore } from '../../state/weaponStore';
import { useEffectsStore } from '../../state/effectsStore';
import { BOT_ARCHETYPES } from '../../data/bots';
import { dropFromBot } from './dropLogic';

const BOT_RADIUS = 0.55;
const HEAD_OFFSET = 1.4;

let lastFireAt = 0;

export function tryFirePlayerWeapon(
  camera: THREE.Camera,
  playerPos: [number, number, number],
  now: number,
): boolean {
  const weaponStore = useWeaponStore.getState();
  const w = WEAPONS[weaponStore.current];
  if (now - lastFireAt < w.cooldownMs) return false;

  if (w.kind === 'gun') {
    if (!weaponStore.consumeAmmo(w.id, 1)) return false;
    fireGun(w, camera, playerPos, now);
  } else {
    fireMelee(w, camera, playerPos, now);
  }
  lastFireAt = now;
  return true;
}

function fireGun(
  w: Weapon,
  camera: THREE.Camera,
  playerPos: [number, number, number],
  now: number,
) {
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);

  const origin = new THREE.Vector3(
    playerPos[0],
    playerPos[1] + HEAD_OFFSET * 0.7,
    playerPos[2],
  );

  const pellets = w.pellets ?? 1;
  const spread = w.spread ?? 0;

  for (let p = 0; p < pellets; p++) {
    const ray = dir.clone();
    if (spread > 0) {
      ray.x += (Math.random() * 2 - 1) * spread;
      ray.y += (Math.random() * 2 - 1) * spread * 0.5;
      ray.z += (Math.random() * 2 - 1) * spread;
      ray.normalize();
    }

    const hit = raycastBots(origin, ray, w.range);
    const endPos: [number, number, number] = hit
      ? hit.point
      : [
          origin.x + ray.x * w.range,
          origin.y + ray.y * w.range,
          origin.z + ray.z * w.range,
        ];

    useEffectsStore.getState().pushBullet({
      from: [origin.x, origin.y, origin.z],
      to: endPos,
      t0: now,
      ttl: 90,
      color: w.id === 'shotgun' ? '#ffd07a' : '#fff4a8',
    });

    if (hit) {
      applyDamageToBot(hit.botId, w.damage, now);
      useEffectsStore.getState().pushDamage({
        pos: endPos,
        t0: now,
        ttl: 350,
        color: '#ff6a4a',
        big: false,
      });
    }
  }

  // shooting always raises wanted (cap 1 per 2s)
  bumpWantedFromShot(now);
}

function fireMelee(
  w: Weapon,
  camera: THREE.Camera,
  playerPos: [number, number, number],
  now: number,
) {
  const dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  dir.y = 0;
  dir.normalize();

  const rotY = Math.atan2(dir.x, dir.z);
  useEffectsStore.getState().pushMelee({
    origin: [playerPos[0], playerPos[1] + 0.6, playerPos[2]],
    rotY,
    t0: now,
    ttl: 240,
  });

  const bots = useCombatStore.getState().bots;
  const range = w.range;
  const arcCos = Math.cos(Math.PI / 3); // 60° half-angle
  let hitAny = false;

  for (const id in bots) {
    const b = bots[id];
    if (b.state === 'dead') continue;
    const dx = b.pos[0] - playerPos[0];
    const dz = b.pos[2] - playerPos[2];
    const dist = Math.hypot(dx, dz);
    if (dist > range + BOT_RADIUS) continue;
    if (dist < 0.001) continue;
    const cos = (dx * dir.x + dz * dir.z) / dist;
    if (cos < arcCos) continue;
    applyDamageToBot(id, w.damage, now);
    useEffectsStore.getState().pushDamage({
      pos: [b.pos[0], b.pos[1] + 1.0, b.pos[2]],
      t0: now,
      ttl: 350,
      color: '#ffe04a',
      big: w.id === 'bat',
    });
    hitAny = true;
  }

  if (hitAny) {
    // melee hit on civilians = direct crime
    bumpWantedFromMelee(now);
  }
}

function applyDamageToBot(id: string, damage: number, now: number) {
  const before = useCombatStore.getState().bots[id];
  if (!before) return;
  const newHp = useCombatStore.getState().damageBot(id, damage);
  // reaction on hit
  if (newHp > 0) {
    if (before.faction === 'civilian') {
      useCombatStore
        .getState()
        .updateBot(id, { state: 'flee', lastAttackAt: now });
    } else {
      useCombatStore
        .getState()
        .updateBot(id, { state: 'chase', target: PLAYER_ID });
    }
  } else {
    // death — drop loot + cash
    const arc = BOT_ARCHETYPES[before.faction];
    const cashMin = arc.cashDrop[0];
    const cashMax = arc.cashDrop[1];
    const cash = cashMin + Math.floor(Math.random() * (cashMax - cashMin + 1));
    useGameStore.getState().addCash(cash);
    dropFromBot(before, now);
    if (before.faction === 'cop') useGameStore.getState().registerCrime(2);
  }
}

function bumpWantedFromShot(now: number) {
  const g = useGameStore.getState();
  if (now - g.lastCrimeAt < 2000) {
    g.registerCrime(0); // refresh decay timer
    return;
  }
  g.registerCrime(1);
}

function bumpWantedFromMelee(now: number) {
  const g = useGameStore.getState();
  if (now - g.lastCrimeAt < 1500) {
    g.registerCrime(0);
    return;
  }
  g.registerCrime(1);
}

interface RayHit {
  botId: string;
  point: [number, number, number];
  dist: number;
}

function raycastBots(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  maxDist: number,
): RayHit | null {
  const bots = useCombatStore.getState().bots;
  let best: RayHit | null = null;
  for (const id in bots) {
    const b = bots[id];
    if (b.state === 'dead') continue;
    // sphere center = bot torso ~1.0
    const cx = b.pos[0];
    const cy = b.pos[1] + 1.0;
    const cz = b.pos[2];
    // ray-sphere intersection
    const ox = cx - origin.x;
    const oy = cy - origin.y;
    const oz = cz - origin.z;
    const tca = ox * dir.x + oy * dir.y + oz * dir.z;
    if (tca < 0) continue;
    const d2 = ox * ox + oy * oy + oz * oz - tca * tca;
    const r2 = BOT_RADIUS * BOT_RADIUS;
    if (d2 > r2) continue;
    const thc = Math.sqrt(r2 - d2);
    const t = tca - thc;
    if (t < 0 || t > maxDist) continue;
    if (!best || t < best.dist) {
      best = {
        botId: id,
        point: [origin.x + dir.x * t, origin.y + dir.y * t, origin.z + dir.z * t],
        dist: t,
      };
    }
  }
  return best;
}
