import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useRailFollower } from './useRailFollower';
import { ringPath } from './paths';

interface CarConfig {
  speed: number;
  initialT: number;
  body: string;
  bodyDark: string;
  roof: string;
  taxi?: boolean;
}

const CARS: CarConfig[] = [
  { speed: 5.5, initialT: 0.0, body: '#2dafa6', bodyDark: '#1c7e78', roof: '#0e1a2c' },
  { speed: 4.6, initialT: 0.4, body: '#f5c842', bodyDark: '#c69a26', roof: '#1c1f25' },
  { speed: 4.0, initialT: 0.75, body: '#101218', bodyDark: '#070a10', roof: '#fefefe', taxi: true },
];

function CarMesh({ body, bodyDark, roof, taxi }: { body: string; bodyDark: string; roof: string; taxi?: boolean }) {
  const wheels = useRef<Array<THREE.Group | null>>([null, null, null, null]);
  useFrame((_, dt) => {
    // approximate wheel rotation based on a fixed travel rate; cosmetic
    wheels.current.forEach((g) => {
      if (g) g.rotation.x += dt * 6;
    });
  });

  return (
    <group>
      <mesh castShadow position={[0, 0.35, 0]}>
        <boxGeometry args={[1.85, 0.4, 3.6]} />
        <meshStandardMaterial color={bodyDark} roughness={0.55} metalness={0.2} />
      </mesh>
      <mesh castShadow position={[0, 0.65, 0]}>
        <boxGeometry args={[2.0, 0.5, 3.8]} />
        <meshStandardMaterial color={body} roughness={0.5} metalness={0.25} />
      </mesh>
      <mesh castShadow position={[0, 1.1, -0.1]}>
        <boxGeometry args={[1.75, 0.55, 1.9]} />
        <meshStandardMaterial color={roof} roughness={0.5} metalness={0.05} />
      </mesh>
      {/* windshield */}
      <mesh position={[0, 1.12, 0.9]} rotation={[-0.3, 0, 0]}>
        <boxGeometry args={[1.65, 0.55, 0.05]} />
        <meshStandardMaterial color="#0e1a2c" emissive="#5fe9ff" emissiveIntensity={0.35} roughness={0.2} metalness={0.4} />
      </mesh>
      {/* taxi sign */}
      {taxi && (
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[0.6, 0.2, 0.4]} />
          <meshStandardMaterial color="#f5c842" emissive="#f5c842" emissiveIntensity={1.4} />
        </mesh>
      )}
      {/* headlights */}
      <mesh position={[-0.6, 0.6, 1.92]}>
        <boxGeometry args={[0.32, 0.2, 0.04]} />
        <meshStandardMaterial color="#fff7cf" emissive="#fff7cf" emissiveIntensity={2} />
      </mesh>
      <mesh position={[0.6, 0.6, 1.92]}>
        <boxGeometry args={[0.32, 0.2, 0.04]} />
        <meshStandardMaterial color="#fff7cf" emissive="#fff7cf" emissiveIntensity={2} />
      </mesh>
      {/* taillights */}
      <mesh position={[0, 0.7, -1.92]}>
        <boxGeometry args={[1.6, 0.16, 0.04]} />
        <meshStandardMaterial color="#ff2a4a" emissive="#ff2a4a" emissiveIntensity={1.4} />
      </mesh>
      {/* wheels */}
      {[
        [-0.95, 0.36, 1.25],
        [0.95, 0.36, 1.25],
        [-0.95, 0.36, -1.25],
        [0.95, 0.36, -1.25],
      ].map((p, i) => (
        <group key={i} position={p as [number, number, number]} ref={(el) => (wheels.current[i] = el)}>
          <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.36, 0.36, 0.3, 14]} />
            <meshStandardMaterial color="#0a0c12" roughness={0.95} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.2, 0.2, 0.32, 8]} />
            <meshStandardMaterial color="#cdd2dc" roughness={0.4} metalness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function TrafficCar({ cfg, path }: { cfg: CarConfig; path: ReadonlyArray<readonly [number, number, number]> }) {
  const groupRef = useRef<THREE.Group>(null);
  const sample = useRailFollower({
    path,
    speed: cfg.speed,
    initialT: cfg.initialT,
    speedJitter: 0.05,
    speedJitterFreq: 0.4,
  });
  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const s = sample.current;
    g.position.set(s.pos[0], s.pos[1] - 0.1, s.pos[2]);
    g.rotation.y = s.heading;
  });
  return (
    <group ref={groupRef}>
      <CarMesh body={cfg.body} bodyDark={cfg.bodyDark} roof={cfg.roof} taxi={cfg.taxi} />
    </group>
  );
}

export default function Traffic() {
  const path = useMemo(() => ringPath(), []);
  return (
    <group>
      {CARS.map((c, i) => (
        <TrafficCar key={i} cfg={c} path={path} />
      ))}
    </group>
  );
}
