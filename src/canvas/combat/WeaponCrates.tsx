import { useEffect } from 'react';
import { usePickupStore } from '../../state/pickupStore';
import type { WeaponId } from '../../data/weapons';

interface CrateSpec {
  kind: 'weapon' | 'ammo';
  weaponId?: WeaponId;
  pos: [number, number, number];
}

const CRATES: CrateSpec[] = [
  // CITY CORE — visible, easy reach
  { kind: 'weapon', weaponId: 'bat', pos: [3, 0.4, 0] },
  { kind: 'weapon', weaponId: 'bat', pos: [-12, 0.4, 4] },
  { kind: 'weapon', weaponId: 'bat', pos: [12, 0.4, 12] },
  { kind: 'weapon', weaponId: 'pistol', pos: [-8, 0.4, -8] },
  { kind: 'weapon', weaponId: 'pistol', pos: [8, 0.4, -8] },
  { kind: 'weapon', weaponId: 'pistol', pos: [16, 0.4, -16] },
  { kind: 'weapon', weaponId: 'pistol', pos: [-22, 0.4, -22] },
  { kind: 'weapon', weaponId: 'pistol', pos: [28, 0.4, 22] },
  { kind: 'weapon', weaponId: 'shotgun', pos: [-20, 0.4, 12] },
  { kind: 'weapon', weaponId: 'shotgun', pos: [22, 0.4, -10] },
  { kind: 'weapon', weaponId: 'shotgun', pos: [-44, 0.4, 4] },
  { kind: 'weapon', weaponId: 'shotgun', pos: [44, 0.4, -4] },

  // AMMO inside city
  { kind: 'ammo', weaponId: 'pistol', pos: [-4, 0.4, -16] },
  { kind: 'ammo', weaponId: 'pistol', pos: [4, 0.4, 14] },
  { kind: 'ammo', weaponId: 'pistol', pos: [-4, 0.4, -32] },
  { kind: 'ammo', weaponId: 'pistol', pos: [8, 0.4, 30] },
  { kind: 'ammo', weaponId: 'pistol', pos: [-26, 0.4, 0] },
  { kind: 'ammo', weaponId: 'pistol', pos: [26, 0.4, 0] },
  { kind: 'ammo', weaponId: 'shotgun', pos: [0, 0.4, -28] },
  { kind: 'ammo', weaponId: 'shotgun', pos: [0, 0.4, 28] },
  { kind: 'ammo', weaponId: 'shotgun', pos: [-30, 0.4, 38] },
  { kind: 'ammo', weaponId: 'shotgun', pos: [34, 0.4, -34] },
];

export default function WeaponCrates() {
  useEffect(() => {
    const add = usePickupStore.getState().add;
    const now = performance.now();
    for (const c of CRATES) {
      add({
        kind: c.kind,
        weaponId: c.weaponId,
        pos: c.pos,
        ttl: 0,
        t0: now,
        source: 'crate',
        amount: c.kind === 'ammo' ? 24 : undefined,
      });
    }
  }, []);

  return null;
}
