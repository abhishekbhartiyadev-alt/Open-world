import { create } from 'zustand';
import { BOT_ARCHETYPES, type BotFaction } from '../data/bots';

export const PLAYER_ID = 'player';
export const PLAYER_MAX_HP = 100;

export interface BotEntity {
  id: string;
  faction: BotFaction;
  hp: number;
  pos: [number, number, number];
  rotY: number;
  state: 'idle' | 'patrol' | 'flee' | 'chase' | 'attack' | 'dead';
  target?: string;
  lastAttackAt: number;
  spawnAt: number;
}

interface CombatState {
  playerHp: number;
  bots: Record<string, BotEntity>;

  resetPlayer: () => void;
  damagePlayer: (amount: number) => void;

  registerBot: (bot: BotEntity) => void;
  updateBot: (id: string, patch: Partial<BotEntity>) => void;
  removeBot: (id: string) => void;
  damageBot: (id: string, amount: number) => number; // returns new hp
}

let nextId = 1;
export function makeBotId(prefix: string): string {
  return `${prefix}-${nextId++}`;
}

export function spawnBot(
  faction: BotFaction,
  pos: [number, number, number],
  rotY = 0,
): BotEntity {
  const arc = BOT_ARCHETYPES[faction];
  return {
    id: makeBotId(faction),
    faction,
    hp: arc.hp,
    pos,
    rotY,
    state: faction === 'civilian' ? 'patrol' : 'patrol',
    lastAttackAt: 0,
    spawnAt: performance.now(),
  };
}

export const useCombatStore = create<CombatState>((set, get) => ({
  playerHp: PLAYER_MAX_HP,
  bots: {},

  resetPlayer: () => set({ playerHp: PLAYER_MAX_HP }),
  damagePlayer: (amount) => {
    const next = Math.max(0, get().playerHp - amount);
    set({ playerHp: next });
  },

  registerBot: (bot) => set((s) => ({ bots: { ...s.bots, [bot.id]: bot } })),
  updateBot: (id, patch) => {
    const cur = get().bots[id];
    if (!cur) return;
    set((s) => ({ bots: { ...s.bots, [id]: { ...cur, ...patch } } }));
  },
  removeBot: (id) => {
    const next = { ...get().bots };
    delete next[id];
    set({ bots: next });
  },
  damageBot: (id, amount) => {
    const cur = get().bots[id];
    if (!cur || cur.state === 'dead') return 0;
    const hp = Math.max(0, cur.hp - amount);
    const state: BotEntity['state'] = hp <= 0 ? 'dead' : cur.state;
    set((s) => ({ bots: { ...s.bots, [id]: { ...cur, hp, state } } }));
    return hp;
  },
}));
