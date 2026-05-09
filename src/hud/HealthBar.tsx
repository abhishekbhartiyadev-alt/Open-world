import { useEffect, useState } from 'react';
import { useCombatStore, PLAYER_MAX_HP } from '../state/combatStore';

export default function HealthBar() {
  const [hp, setHp] = useState(PLAYER_MAX_HP);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setHp(useCombatStore.getState().playerHp);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pct = Math.max(0, Math.min(1, hp / PLAYER_MAX_HP));
  const critical = pct < 0.25;

  return (
    <div
      style={{
        position: 'absolute',
        top: 90,
        left: 14,
        width: 240,
        pointerEvents: 'none',
        fontFamily: 'var(--mono)',
      }}
    >
      <div
        style={{
          fontSize: 9,
          letterSpacing: 2.5,
          color: critical ? '#ff3a3a' : '#ffffff',
          marginBottom: 4,
          textShadow: '0 1px 2px rgba(0,0,0,0.6)',
        }}
      >
        HEALTH {Math.round(hp)}
      </div>
      <div
        style={{
          height: 14,
          background: 'rgba(7,9,15,0.85)',
          border: '1px solid rgba(255,255,255,0.18)',
          borderRadius: 3,
          overflow: 'hidden',
          backdropFilter: 'blur(8px)',
          boxShadow: critical ? '0 0 18px rgba(255,58,58,0.6)' : '0 4px 14px rgba(0,0,0,0.4)',
        }}
      >
        <div
          style={{
            width: `${pct * 100}%`,
            height: '100%',
            background: critical
              ? 'linear-gradient(90deg, #ff3a3a, #ff7a4a)'
              : 'linear-gradient(90deg, #4aff8a, #5fe9ff)',
            transition: 'width 120ms ease-out',
            animation: critical ? 'hpFlick 0.6s ease-in-out infinite' : undefined,
          }}
        />
      </div>
      <style>{`
        @keyframes hpFlick { 0%,100% { opacity: 1 } 50% { opacity: 0.55 } }
      `}</style>
    </div>
  );
}
