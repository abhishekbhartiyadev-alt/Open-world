import { useEffect, useState } from 'react';
import { usePlayerStore } from '../state/playerStore';
import { useGameStore } from '../state/gameStore';

export default function Speedometer() {
  const [speed, setSpeed] = useState(0);
  const [mode, setMode] = useState<'foot' | 'car'>('foot');
  const isMobile = useGameStore((s) => s.isMobile);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = usePlayerStore.getState();
      setSpeed(p.speed);
      setMode(p.mode);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (mode !== 'car') return null;

  const mph = Math.round(speed * 3.0); // arbitrary world->mph
  const max = 70;
  const pct = Math.min(1, mph / max);

  return (
    <div
      style={{
        position: 'absolute',
        right: 14,
        bottom: isMobile ? 130 : 18,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-end',
        gap: 6,
        pointerEvents: 'none',
        fontFamily: 'var(--display)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'baseline',
          gap: 10,
          padding: '8px 14px',
          background: 'rgba(7,9,15,0.85)',
          border: '1px solid rgba(95,233,255,0.18)',
          borderRadius: 6,
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
        }}
      >
        <div
          style={{
            fontSize: 44,
            letterSpacing: 1,
            color: '#fff',
            textShadow: '0 0 14px rgba(95,233,255,0.35)',
            lineHeight: 0.9,
          }}
        >
          {String(mph).padStart(3, '0')}
        </div>
        <div
          style={{
            fontFamily: 'var(--mono)',
            fontSize: 10,
            letterSpacing: 2,
            color: 'var(--cyan)',
          }}
        >
          MPH
        </div>
      </div>
      <div
        style={{
          width: 180,
          height: 6,
          borderRadius: 3,
          background: 'rgba(255,255,255,0.08)',
          overflow: 'hidden',
          border: '1px solid rgba(95,233,255,0.18)',
        }}
      >
        <div
          style={{
            width: `${pct * 100}%`,
            height: '100%',
            background: `linear-gradient(90deg, var(--cyan), var(--magenta) 60%, var(--gold))`,
            transition: 'width 80ms linear',
            boxShadow: '0 0 10px rgba(255,61,138,0.6)',
          }}
        />
      </div>
    </div>
  );
}
