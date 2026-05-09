import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useRailFollower } from './useRailFollower';
import { SIDEWALKS } from './paths';
import { useSettingsStore } from '../../state/settingsStore';

type Archetype = 'jogger' | 'suit' | 'tourist' | 'skater';

interface PedConfig {
  path: keyof typeof SIDEWALKS;
  speed: number;
  initialT: number;
  archetype: Archetype;
}

const PEDS: PedConfig[] = [
  { path: 'northX', speed: 1.6, initialT: 0.0,  archetype: 'jogger' },
  { path: 'northX', speed: 1.1, initialT: 0.4,  archetype: 'tourist' },
  { path: 'northX', speed: 1.3, initialT: 0.7,  archetype: 'suit' },
  { path: 'southX', speed: 1.4, initialT: 0.1,  archetype: 'skater' },
  { path: 'southX', speed: 1.0, initialT: 0.55, archetype: 'tourist' },
  { path: 'southX', speed: 1.7, initialT: 0.85, archetype: 'jogger' },
  { path: 'eastZ',  speed: 1.2, initialT: 0.05, archetype: 'suit' },
  { path: 'eastZ',  speed: 1.5, initialT: 0.45, archetype: 'jogger' },
  { path: 'eastZ',  speed: 1.0, initialT: 0.8,  archetype: 'tourist' },
  { path: 'westZ',  speed: 1.3, initialT: 0.15, archetype: 'skater' },
  { path: 'westZ',  speed: 1.6, initialT: 0.5,  archetype: 'jogger' },
  { path: 'westZ',  speed: 1.1, initialT: 0.9,  archetype: 'suit' },
];

const PALETTE: Record<Archetype, { top: string; bottom: string; skin: string; hat: string; accent?: string }> = {
  jogger:  { top: '#22b3c9', bottom: '#1d2747', skin: '#e8b87f', hat: '#0a0c12', accent: '#f5c842' },
  suit:    { top: '#1c1f25', bottom: '#1c1f25', skin: '#f1c19a', hat: '#1c1f25', accent: '#e9eaf1' },
  tourist: { top: '#ff9d3a', bottom: '#3a4d6e', skin: '#f5c89a', hat: '#5fe9ff' },
  skater:  { top: '#7cf2c7', bottom: '#0a0c12', skin: '#d8a87a', hat: '#ff3d8a' },
};

function PedestrianMesh({ archetype }: { archetype: Archetype }) {
  const palette = PALETTE[archetype];
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const phase = clock.elapsedTime * 8 + (archetype.length * 1.7);
    const swing = 0.55;
    if (leftLeg.current) leftLeg.current.rotation.x = Math.sin(phase) * swing;
    if (rightLeg.current) rightLeg.current.rotation.x = -Math.sin(phase) * swing;
    if (leftArm.current) leftArm.current.rotation.x = -Math.sin(phase) * swing * 0.8;
    if (rightArm.current) rightArm.current.rotation.x = Math.sin(phase) * swing * 0.8;
    if (torso.current) torso.current.position.y = Math.abs(Math.sin(phase)) * 0.04;
  });

  return (
    <group position={[0, 0.0, 0]}>
      <group ref={torso}>
        <mesh castShadow position={[0, 0.7, 0]}>
          <boxGeometry args={[0.42, 0.2, 0.3]} />
          <meshStandardMaterial color={palette.bottom} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0, 1.0, 0]}>
          <boxGeometry args={[0.55, 0.5, 0.32]} />
          <meshStandardMaterial color={palette.top} roughness={0.75} />
        </mesh>
        <mesh castShadow position={[0, 1.45, 0]}>
          <boxGeometry args={[0.28, 0.28, 0.26]} />
          <meshStandardMaterial color={palette.skin} roughness={0.85} />
        </mesh>
        <mesh castShadow position={[0, 1.62, -0.02]}>
          <boxGeometry args={[0.3, 0.1, 0.28]} />
          <meshStandardMaterial color={palette.hat} roughness={0.85} />
        </mesh>
        {archetype === 'tourist' && (
          <mesh position={[0.22, 1.05, 0.18]}>
            <boxGeometry args={[0.16, 0.12, 0.06]} />
            <meshStandardMaterial color="#0a0c12" emissive={palette.hat} emissiveIntensity={0.4} />
          </mesh>
        )}
        {palette.accent && (
          <mesh position={[0, 1.0, 0.165]}>
            <boxGeometry args={[0.12, 0.45, 0.02]} />
            <meshStandardMaterial color={palette.accent} emissive={palette.accent} emissiveIntensity={0.3} />
          </mesh>
        )}

        <group ref={leftArm} position={[-0.34, 1.18, 0]}>
          <mesh castShadow position={[0, -0.28, 0]}>
            <capsuleGeometry args={[0.08, 0.4, 4, 6]} />
            <meshStandardMaterial color={palette.top} roughness={0.75} />
          </mesh>
        </group>
        <group ref={rightArm} position={[0.34, 1.18, 0]}>
          <mesh castShadow position={[0, -0.28, 0]}>
            <capsuleGeometry args={[0.08, 0.4, 4, 6]} />
            <meshStandardMaterial color={palette.top} roughness={0.75} />
          </mesh>
        </group>
      </group>
      <group ref={leftLeg} position={[-0.12, 0.55, 0]}>
        <mesh castShadow position={[0, -0.27, 0]}>
          <capsuleGeometry args={[0.09, 0.4, 4, 6]} />
          <meshStandardMaterial color={palette.bottom} roughness={0.85} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[0.12, 0.55, 0]}>
        <mesh castShadow position={[0, -0.27, 0]}>
          <capsuleGeometry args={[0.09, 0.4, 4, 6]} />
          <meshStandardMaterial color={palette.bottom} roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
}

function Pedestrian({ cfg }: { cfg: PedConfig }) {
  const groupRef = useRef<THREE.Group>(null);
  const sample = useRailFollower({
    path: SIDEWALKS[cfg.path],
    speed: cfg.speed,
    initialT: cfg.initialT,
    speedJitter: 0.12,
    speedJitterFreq: 0.7,
  });

  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const s = sample.current;
    g.position.set(s.pos[0], s.pos[1], s.pos[2]);
    g.rotation.y = s.heading;
  });

  return (
    <group ref={groupRef}>
      <PedestrianMesh archetype={cfg.archetype} />
    </group>
  );
}

export default function Pedestrians() {
  const quality = useSettingsStore((s) => s.quality);
  const list = quality === 'low' ? PEDS.slice(0, 6) : PEDS;
  return (
    <group>
      {list.map((p, i) => (
        <Pedestrian key={i} cfg={p} />
      ))}
    </group>
  );
}
