import { create } from 'zustand';
import type { WeaponId } from '../data/weapons';

export type PickupKind = 'weapon' | 'ammo' | 'cash' | 'health';

export interface Pickup {
  id: number;
  kind: PickupKind;
  pos: [number, number, number];
  weaponId?: WeaponId;
  amount?: number;
  ttl: number; // ms; 0 = no expiry (crates)
  t0: number;
  source: 'drop' | 'crate';
  crateRespawnAt?: number; // for crate after pick
}

interface PickupState {
  pickups: Pickup[];
  add: (p: Omit<Pickup, 'id'>) => void;
  remove: (id: number) => void;
  setAll: (list: Pickup[]) => void;
}

let nextId = 1;

export const usePickupStore = create<PickupState>((set) => ({
  pickups: [],
  add: (p) =>
    set((s) => ({ pickups: [...s.pickups, { ...p, id: nextId++ }] })),
  remove: (id) =>
    set((s) => ({ pickups: s.pickups.filter((p) => p.id !== id) })),
  setAll: (list) => set({ pickups: list }),
}));
