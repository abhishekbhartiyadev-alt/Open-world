import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { Billboard, Text } from '@react-three/drei';
import { usePlayerStore } from '../state/playerStore';

export default function CarBeacon() {
  const groupRef = useRef<THREE.Group>(null);
  const arrowRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const onFoot = usePlayerStore.getState().mode === 'foot';
    g.visible = onFoot;
    if (!onFoot) return;
    const t = clock.elapsedTime;
    g.position.y = 3.4 + Math.sin(t * 2.4) * 0.25;
    if (arrowRef.current) {
      arrowRef.current.rotation.y = t * 1.6;
    }
  });

  return (
    <group ref={groupRef} position={[0, 3.4, 0]}>
      <mesh ref={arrowRef} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.5, 1.2, 5]} />
        <meshBasicMaterial color="#5fe9ff" toneMapped={false} transparent opacity={0.85} />
      </mesh>
      <pointLight color="#5fe9ff" intensity={1.4} distance={6} />
      <Billboard position={[0, 1.4, 0]}>
        <Text
          fontSize={0.42}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.06}
          outlineColor="#5fe9ff"
          characters="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789  "
        >
          F · DRIVE
        </Text>
      </Billboard>
    </group>
  );
}
