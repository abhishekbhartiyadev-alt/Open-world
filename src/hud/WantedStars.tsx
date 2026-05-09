import { useEffect, useState } from 'react';
import { useGameStore } from '../state/gameStore';

export default function WantedStars() {
  const [wanted, setWanted] = useState(0);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setWanted(useGameStore.getState().wanted);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      style={{
        position: 'absolute',
        top: 138,
        left: 14,
        display: 'flex',
        gap: 3,
        pointerEvents: 'none',
        fontFamily: 'var(--display)',
        background: 'rgba(7,9,15,0.7)',
        padding: '6px 10px',
        borderRadius: 4,
        border: '1px solid rgba(255,58,58,0.3)',
        backdropFilter: 'blur(8px)',
      }}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const lit = i < wanted;
        return (
          <div
            key={i}
            style={{
              fontSize: 18,
              color: lit ? '#ff3a3a' : 'rgba(255,255,255,0.18)',
              textShadow: lit ? '0 0 12px rgba(255,58,58,0.9)' : 'none',
              animation: lit && i === wanted - 1 ? 'starPulse 1.2s ease-in-out infinite' : undefined,
              fontWeight: 800,
              letterSpacing: 1,
            }}
          >
            ★
          </div>
        );
      })}
      <style>{`
        @keyframes starPulse { 0%,100% { transform: scale(1) } 50% { transform: scale(1.18) } }
      `}</style>
    </div>
  );
}
