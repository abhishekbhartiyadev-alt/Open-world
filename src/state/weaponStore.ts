import { create } from 'zustand';
import { WEAPONS, WEAPON_ORDER, type WeaponId } from '../data/weapons';

interface WeaponState {
  inventory: Set<WeaponId>;
  ammo: Record<WeaponId, number>;
  current: WeaponId;

  reset: () => void;
  select: (id: WeaponId) => void;
  cycleNext: () => void;
  cyclePrev: () => void;
  hasWeapon: (id: WeaponId) => boolean;
  unlockWeapon: (id: WeaponId) => void;
  addAmmo: (id: WeaponId, amount: number) => void;
  consumeAmmo: (id: WeaponId, amount?: number) => boolean;
  dropAll: () => void;
}

const startingAmmo: Record<WeaponId, number> = {
  fist: 0,
  bat: 0,
  pistol: 0,
  shotgun: 0,
};

export const useWeaponStore = create<WeaponState>((set, get) => ({
  inventory: new Set<WeaponId>(['fist']),
  ammo: { ...startingAmmo },
  current: 'fist',

  reset: () => set({
    inventory: new Set<WeaponId>(['fist']),
    ammo: { ...startingAmmo },
    current: 'fist',
  }),

  select: (id) => {
    if (!get().inventory.has(id)) return;
    set({ current: id });
  },

  cycleNext: () => {
    const inv = get().inventory;
    const cur = get().current;
    const idx = WEAPON_ORDER.indexOf(cur);
    for (let i = 1; i <= WEAPON_ORDER.length; i++) {
      const next = WEAPON_ORDER[(idx + i) % WEAPON_ORDER.length];
      if (inv.has(next)) {
        set({ current: next });
        return;
      }
    }
  },

  cyclePrev: () => {
    const inv = get().inventory;
    const cur = get().current;
    const idx = WEAPON_ORDER.indexOf(cur);
    for (let i = 1; i <= WEAPON_ORDER.length; i++) {
      const next = WEAPON_ORDER[(idx - i + WEAPON_ORDER.length) % WEAPON_ORDER.length];
      if (inv.has(next)) {
        set({ current: next });
        return;
      }
    }
  },

  hasWeapon: (id) => get().inventory.has(id),

  unlockWeapon: (id) => {
    const inv = new Set(get().inventory);
    inv.add(id);
    set({ inventory: inv });
  },

  addAmmo: (id, amount) => {
    const cap = WEAPONS[id].ammoMax ?? 0;
    if (cap === 0) return;
    set((s) => ({
      ammo: { ...s.ammo, [id]: Math.min(cap, (s.ammo[id] ?? 0) + amount) },
    }));
  },

  consumeAmmo: (id, amount = 1) => {
    const cap = WEAPONS[id].ammoMax;
    if (cap === undefined) return true; // melee, infinite
    const have = get().ammo[id] ?? 0;
    if (have < amount) return false;
    set((s) => ({ ammo: { ...s.ammo, [id]: have - amount } }));
    return true;
  },

  dropAll: () => set({
    inventory: new Set<WeaponId>(['fist']),
    ammo: { ...startingAmmo },
    current: 'fist',
  }),
}));
