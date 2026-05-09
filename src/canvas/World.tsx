import { RigidBody } from '@react-three/rapier';
import { useMemo } from 'react';

const GROUND_HALF = 50;

function Tree({ position, scale }: { position: [number, number, number]; scale: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 1.1, 6]} />
        <meshStandardMaterial color="#5a3b22" roughness={1} />
      </mesh>
      <mesh castShadow position={[0, 1.7, 0]}>
        <icosahedronGeometry args={[1.0, 0]} />
        <meshStandardMaterial color="#3f7d40" roughness={1} />
      </mesh>
      <mesh castShadow position={[0.4, 2.1, 0.1]}>
        <icosahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial color="#4d9050" roughness={1} />
      </mesh>
    </group>
  );
}

function Bench({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh castShadow position={[0, 0.45, 0]}>
        <boxGeometry args={[1.7, 0.1, 0.5]} />
        <meshStandardMaterial color="#6e4a2c" roughness={1} />
      </mesh>
      <mesh castShadow position={[0, 0.7, -0.18]}>
        <boxGeometry args={[1.7, 0.45, 0.05]} />
        <meshStandardMaterial color="#6e4a2c" roughness={1} />
      </mesh>
      {[-1, 1].map((sgn) => (
        <mesh key={sgn} castShadow position={[sgn * 0.7, 0.2, 0]}>
          <boxGeometry args={[0.08, 0.4, 0.5]} />
          <meshStandardMaterial color="#0a0c12" />
        </mesh>
      ))}
    </group>
  );
}

export default function World() {
  const trees = useMemo(() => {
    const arr: Array<{ pos: [number, number, number]; scale: number }> = [];
    const spots: Array<[number, number]> = [
      [-46, -46], [46, -46], [-46, 46], [46, 46],
      [-46, 0], [46, 0], [0, -46], [0, 46],
    ];
    spots.forEach(([x, z], i) => {
      arr.push({ pos: [x, 0, z], scale: 0.95 + ((i * 17) % 9) * 0.06 });
    });
    return arr;
  }, []);

  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid" friction={1} restitution={0}>
        <mesh receiveShadow position={[0, -0.05, 0]}>
          <boxGeometry args={[GROUND_HALF * 2, 0.1, GROUND_HALF * 2]} />
          <meshStandardMaterial color="#5e8a4c" roughness={1} />
        </mesh>
      </RigidBody>

      <mesh receiveShadow position={[0, 0.018, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 9]} />
        <meshStandardMaterial color="#c4a878" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.019, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.5, 6.0, 48]} />
        <meshBasicMaterial color="#f5c842" toneMapped={false} />
      </mesh>
      <mesh receiveShadow position={[0, 0.4, 0]}>
        <cylinderGeometry args={[1.4, 1.6, 0.8, 24]} />
        <meshStandardMaterial color="#cdc1a4" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[1.2, 1.2, 0.1, 24]} />
        <meshStandardMaterial
          color="#5fe9ff"
          emissive="#5fe9ff"
          emissiveIntensity={0.6}
          transparent
          opacity={0.7}
        />
      </mesh>
      <mesh castShadow position={[0, 1.6, 0]}>
        <coneGeometry args={[0.35, 1.4, 6]} />
        <meshStandardMaterial color="#f5c842" emissive="#f5c842" emissiveIntensity={0.6} />
      </mesh>

      {trees.map((t, i) => (
        <Tree key={i} position={t.pos} scale={t.scale} />
      ))}

      <Bench position={[0, 0, 6.5]} />
      <Bench position={[0, 0, -6.5]} rotY={Math.PI} />
      <Bench position={[6.5, 0, 0]} rotY={-Math.PI / 2} />
      <Bench position={[-6.5, 0, 0]} rotY={Math.PI / 2} />
    </group>
  );
}
