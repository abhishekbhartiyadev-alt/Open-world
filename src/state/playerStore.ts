import { create } from 'zustand';

export type PlayerMode = 'foot' | 'car';

interface PlayerState {
  mode: PlayerMode;
  pos: [number, number, number];
  rotY: number;
  speed: number;
  teleportToken: number;
  setMode: (m: PlayerMode) => void;
  setPos: (p: [number, number, number]) => void;
  setRotY: (r: number) => void;
  setSpeed: (s: number) => void;
  teleport: (p: [number, number, number]) => void;
}

export const usePlayerStore = create<PlayerState>((set) => ({
  mode: 'foot',
  pos: [0, 1, 8],
  rotY: 0,
  speed: 0,
  teleportToken: 0,
  setMode: (mode) => set({ mode }),
  setPos: (pos) => set({ pos }),
  setRotY: (rotY) => set({ rotY }),
  setSpeed: (speed) => set({ speed }),
  teleport: (pos) => set((s) => ({ pos, teleportToken: s.teleportToken + 1 })),
}));
