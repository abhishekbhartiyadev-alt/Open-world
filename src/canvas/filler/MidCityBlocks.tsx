import { useMemo } from 'react';
import { RigidBody } from '@react-three/rapier';
import { STREET_LAYOUT, type Plot } from '../street/streetLayout';

interface SubBuilding {
  pos: [number, number, number];
  rotY: number;
  w: number;
  d: number;
  h: number;
  bodyColor: string;
  bandColor: string;
  hasAwning: boolean;
}

const BODY_TONES = ['#1a1f2c', '#22293a', '#15192a', '#2a2236', '#1d2530', '#332238'];
const BAND_TONES = ['#ff3d8a', '#5fe9ff', '#a78bff', '#ffd24a', '#7cf2c7', '#ff7a3a'];

function rand(seed: number): number {
  const s = Math.sin(seed * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

function buildingsForPlot(plot: Plot, plotId: number): SubBuilding[] {
  const out: SubBuilding[] = [];
  const subHalfX = plot.halfX / 2;
  const subHalfZ = plot.halfZ / 2;
  for (let i = 0; i < 2; i++) {
    for (let j = 0; j < 2; j++) {
      const subId = plotId * 13 + i * 5 + j;
      if (rand(subId * 41) < 0.15) continue;
      const cx = plot.cx + (j === 0 ? -subHalfX : subHalfX);
      const cz = plot.cz + (i === 0 ? -subHalfZ : subHalfZ);
      const padX = subHalfX * 0.85;
      const padZ = subHalfZ * 0.85;
      const w = Math.min(padX * 1.7, 4 + rand(subId * 11) * 3.5);
      const d = Math.min(padZ * 1.7, 4 + rand(subId * 13) * 3.5);
      const h = 6 + rand(subId * 17) * 16;
      out.push({
        pos: [cx, 0, cz],
        rotY: Math.floor(rand(subId * 19) * 4) * (Math.PI / 2),
        w,
        d,
        h,
        bodyColor: BODY_TONES[Math.floor(rand(subId * 23) * BODY_TONES.length)],
        bandColor: BAND_TONES[Math.floor(rand(subId * 29) * BAND_TONES.length)],
        hasAwning: rand(subId * 31) > 0.55,
      });
    }
  }
  return out;
}

function buildAllBuildings(): SubBuilding[] {
  const all: SubBuilding[] = [];
  STREET_LAYOUT.plots.forEach((plot, idx) => {
    if (plot.reserved !== null) return;
    if (Math.hypot(plot.cx, plot.cz) < 50) return;
    all.push(...buildingsForPlot(plot, idx + 1));
  });
  return all;
}

function Block({ b }: { b: SubBuilding }) {
  const { w, d, h, bodyColor, bandColor, hasAwning } = b;
  return (
    <group position={b.pos} rotation={[0, b.rotY, 0]}>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={bodyColor} roughness={0.7} metalness={0.3} />
        </mesh>
      </RigidBody>
      <mesh position={[0, h + 0.15, 0]}>
        <boxGeometry args={[w + 0.3, 0.25, d + 0.3]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
      <mesh position={[0, h * 0.55, d / 2 + 0.04]}>
        <boxGeometry args={[w * 0.92, 0.12, 0.04]} />
        <meshBasicMaterial color={bandColor} toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.6, d / 2 + 0.04]}>
        <planeGeometry args={[w * 0.7, 1.6]} />
        <meshBasicMaterial color={bandColor} transparent opacity={0.35} toneMapped={false} />
      </mesh>
      <mesh position={[0, h * 0.78, d / 2 + 0.04]}>
        <planeGeometry args={[w * 0.65, h * 0.18]} />
        <meshBasicMaterial color="#ffd28a" transparent opacity={0.25} toneMapped={false} />
      </mesh>
      {hasAwning && (
        <mesh position={[0, 2.8, d / 2 + 0.5]}>
          <boxGeometry args={[w * 0.85, 0.12, 0.9]} />
          <meshStandardMaterial color={bandColor} emissive={bandColor} emissiveIntensity={0.5} />
        </mesh>
      )}
      <mesh position={[w / 2 + 0.18, h * 0.4, 0.5]}>
        <boxGeometry args={[0.32, 0.4, 0.5]} />
        <meshStandardMaterial color="#a4a8b3" />
      </mesh>
    </group>
  );
}

export default function MidCityBlocks() {
  const blocks = useMemo(buildAllBuildings, []);
  return (
    <group>
      {blocks.map((b, i) => (
        <Block key={i} b={b} />
      ))}
    </group>
  );
}
