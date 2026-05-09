import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../state/playerStore';
import { GANG_TURFS } from '../data/bots';
import { HOSPITAL_POS } from '../data/boundary';
import { useCombatStore } from '../state/combatStore';

const SIZE = 160;
const WORLD = 100; // half-extent

export default function Minimap() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    canvas.width = SIZE * window.devicePixelRatio;
    canvas.height = SIZE * window.devicePixelRatio;
    canvas.style.width = `${SIZE}px`;
    canvas.style.height = `${SIZE}px`;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    let raf = 0;
    const render = () => {
      const player = usePlayerStore.getState();

      ctx.clearRect(0, 0, SIZE, SIZE);
      // bg
      ctx.fillStyle = '#0e1117';
      ctx.fillRect(0, 0, SIZE, SIZE);

      // grass
      ctx.fillStyle = '#22382a';
      ctx.fillRect(0, 0, SIZE, SIZE);

      // roads (cross + ring)
      ctx.fillStyle = '#3b3f47';
      ctx.fillRect(0, SIZE / 2 - 6, SIZE, 12);
      ctx.fillRect(SIZE / 2 - 6, 0, 12, SIZE);
      // ring (4 segments)
      const r1 = (50 + WORLD) / (WORLD * 2) * SIZE;
      const r2 = (-50 + WORLD) / (WORLD * 2) * SIZE;
      ctx.fillRect(0, r1 - 5, SIZE, 10);
      ctx.fillRect(0, r2 - 5, SIZE, 10);
      ctx.fillRect(r1 - 5, 0, 10, SIZE);
      ctx.fillRect(r2 - 5, 0, 10, SIZE);

      // gang turf zones (red translucent)
      for (const t of GANG_TURFS) {
        const x = ((t.pos[0] + WORLD) / (WORLD * 2)) * SIZE;
        const z = ((t.pos[2] + WORLD) / (WORLD * 2)) * SIZE;
        const r = (t.radius / (WORLD * 2)) * SIZE;
        ctx.fillStyle = 'rgba(220,40,60,0.22)';
        ctx.beginPath();
        ctx.arc(x, z, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,80,100,0.7)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // hospital
      const hx = ((HOSPITAL_POS[0] + WORLD) / (WORLD * 2)) * SIZE;
      const hz = ((HOSPITAL_POS[2] + WORLD) / (WORLD * 2)) * SIZE;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx - 4, hz - 4, 8, 8);
      ctx.fillStyle = '#d62a2a';
      ctx.fillRect(hx - 1, hz - 3, 2, 6);
      ctx.fillRect(hx - 3, hz - 1, 6, 2);

      // bots (cops blue, gang red, civ grey small)
      const bots = useCombatStore.getState().bots;
      for (const id in bots) {
        const b = bots[id];
        if (b.state === 'dead') continue;
        const bx = ((b.pos[0] + WORLD) / (WORLD * 2)) * SIZE;
        const bz = ((b.pos[2] + WORLD) / (WORLD * 2)) * SIZE;
        if (bx < 0 || bx > SIZE || bz < 0 || bz > SIZE) continue;
        if (b.faction === 'cop') ctx.fillStyle = '#4a8dff';
        else if (b.faction === 'gangster') ctx.fillStyle = '#ff4a6d';
        else ctx.fillStyle = 'rgba(200,200,200,0.6)';
        const r = b.faction === 'civilian' ? 1.5 : 2.5;
        ctx.beginPath();
        ctx.arc(bx, bz, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // player
      const px = ((player.pos[0] + WORLD) / (WORLD * 2)) * SIZE;
      const pz = ((player.pos[2] + WORLD) / (WORLD * 2)) * SIZE;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(px, pz, 3.5, 0, Math.PI * 2);
      ctx.fill();
      // direction arrow
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, pz);
      ctx.lineTo(px + Math.sin(player.rotY) * 8, pz + Math.cos(player.rotY) * 8);
      ctx.stroke();

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      style={{
        position: 'absolute',
        top: 14,
        right: 14,
        padding: 6,
        background: 'rgba(11,13,18,0.7)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 12,
        pointerEvents: 'none',
        boxShadow: '0 6px 20px rgba(0,0,0,0.4)',
      }}
    >
      <canvas ref={ref} style={{ display: 'block', borderRadius: 8 }} />
    </div>
  );
}
