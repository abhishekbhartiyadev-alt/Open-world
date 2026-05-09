import { useEffect, useState } from 'react';
import { useWeaponStore } from '../state/weaponStore';
import { WEAPONS, WEAPON_ORDER, type WeaponId } from '../data/weapons';

export default function WeaponWheel() {
  const [snap, setSnap] = useState({
    current: 'fist' as WeaponId,
    inventory: new Set<WeaponId>(['fist']),
  });

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const ws = useWeaponStore.getState();
      setSnap({ current: ws.current, inventory: new Set(ws.inventory) });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      style={{
        position: 'absolute',
        right: 14,
        bottom: 14,
        display: 'flex',
        gap: 6,
        pointerEvents: 'none',
        fontFamily: 'var(--mono)',
      }}
    >
      {WEAPON_ORDER.map((id, i) => {
        const w = WEAPONS[id];
        const owned = snap.inventory.has(id);
        const active = snap.current === id;
        return (
          <div
            key={id}
            style={{
              width: 56,
              height: 56,
              borderRadius: 6,
              background: 'rgba(7,9,15,0.85)',
              border: active
                ? `2px solid ${w.color}`
                : '1px solid rgba(255,255,255,0.15)',
              boxShadow: active ? `0 0 16px ${w.color}88` : 'none',
              opacity: owned ? 1 : 0.3,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              backdropFilter: 'blur(6px)',
              transition: 'all 120ms ease',
              transform: active ? 'translateY(-3px)' : 'none',
            }}
          >
            <div
              style={{
                fontSize: 9,
                letterSpacing: 1.4,
                color: active ? w.color : 'rgba(255,255,255,0.5)',
              }}
            >
              {i + 1}
            </div>
            <div
              style={{
                fontSize: 11,
                fontFamily: 'var(--display)',
                letterSpacing: 1,
                color: active ? '#fff' : 'rgba(255,255,255,0.7)',
                textTransform: 'uppercase',
              }}
            >
              {w.name}
            </div>
          </div>
        );
      })}
    </div>
  );
}
