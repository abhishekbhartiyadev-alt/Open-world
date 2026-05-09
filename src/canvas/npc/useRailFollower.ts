import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import type { Path } from './paths';

export interface RailFollowerOpts {
  path: Path;
  speed: number;          // world units / sec along arc length
  initialT?: number;      // 0..1 starting param
  speedJitter?: number;   // adds sin-wave variance to speed (0..1)
  speedJitterFreq?: number;
}

export interface RailFollowerSample {
  pos: [number, number, number];
  heading: number;        // y-rotation rad
  t: number;
  speedNow: number;
}

export function useRailFollower(opts: RailFollowerOpts) {
  const { path, speed, initialT = 0, speedJitter = 0, speedJitterFreq = 1 } = opts;

  // precompute cumulative arc length (assumes closed loop: last->first)
  const { cum, total } = useMemo(() => {
    const c: number[] = [0];
    let s = 0;
    for (let i = 0; i < path.length; i++) {
      const a = path[i];
      const b = path[(i + 1) % path.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const dz = b[2] - a[2];
      s += Math.sqrt(dx * dx + dy * dy + dz * dz);
      c.push(s);
    }
    return { cum: c, total: s };
  }, [path]);

  const sample = useRef<RailFollowerSample>({
    pos: [path[0][0], path[0][1], path[0][2]],
    heading: 0,
    t: initialT,
    speedNow: speed,
  });
  const tRef = useRef(initialT);
  const tLocal = useRef(0);

  useFrame((_, dt) => {
    if (total <= 0) return;
    tLocal.current += dt;
    const jitter = 1 + speedJitter * Math.sin(tLocal.current * speedJitterFreq);
    const v = Math.max(0, speed * jitter);
    let t = tRef.current + (v * dt) / total;
    t = t - Math.floor(t);
    tRef.current = t;

    const distance = t * total;
    // find segment
    let i = 0;
    while (i < cum.length - 1 && cum[i + 1] < distance) i++;
    const segLen = cum[i + 1] - cum[i];
    const local = segLen > 0 ? (distance - cum[i]) / segLen : 0;
    const a = path[i];
    const b = path[(i + 1) % path.length];
    const x = a[0] + (b[0] - a[0]) * local;
    const y = a[1] + (b[1] - a[1]) * local;
    const z = a[2] + (b[2] - a[2]) * local;

    const tx = b[0] - a[0];
    const tz = b[2] - a[2];
    const heading = Math.atan2(tx, tz);

    sample.current.pos[0] = x;
    sample.current.pos[1] = y;
    sample.current.pos[2] = z;
    sample.current.heading = heading;
    sample.current.t = t;
    sample.current.speedNow = v;
  });

  return sample;
}
