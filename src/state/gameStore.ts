import { create } from 'zustand';

export interface InputVector { x: number; y: number; }
export interface ActionState {
  jump: boolean;
  vehicle: boolean;
  interact: boolean;
  fire: boolean;
  sprint: boolean;
}

interface GameState {
  paused: boolean;
  isMobile: boolean;
  movement: InputVector;
  look: InputVector;
  actions: ActionState;
  carPos: [number, number, number];
  lastUserLook: number;
  wanted: number;
  cash: number;
  lastCrimeAt: number;

  setPaused: (p: boolean) => void;
  setMobile: (m: boolean) => void;
  setMovement: (v: InputVector) => void;
  setLook: (v: InputVector) => void;
  setAction: (k: keyof ActionState, v: boolean) => void;
  setCarPos: (p: [number, number, number]) => void;
  setLastUserLook: (t: number) => void;
  setWanted: (w: number) => void;
  bumpWanted: (delta: number) => void;
  setCash: (c: number) => void;
  addCash: (delta: number) => void;
  registerCrime: (delta: number) => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  paused: false,
  isMobile: false,
  movement: { x: 0, y: 0 },
  look: { x: 0, y: 0 },
  actions: { jump: false, vehicle: false, interact: false, fire: false, sprint: false },
  carPos: [3, 0.8, 4],
  lastUserLook: 0,
  wanted: 0,
  cash: 0,
  lastCrimeAt: 0,

  setPaused: (paused) => set({ paused }),
  setMobile: (isMobile) => set({ isMobile }),
  setMovement: (movement) => set({ movement }),
  setLook: (look) => set({ look }),
  setAction: (k, v) => set((s) => ({ actions: { ...s.actions, [k]: v } })),
  setCarPos: (carPos) => set({ carPos }),
  setLastUserLook: (lastUserLook) => set({ lastUserLook }),
  setWanted: (wanted) => set({ wanted: Math.max(0, Math.min(5, wanted)) }),
  bumpWanted: (delta) => {
    const next = Math.max(0, Math.min(5, get().wanted + delta));
    set({ wanted: next });
  },
  setCash: (cash) => set({ cash: Math.max(0, cash) }),
  addCash: (delta) => set((s) => ({ cash: Math.max(0, s.cash + delta) })),
  registerCrime: (delta) => {
    const next = Math.max(0, Math.min(5, get().wanted + delta));
    set({ wanted: next, lastCrimeAt: performance.now() });
  },
}));
