import type { WeaponId } from './weapons';

export type BotFaction = 'civilian' | 'cop' | 'gangster';

export interface BotArchetype {
  id: BotFaction;
  hp: number;
  speed: number;
  weapon: WeaponId;
  aggroRadius: number;
  attackRadius: number;
  cashDrop: [number, number];
  weaponDropChance: number;
  ammoDropChance: number;
}

export const BOT_ARCHETYPES: Record<BotFaction, BotArchetype> = {
  civilian: {
    id: 'civilian',
    hp: 40,
    speed: 1.4,
    weapon: 'fist',
    aggroRadius: 0,
    attackRadius: 0,
    cashDrop: [5, 25],
    weaponDropChance: 0,
    ammoDropChance: 0,
  },
  cop: {
    id: 'cop',
    hp: 80,
    speed: 3.4,
    weapon: 'pistol',
    aggroRadius: 30,
    attackRadius: 14,
    cashDrop: [40, 90],
    weaponDropChance: 0.6,
    ammoDropChance: 1,
  },
  gangster: {
    id: 'gangster',
    hp: 60,
    speed: 2.8,
    weapon: 'pistol',
    aggroRadius: 22,
    attackRadius: 12,
    cashDrop: [25, 70],
    weaponDropChance: 0.4,
    ammoDropChance: 0.7,
  },
};

export const GANG_TURFS: Array<{ pos: [number, number, number]; radius: number }> = [
  { pos: [-25, 0, 0], radius: 8 },
  { pos: [25, 0, 0], radius: 8 },
];
