import { useEffect, useState } from 'react';
import { useGameStore } from '../state/gameStore';

export default function RotateOverlay() {
  const isMobile = useGameStore((s) => s.isMobile);
  const [portrait, setPortrait] = useState(
    typeof window !== 'undefined' && window.innerHeight > window.innerWidth,
  );

  useEffect(() => {
    const update = () => setPortrait(window.innerHeight > window.innerWidth);
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  if (!isMobile || !portrait) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'linear-gradient(135deg, #0b0d12 0%, #1a1f2c 60%, #2a1d2f 100%)',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#e6e9ef',
        textAlign: 'center',
        padding: 32,
        pointerEvents: 'auto',
      }}
    >
      <div
        style={{
          width: 96,
          height: 64,
          border: '4px solid #5fe9ff',
          borderRadius: 10,
          marginBottom: 24,
          position: 'relative',
          animation: 'rotate-pulse 1.6s ease-in-out infinite',
          boxShadow: '0 0 22px rgba(95, 233, 255, 0.55)',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 8,
            border: '2px solid rgba(95, 233, 255, 0.45)',
            borderRadius: 4,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: -10,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 22,
            height: 5,
            background: '#5fe9ff',
            borderRadius: 3,
          }}
        />
      </div>

      <div
        style={{
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: 2,
          marginBottom: 10,
          color: '#5fe9ff',
        }}
      >
        ROTATE DEVICE
      </div>
      <div
        style={{
          fontSize: 14,
          opacity: 0.75,
          maxWidth: 280,
          lineHeight: 1.5,
        }}
      >
        This game is best played in landscape mode.
        <br />
        Turn your phone sideways to continue.
      </div>

      <style>{`
        @keyframes rotate-pulse {
          0%, 100% { transform: rotate(0deg); }
          45%, 55% { transform: rotate(90deg); }
        }
      `}</style>
    </div>
  );
}
