import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type React from 'react';
import * as THREE from 'three';
import { usePlayerStore } from '../../state/playerStore';
import { useWeaponStore } from '../../state/weaponStore';
import type { WeaponId } from '../../data/weapons';

function FistMesh() {
  return (
    <mesh castShadow position={[0, 0, 0]}>
      <sphereGeometry args={[0.11, 10, 8]} />
      <meshStandardMaterial color="#f1c19a" roughness={0.85} />
    </mesh>
  );
}

function BatMesh() {
  return (
    <group rotation={[Math.PI / 2.4, 0, 0]} position={[0, -0.15, 0.2]}>
      <mesh castShadow position={[0, 0.0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.3, 6]} />
        <meshStandardMaterial color="#3a2a1a" />
      </mesh>
      <mesh castShadow position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.09, 0.06, 0.7, 8]} />
        <meshStandardMaterial color="#8a5a2c" />
      </mesh>
    </group>
  );
}

function PistolMesh() {
  return (
    <group rotation={[0, 0, 0]} position={[0, -0.05, 0.08]}>
      <mesh castShadow position={[0, 0, 0.12]}>
        <boxGeometry args={[0.08, 0.12, 0.28]} />
        <meshStandardMaterial color="#1c1f25" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh castShadow position={[0, -0.12, 0.0]}>
        <boxGeometry args={[0.08, 0.18, 0.12]} />
        <meshStandardMaterial color="#2a1d10" />
      </mesh>
      <mesh position={[0, 0.04, 0.28]}>
        <boxGeometry args={[0.04, 0.04, 0.04]} />
        <meshStandardMaterial color="#5a5d65" metalness={0.8} />
      </mesh>
    </group>
  );
}

function ShotgunMesh() {
  return (
    <group position={[0, -0.05, 0.18]}>
      <mesh castShadow position={[0, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.7, 8]} />
        <meshStandardMaterial color="#1a1d22" metalness={0.5} />
      </mesh>
      <mesh castShadow position={[0, -0.04, -0.05]}>
        <boxGeometry args={[0.07, 0.13, 0.35]} />
        <meshStandardMaterial color="#3a2a1a" />
      </mesh>
    </group>
  );
}

const VARIANT: Record<WeaponId, () => React.ReactElement> = {
  fist: FistMesh,
  bat: BatMesh,
  pistol: PistolMesh,
  shotgun: ShotgunMesh,
};

export default function WeaponHold() {
  const groupRef = useRef<THREE.Group>(null);
  const current = useWeaponStore((s) => s.current);

  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const p = usePlayerStore.getState();
    if (p.mode === 'car') {
      g.visible = false;
      return;
    }
    g.visible = true;
    // anchor at right shoulder + forward in player rot
    const sin = Math.sin(p.rotY);
    const cos = Math.cos(p.rotY);
    const offX = 0.36 * cos + 0.25 * sin;
    const offZ = -0.36 * sin + 0.25 * cos;
    g.position.set(p.pos[0] + offX, p.pos[1] + 0.45, p.pos[2] + offZ);
    g.rotation.y = p.rotY;
  });

  const Mesh = VARIANT[current];
  return (
    <group ref={groupRef}>
      <Mesh />
    </group>
  );
}
