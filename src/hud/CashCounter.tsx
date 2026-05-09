import { useEffect, useState } from 'react';
import { useGameStore } from '../state/gameStore';

export default function CashCounter() {
  const [cash, setCash] = useState(0);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setCash(useGameStore.getState().cash);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      style={{
        position: 'absolute',
        top: 14,
        right: 190,
        padding: '8px 14px',
        background: 'rgba(7,9,15,0.85)',
        border: '1px solid rgba(95,255,122,0.3)',
        borderRadius: 6,
        fontFamily: 'var(--display)',
        color: '#5fff7a',
        fontSize: 22,
        letterSpacing: 1,
        textShadow: '0 0 12px rgba(95,255,122,0.5)',
        pointerEvents: 'none',
        backdropFilter: 'blur(8px)',
      }}
    >
      ${cash.toLocaleString()}
    </div>
  );
}
