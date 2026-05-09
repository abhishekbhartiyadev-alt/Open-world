import { useEffect, useState } from 'react';
import { useGameStore } from '../state/gameStore';
import { usePlayerStore } from '../state/playerStore';

const ENTER_DIST = 6.2;

export default function VehiclePrompt() {
  const isMobile = useGameStore((s) => s.isMobile);
  const [show, setShow] = useState(false);
  const [inCar, setInCar] = useState(false);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const p = usePlayerStore.getState();
      const car = useGameStore.getState().carPos;
      const driving = p.mode === 'car';
      setInCar(driving);
      if (driving) {
        setShow(true);
      } else {
        const dx = p.pos[0] - car[0];
        const dz = p.pos[2] - car[2];
        setShow(Math.hypot(dx, dz) < ENTER_DIST);
      }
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
        bottom: isMobile ? 220 : 130,
        left: '50%',
        transform: 'translateX(-50%)',
        background: 'rgba(11,13,18,0.7)',
        backdropFilter: 'blur(6px)',
        color: '#e6e9ef',
        padding: '8px 14px',
        borderRadius: 10,
        fontSize: 13,
        opacity: 0.9,
        pointerEvents: 'none',
      }}
    >
      <kbd
        style={{
          background: '#22262e',
          border: '1px solid #3a3f49',
          padding: '2px 7px',
          borderRadius: 6,
          fontSize: 12,
          marginRight: 8,
        }}
      >
        F
      </kbd>
      {inCar ? 'exit vehicle' : 'enter vehicle'}
    </div>
  );
}
