import { useEffect } from 'react';
import { useGameStore } from '../state/gameStore';

export function useMouseLook() {
  useEffect(() => {
    let dragging = false;
    let activeId: number | null = null;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-hud-interactive]')) return;
      if (target?.tagName !== 'CANVAS') return;
      dragging = true;
      activeId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || (activeId !== null && e.pointerId !== activeId)) return;
      const dx = (e.clientX - lastX) / window.innerWidth;
      const dy = (e.clientY - lastY) / window.innerHeight;
      lastX = e.clientX;
      lastY = e.clientY;
      const state = useGameStore.getState();
      const cur = state.look;
      // x = yaw (rotates around player), y = pitch (unused for now)
      state.setLook({ x: cur.x - dx * 4, y: cur.y + dy * 2 });
      // mark this as a user-driven camera change so auto-follow holds off
      useGameStore.setState({ lastUserLook: performance.now() });
    };
    const onUp = (e: PointerEvent) => {
      if (activeId !== null && e.pointerId !== activeId) return;
      dragging = false;
      activeId = null;
    };
    const onCancel = onUp;

    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onCancel, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, []);
}
