import { useEffect, useState } from 'react';
import { useWeaponStore } from '../state/weaponStore';
import { WEAPONS } from '../data/weapons';

export default function AmmoCounter() {
  const [snap, setSnap] = useState({ id: 'fist', ammo: 0 });

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const ws = useWeaponStore.getState();
      setSnap({ id: ws.current, ammo: ws.ammo[ws.current] ?? 0 });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const w = WEAPONS[snap.id as keyof typeof WEAPONS];
  if (!w || w.kind !== 'gun') return null;

  return (
    <div
      style={{
        position: 'absolute',
        right: 14,
        bottom: 90,
        padding: '8px 14px',
        background: 'rgba(7,9,15,0.85)',
        border: '1px solid rgba(255,255,255,0.18)',
        borderRadius: 6,
        fontFamily: 'var(--mono)',
        color: '#fff',
        textAlign: 'right',
        pointerEvents: 'none',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div style={{ fontSize: 9, letterSpacing: 2, color: '#ffe04a' }}>AMMO</div>
      <div
        style={{
          fontFamily: 'var(--display)',
          fontSize: 28,
          lineHeight: 1,
          letterSpacing: 1,
          color: snap.ammo === 0 ? '#ff3a3a' : '#fff',
          textShadow: snap.ammo === 0 ? '0 0 10px rgba(255,58,58,0.6)' : 'none',
        }}
      >
        {snap.ammo}
      </div>
    </div>
  );
}
