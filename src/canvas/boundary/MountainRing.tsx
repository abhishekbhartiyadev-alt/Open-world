import { useMemo } from 'react';
import { RigidBody } from '@react-three/rapier';
import {
  MAP_RADIUS,
  RING_THICKNESS,
  RING_PEAK_HEIGHT,
  RING_BASE_HEIGHT,
  RING_SEGMENTS,
} from '../../data/boundary';

interface Block {
  pos: [number, number, number];
  size: [number, number, number];
  rotY: number;
  color: string;
}

function hash(i: number): number {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

export default function MountainRing() {
  const blocks = useMemo<Block[]>(() => {
    const out: Block[] = [];
    for (let i = 0; i < RING_SEGMENTS; i++) {
      const a = (i / RING_SEGMENTS) * Math.PI * 2;
      const noise = 0.55 + hash(i) * 0.6;
      const h = RING_BASE_HEIGHT + (RING_PEAK_HEIGHT - RING_BASE_HEIGHT) * noise;
      const r = MAP_RADIUS + RING_THICKNESS / 2;
      const arc = (Math.PI * 2) / RING_SEGMENTS;
      const w = r * arc * 1.05;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const tone = 0.6 + hash(i * 3) * 0.3;
      const r8 = Math.floor(110 + tone * 60);
      const g8 = Math.floor(105 + tone * 55);
      const b8 = Math.floor(100 + tone * 50);
      out.push({
        pos: [x, h / 2, z],
        size: [w, h, RING_THICKNESS],
        rotY: Math.atan2(z, x),
        color: `rgb(${r8},${g8},${b8})`,
      });
    }
    return out;
  }, []);

  return (
    <group>
      {blocks.map((b, i) => (
        <RigidBody
          key={i}
          type="fixed"
          colliders="cuboid"
          position={b.pos}
          rotation={[0, b.rotY, 0]}
        >
          <mesh receiveShadow>
            <boxGeometry args={b.size} />
            <meshStandardMaterial color={b.color} roughness={1} />
          </mesh>
        </RigidBody>
      ))}
    </group>
  );
}
