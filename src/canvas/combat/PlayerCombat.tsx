import { useFrame, useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { tryFirePlayerWeapon } from './fireWeapon';
import { useGameStore } from '../../state/gameStore';
import { usePlayerStore } from '../../state/playerStore';

export default function PlayerCombat() {
  const { camera } = useThree();

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (e.button === 0) useGameStore.getState().setAction('fire', true);
    };
    const onUp = (e: MouseEvent) => {
      if (e.button === 0) useGameStore.getState().setAction('fire', false);
    };
    const onBlur = () => useGameStore.getState().setAction('fire', false);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useFrame(() => {
    const game = useGameStore.getState();
    if (game.paused) return;
    if (!game.actions.fire) return;
    const player = usePlayerStore.getState();
    if (player.mode !== 'foot') return;
    tryFirePlayerWeapon(camera, player.pos, performance.now());
  });

  return null;
}
