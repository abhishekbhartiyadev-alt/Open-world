import { useEffect } from 'react';
import { useGameStore } from '../state/gameStore';
import { useWeaponStore } from '../state/weaponStore';
import { WEAPON_ORDER } from '../data/weapons';

const KEY_MAP: Record<string, [keyof InputAxis, number]> = {
  KeyW: ['y', 1],
  ArrowUp: ['y', 1],
  KeyS: ['y', -1],
  ArrowDown: ['y', -1],
  KeyA: ['x', -1],
  ArrowLeft: ['x', -1],
  KeyD: ['x', 1],
  ArrowRight: ['x', 1],
};

interface InputAxis { x: number; y: number; }

export function useKeyboard() {
  useEffect(() => {
    const pressed = new Set<string>();

    const recompute = () => {
      let x = 0;
      let y = 0;
      pressed.forEach((code) => {
        const m = KEY_MAP[code];
        if (m) {
          if (m[0] === 'x') x += m[1];
          else y += m[1];
        }
      });
      // normalize diagonal
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.sqrt(2);
        x *= inv;
        y *= inv;
      }
      useGameStore.getState().setMovement({ x, y });
    };

    const onDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const code = e.code;
      if (KEY_MAP[code]) {
        pressed.add(code);
        recompute();
      }
      const g = useGameStore.getState();
      if (code === 'Space') g.setAction('jump', true);
      if (code === 'KeyF') g.setAction('vehicle', true);
      if (code === 'KeyE') g.setAction('interact', true);
      if (code === 'ShiftLeft' || code === 'ShiftRight') g.setAction('sprint', true);
      if (code === 'KeyQ') useWeaponStore.getState().cycleNext();
      if (code.startsWith('Digit')) {
        const idx = parseInt(code.slice(5), 10) - 1;
        if (idx >= 0 && idx < WEAPON_ORDER.length) {
          useWeaponStore.getState().select(WEAPON_ORDER[idx]);
        }
      }
    };

    const onUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (KEY_MAP[code]) {
        pressed.delete(code);
        recompute();
      }
      const g = useGameStore.getState();
      if (code === 'Space') g.setAction('jump', false);
      if (code === 'KeyF') g.setAction('vehicle', false);
      if (code === 'KeyE') g.setAction('interact', false);
      if (code === 'ShiftLeft' || code === 'ShiftRight') g.setAction('sprint', false);
    };

    const onBlur = () => {
      pressed.clear();
      recompute();
      const g = useGameStore.getState();
      g.setAction('jump', false);
      g.setAction('vehicle', false);
      g.setAction('interact', false);
      g.setAction('sprint', false);
    };

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);
}
