import { useEffect, useState } from 'react';
import { useCombatStore } from '../../state/combatStore';
import Cop from './Cop';
import Gangster from './Gangster';
import Civilian from './Civilian';

const GANG_COLORS = ['#9d2dff', '#0bc1a8'];

const CIV_PALETTES: Array<{ shirt: string; pants: string; skin: string }> = [
  { shirt: '#22b3c9', pants: '#1d2747', skin: '#e8b87f' },
  { shirt: '#ff9d3a', pants: '#3a4d6e', skin: '#f5c89a' },
  { shirt: '#7cf2c7', pants: '#0a0c12', skin: '#d8a87a' },
  { shirt: '#ff3d8a', pants: '#1c1f25', skin: '#f1c19a' },
  { shirt: '#f5c842', pants: '#2a2236', skin: '#caa07a' },
];

interface BotRef {
  id: string;
  faction: 'civilian' | 'cop' | 'gangster';
  gangIdx: 0 | 1;
  civIdx: number;
}

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export default function BotsLayer() {
  const [bots, setBots] = useState<BotRef[]>([]);

  useEffect(() => {
    let prevKey = '';
    let raf = 0;
    const tick = () => {
      const map = useCombatStore.getState().bots;
      const ids = Object.keys(map).sort();
      const key = ids.join('|');
      if (key !== prevKey) {
        prevKey = key;
        setBots(
          ids.map((id) => {
            const b = map[id];
            return {
              id,
              faction: b.faction,
              gangIdx: b.pos[0] < 0 ? 0 : 1,
              civIdx: hashStr(id) % CIV_PALETTES.length,
            };
          }),
        );
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <group>
      {bots.map((b) => {
        if (b.faction === 'cop') return <Cop key={b.id} id={b.id} />;
        if (b.faction === 'gangster')
          return <Gangster key={b.id} id={b.id} color={GANG_COLORS[b.gangIdx]} />;
        if (b.faction === 'civilian') {
          const p = CIV_PALETTES[b.civIdx];
          return <Civilian key={b.id} id={b.id} shirt={p.shirt} pants={p.pants} skin={p.skin} />;
        }
        return null;
      })}
    </group>
  );
}
