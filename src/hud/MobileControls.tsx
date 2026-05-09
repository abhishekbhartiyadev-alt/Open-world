import { useEffect, useRef } from 'react';
import { useGameStore } from '../state/gameStore';

const SIZE = 130;
const KNOB = 50;

export default function MobileControls() {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const activeId = useRef<number | null>(null);
  const center = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const base = baseRef.current!;
    const knob = knobRef.current!;

    function reset() {
      knob.style.transform = `translate(0px, 0px)`;
      useGameStore.getState().setMovement({ x: 0, y: 0 });
    }

    function onDown(e: PointerEvent) {
      if (activeId.current !== null) return;
      const rect = base.getBoundingClientRect();
      center.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      activeId.current = e.pointerId;
      base.setPointerCapture(e.pointerId);
      onMove(e);
    }
    function onMove(e: PointerEvent) {
      if (activeId.current !== e.pointerId || !center.current) return;
      const dx = e.clientX - center.current.x;
      const dy = e.clientY - center.current.y;
      const max = SIZE / 2 - KNOB / 4;
      const len = Math.hypot(dx, dy);
      const nx = len > max ? (dx / len) * max : dx;
      const ny = len > max ? (dy / len) * max : dy;
      knob.style.transform = `translate(${nx}px, ${ny}px)`;
      const ux = nx / max;
      const uy = -ny / max; // invert: drag up = forward
      useGameStore.getState().setMovement({ x: ux, y: uy });
    }
    function onUp(e: PointerEvent) {
      if (activeId.current !== e.pointerId) return;
      activeId.current = null;
      base.releasePointerCapture?.(e.pointerId);
      reset();
    }

    base.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      base.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  function pressBtn(
    key: 'jump' | 'vehicle' | 'interact' | 'fire' | 'sprint',
    val: boolean,
  ) {
    useGameStore.getState().setAction(key, val);
  }

  const btnStyle: React.CSSProperties = {
    width: 64,
    height: 64,
    borderRadius: 999,
    background: 'rgba(11,13,18,0.7)',
    color: '#e6e9ef',
    border: '1px solid #3a3f49',
    fontSize: 14,
    fontWeight: 700,
    pointerEvents: 'auto',
    userSelect: 'none',
    touchAction: 'none',
    display: 'grid',
    placeItems: 'center',
  };

  return (
    <>
      {/* JOYSTICK left bottom */}
      <div
        ref={baseRef}
        style={{
          position: 'absolute',
          left: 22,
          bottom: 28,
          width: SIZE,
          height: SIZE,
          borderRadius: '50%',
          background: 'rgba(11,13,18,0.55)',
          border: '1px solid rgba(255,255,255,0.1)',
          pointerEvents: 'auto',
          touchAction: 'none',
        }}
      >
        <div
          ref={knobRef}
          style={{
            position: 'absolute',
            left: SIZE / 2 - KNOB / 2,
            top: SIZE / 2 - KNOB / 2,
            width: KNOB,
            height: KNOB,
            borderRadius: '50%',
            background: 'rgba(230,233,239,0.85)',
            boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
            transform: 'translate(0,0)',
          }}
        />
      </div>

      {/* ACTION BUTTONS right bottom */}
      <div
        style={{
          position: 'absolute',
          right: 22,
          bottom: 28,
          display: 'grid',
          gridTemplateColumns: 'repeat(2, auto)',
          gap: 10,
        }}
      >
        <button
          style={{
            ...btnStyle,
            background: 'rgba(255,58,58,0.85)',
            color: '#fff',
            border: '1px solid rgba(255,180,180,0.7)',
            boxShadow: '0 0 12px rgba(255,58,58,0.6)',
          }}
          onPointerDown={() => pressBtn('fire', true)}
          onPointerUp={() => pressBtn('fire', false)}
          onPointerCancel={() => pressBtn('fire', false)}
        >
          FIRE
        </button>
        <button
          style={btnStyle}
          onPointerDown={() => pressBtn('jump', true)}
          onPointerUp={() => pressBtn('jump', false)}
          onPointerCancel={() => pressBtn('jump', false)}
        >
          ▲
        </button>
        <button
          style={btnStyle}
          onPointerDown={() => pressBtn('sprint', true)}
          onPointerUp={() => pressBtn('sprint', false)}
          onPointerCancel={() => pressBtn('sprint', false)}
        >
          ⚡
        </button>
        <button
          style={btnStyle}
          onPointerDown={() => pressBtn('vehicle', true)}
          onPointerUp={() => pressBtn('vehicle', false)}
          onPointerCancel={() => pressBtn('vehicle', false)}
        >
          F
        </button>
        <button
          style={{ ...btnStyle, gridColumn: '1 / span 2' }}
          onPointerDown={() => pressBtn('interact', true)}
          onPointerUp={() => pressBtn('interact', false)}
          onPointerCancel={() => pressBtn('interact', false)}
        >
          E · Enter
        </button>
      </div>
    </>
  );
}
