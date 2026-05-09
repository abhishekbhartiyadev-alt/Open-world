export type WeaponId = 'fist' | 'bat' | 'pistol' | 'shotgun';
export type WeaponKind = 'melee' | 'gun';

export interface Weapon {
  id: WeaponId;
  kind: WeaponKind;
  name: string;
  damage: number;
  range: number;
  cooldownMs: number;
  ammoMax?: number;
  pellets?: number;
  spread?: number;
  color: string;
}

export const WEAPONS: Record<WeaponId, Weapon> = {
  fist: {
    id: 'fist',
    kind: 'melee',
    name: 'Fist',
    damage: 18,
    range: 1.6,
    cooldownMs: 380,
    color: '#f1c19a',
  },
  bat: {
    id: 'bat',
    kind: 'melee',
    name: 'Bat',
    damage: 36,
    range: 2.2,
    cooldownMs: 520,
    color: '#8a5a2c',
  },
  pistol: {
    id: 'pistol',
    kind: 'gun',
    name: 'Pistol',
    damage: 22,
    range: 60,
    cooldownMs: 200,
    ammoMax: 96,
    spread: 0.012,
    color: '#1c1f25',
  },
  shotgun: {
    id: 'shotgun',
    kind: 'gun',
    name: 'Shotgun',
    damage: 14,
    range: 22,
    cooldownMs: 720,
    ammoMax: 32,
    pellets: 6,
    spread: 0.09,
    color: '#3a2a1a',
  },
};

export const WEAPON_ORDER: WeaponId[] = ['fist', 'bat', 'pistol', 'shotgun'];

export function getWeapon(id: WeaponId): Weapon {
  return WEAPONS[id];
}
