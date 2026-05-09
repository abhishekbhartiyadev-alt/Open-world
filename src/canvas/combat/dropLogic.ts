import { BOT_ARCHETYPES } from '../../data/bots';
import type { BotEntity } from '../../state/combatStore';
import { usePickupStore } from '../../state/pickupStore';
import type { WeaponId } from '../../data/weapons';

const DROP_TTL = 30_000;

export function dropFromBot(bot: BotEntity, now: number) {
  const arc = BOT_ARCHETYPES[bot.faction];
  const add = usePickupStore.getState().add;
  const pos: [number, number, number] = [bot.pos[0], 0.4, bot.pos[2]];

  if (arc.weaponDropChance > 0 && Math.random() < arc.weaponDropChance) {
    const weaponId: WeaponId = arc.weapon;
    add({
      kind: 'weapon',
      weaponId,
      pos: [pos[0] + (Math.random() - 0.5) * 0.6, pos[1], pos[2] + (Math.random() - 0.5) * 0.6],
      ttl: DROP_TTL,
      t0: now,
      source: 'drop',
    });
  }
  if (arc.ammoDropChance > 0 && Math.random() < arc.ammoDropChance) {
    add({
      kind: 'ammo',
      weaponId: arc.weapon,
      amount: 12,
      pos: [pos[0] + (Math.random() - 0.5) * 0.6, pos[1], pos[2] + (Math.random() - 0.5) * 0.6],
      ttl: DROP_TTL,
      t0: now,
      source: 'drop',
    });
  }
}
