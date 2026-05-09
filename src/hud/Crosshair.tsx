import { useEffect, useState } from 'react';
import { useWeaponStore } from '../state/weaponStore';
import { usePlayerStore } from '../state/playerStore';
import { WEAPONS } from '../data/weapons';

export default function Crosshair() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const ws = useWeaponStore.getState();
      const ps = usePlayerStore.getState();
      const w = WEAPONS[ws.current];
      setShow(w.kind === 'gun' && ps.mode === 'foot');
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!show) return null;

  return (
    <div
      style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: 26,
        height: 26,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: 0,
          right: 0,
          height: 1,
          background: 'rgba(255,255,255,0.7)',
          boxShadow: '0 0 4px rgba(0,0,0,0.6)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 0,
          bottom: 0,
          width: 1,
          background: 'rgba(255,255,255,0.7)',
          boxShadow: '0 0 4px rgba(0,0,0,0.6)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width: 4,
          height: 4,
          background: '#ff3a3a',
          borderRadius: '50%',
          transform: 'translate(-50%, -50%)',
          boxShadow: '0 0 6px rgba(255,58,58,0.6)',
        }}
      />
    </div>
  );
}
