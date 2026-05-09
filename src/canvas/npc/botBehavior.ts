import { BOT_ARCHETYPES } from '../../data/bots';
import { WEAPONS } from '../../data/weapons';
import {
  PLAYER_MAX_HP,
  useCombatStore,
  type BotEntity,
} from '../../state/combatStore';
import { useGameStore } from '../../state/gameStore';
import { usePlayerStore } from '../../state/playerStore';
import { useEffectsStore } from '../../state/effectsStore';
import { MAP_RADIUS } from '../../data/boundary';

const PLAYER_TORSO_Y = 1.0;

interface TickResult {
  vx: number;
  vz: number;
  facing: number;
}

export function tickBot(bot: BotEntity, dt: number, now: number): TickResult {
  const arc = BOT_ARCHETYPES[bot.faction];
  const player = usePlayerStore.getState();
  const game = useGameStore.getState();

  const dx = player.pos[0] - bot.pos[0];
  const dz = player.pos[2] - bot.pos[2];
  const dist = Math.hypot(dx, dz);
  const facing = dist > 0.01 ? Math.atan2(dx, dz) : bot.rotY;

  let vx = 0;
  let vz = 0;
  let nextState: BotEntity['state'] = bot.state;

  if (bot.state === 'dead') return { vx: 0, vz: 0, facing: bot.rotY };

  if (bot.faction === 'cop') {
    if (game.wanted >= 1 && dist < arc.aggroRadius) {
      nextState = dist < arc.attackRadius ? 'attack' : 'chase';
    } else if (bot.state === 'chase' || bot.state === 'attack') {
      nextState = 'patrol';
    } else if (!bot.state || bot.state === 'idle') {
      nextState = 'patrol';
    }
  } else if (bot.faction === 'gangster') {
    // turf-based aggression: if player in turf or attacked, chase
    if (bot.state === 'chase' || bot.state === 'attack') {
      nextState = dist < arc.attackRadius ? 'attack' : 'chase';
    } else {
      // detect player in territory radius (use aggroRadius as territory)
      if (dist < arc.aggroRadius) nextState = 'chase';
      else if (!bot.state || bot.state === 'idle') nextState = 'patrol';
    }
  } else if (bot.faction === 'civilian') {
    if (bot.state === 'flee') {
      // flee for 6s post-trigger
      if (now - bot.spawnAt > 0 && now - bot.lastAttackAt > 5000) nextState = 'patrol';
    } else {
      if (!bot.state || bot.state === 'idle') nextState = 'patrol';
    }
  }

  // movement based on state
  if (nextState === 'chase') {
    if (dist > 0.5) {
      vx = (dx / dist) * arc.speed;
      vz = (dz / dist) * arc.speed;
    }
  } else if (nextState === 'attack') {
    // try to maintain attack range; small strafe-back if too close
    if (dist < arc.attackRadius * 0.6 && dist > 0.5) {
      vx = -(dx / dist) * arc.speed * 0.6;
      vz = -(dz / dist) * arc.speed * 0.6;
    }
    // shoot
    maybeShoot(bot, arc.weapon, player.pos, dist, now);
  } else if (nextState === 'flee') {
    if (dist < 30 && dist > 0.001) {
      vx = -(dx / dist) * arc.speed * 1.4;
      vz = -(dz / dist) * arc.speed * 1.4;
    }
  } else if (nextState === 'patrol') {
    // gentle wander using bot id hash
    const seed = bot.spawnAt * 0.0007;
    const t = now * 0.0004 + seed;
    vx = Math.cos(t) * arc.speed * 0.4;
    vz = Math.sin(t * 1.3) * arc.speed * 0.4;
  }

  if (nextState !== bot.state) {
    useCombatStore.getState().updateBot(bot.id, { state: nextState });
  }

  // clamp inside map
  const newX = bot.pos[0] + vx * dt;
  const newZ = bot.pos[2] + vz * dt;
  const r = Math.hypot(newX, newZ);
  if (r > MAP_RADIUS - 4) {
    vx *= -1;
    vz *= -1;
  }

  return { vx, vz, facing };
}

const SHOT_INTERVAL: Record<string, number> = {
  pistol: 800,
  shotgun: 1400,
  fist: 0,
  bat: 0,
};

function maybeShoot(
  bot: BotEntity,
  weaponId: keyof typeof WEAPONS,
  playerPos: [number, number, number],
  dist: number,
  now: number,
) {
  const interval = SHOT_INTERVAL[weaponId] ?? 1000;
  if (now - bot.lastAttackAt < interval) return;
  const w = WEAPONS[weaponId];
  if (dist > w.range) return;

  useCombatStore.getState().updateBot(bot.id, { lastAttackAt: now });

  const from: [number, number, number] = [bot.pos[0], bot.pos[1] + 1.2, bot.pos[2]];
  const to: [number, number, number] = [playerPos[0], playerPos[1] + PLAYER_TORSO_Y, playerPos[2]];
  useEffectsStore.getState().pushBullet({
    from,
    to,
    t0: now,
    ttl: 110,
    color: '#ffb070',
  });

  // simple hit chance scaling with distance
  const hitChance = Math.max(0.25, 1 - dist / w.range);
  if (Math.random() < hitChance) {
    const dmg = w.damage * (0.6 + Math.random() * 0.4);
    const after = Math.max(0, useCombatStore.getState().playerHp - dmg);
    useCombatStore.getState().damagePlayer(dmg);
    useEffectsStore.getState().pushDamage({
      pos: [playerPos[0], playerPos[1] + PLAYER_TORSO_Y, playerPos[2]],
      t0: now,
      ttl: 280,
      color: '#ff3a3a',
      big: false,
    });
    if (after === 0) {
      // player will be respawned by RespawnSystem
    }
    if (after < PLAYER_MAX_HP * 0.05) {
      // critical health flicker — handled by HUD
    }
  }
}
