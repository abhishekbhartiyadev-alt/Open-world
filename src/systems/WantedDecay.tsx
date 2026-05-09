import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { useGameStore } from '../state/gameStore';

const COOLDOWN_MS = 60_000;
const STEP_MS = 25_000;

export default function WantedDecay() {
  const lastDecay = useRef(0);

  useFrame(() => {
    const now = performance.now();
    const game = useGameStore.getState();
    if (game.wanted <= 0) {
      lastDecay.current = now;
      return;
    }
    if (now - game.lastCrimeAt < COOLDOWN_MS) return;
    if (now - lastDecay.current < STEP_MS) return;
    game.bumpWanted(-1);
    lastDecay.current = now;
  });

  return null;
}
