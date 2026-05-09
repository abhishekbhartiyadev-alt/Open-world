import { create } from 'zustand';

export interface BulletFx {
  id: number;
  from: [number, number, number];
  to: [number, number, number];
  t0: number;
  ttl: number;
  color: string;
}

export interface DamageFx {
  id: number;
  pos: [number, number, number];
  t0: number;
  ttl: number;
  color: string;
  big: boolean;
}

export interface MeleeFx {
  id: number;
  origin: [number, number, number];
  rotY: number;
  t0: number;
  ttl: number;
}

interface EffectsState {
  bullets: BulletFx[];
  damages: DamageFx[];
  melees: MeleeFx[];
  pushBullet: (b: Omit<BulletFx, 'id'>) => void;
  pushDamage: (d: Omit<DamageFx, 'id'>) => void;
  pushMelee: (m: Omit<MeleeFx, 'id'>) => void;
  prune: (now: number) => void;
}

let nextId = 1;

export const useEffectsStore = create<EffectsState>((set) => ({
  bullets: [],
  damages: [],
  melees: [],
  pushBullet: (b) =>
    set((s) => ({ bullets: [...s.bullets, { ...b, id: nextId++ }] })),
  pushDamage: (d) =>
    set((s) => ({ damages: [...s.damages, { ...d, id: nextId++ }] })),
  pushMelee: (m) =>
    set((s) => ({ melees: [...s.melees, { ...m, id: nextId++ }] })),
  prune: (now) =>
    set((s) => ({
      bullets: s.bullets.filter((b) => now - b.t0 < b.ttl),
      damages: s.damages.filter((d) => now - d.t0 < d.ttl),
      melees: s.melees.filter((m) => now - m.t0 < m.ttl),
    })),
}));
