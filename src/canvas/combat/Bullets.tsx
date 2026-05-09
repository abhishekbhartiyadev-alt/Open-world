import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { useEffectsStore } from '../../state/effectsStore';

export default function Bullets() {
  const groupRef = useRef<THREE.Group>(null);
  const lastPrune = useRef(0);

  useFrame(() => {
    const now = performance.now();
    if (now - lastPrune.current > 50) {
      useEffectsStore.getState().prune(now);
      lastPrune.current = now;
    }
  });

  // Subscribe to bullets/damages/melees so re-renders happen naturally
  const bullets = useEffectsStore((s) => s.bullets);
  const damages = useEffectsStore((s) => s.damages);
  const melees = useEffectsStore((s) => s.melees);
  const now = performance.now();

  return (
    <group ref={groupRef}>
      {bullets.map((b) => {
        const fade = 1 - (now - b.t0) / b.ttl;
        if (fade <= 0) return null;
        const dx = b.to[0] - b.from[0];
        const dy = b.to[1] - b.from[1];
        const dz = b.to[2] - b.from[2];
        const len = Math.hypot(dx, dy, dz);
        if (len < 0.001) return null;
        const mid: [number, number, number] = [
          (b.from[0] + b.to[0]) / 2,
          (b.from[1] + b.to[1]) / 2,
          (b.from[2] + b.to[2]) / 2,
        ];
        const dirVec = new THREE.Vector3(dx, dy, dz).normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dirVec,
        );
        return (
          <mesh
            key={b.id}
            position={mid}
            quaternion={quat}
          >
            <cylinderGeometry args={[0.04, 0.04, len, 5]} />
            <meshBasicMaterial
              color={b.color}
              transparent
              opacity={fade}
              toneMapped={false}
            />
          </mesh>
        );
      })}

      {damages.map((d) => {
        const fade = 1 - (now - d.t0) / d.ttl;
        if (fade <= 0) return null;
        const scale = (d.big ? 0.45 : 0.28) * (1 + (1 - fade) * 1.4);
        return (
          <mesh key={d.id} position={d.pos} scale={scale}>
            <icosahedronGeometry args={[1, 0]} />
            <meshBasicMaterial
              color={d.color}
              transparent
              opacity={fade}
              toneMapped={false}
            />
          </mesh>
        );
      })}

      {melees.map((m) => {
        const t = (now - m.t0) / m.ttl;
        if (t >= 1) return null;
        const fade = 1 - t;
        const radius = 1.4 + t * 0.6;
        return (
          <mesh
            key={m.id}
            position={m.origin}
            rotation={[-Math.PI / 2, 0, m.rotY]}
          >
            <ringGeometry args={[radius - 0.15, radius + 0.05, 16, 1, 0, Math.PI / 1.6]} />
            <meshBasicMaterial
              color="#ffffff"
              transparent
              opacity={fade * 0.55}
              toneMapped={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </group>
  );
}
