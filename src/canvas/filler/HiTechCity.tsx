import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { Text, Billboard } from '@react-three/drei';
import { MAP_RADIUS } from '../../data/boundary';

type TowerKind = 'glassSlab' | 'twinSpire' | 'steppedPyramid' | 'cylinder' | 'shard';

interface TowerSpec {
  pos: [number, number];
  rotY: number;
  kind: TowerKind;
  height: number;
  width: number;
  depth: number;
  bandColor: string;
  baseColor: string;
  windowColor: string;
  hologramText?: string;
  hologramColor?: string;
}

const NEON = ['#ff3d8a', '#5fe9ff', '#a78bff', '#ffd24a', '#7cf2c7', '#ff7a3a', '#ff4adb', '#48ffd5'];
const BASE_TONES = ['#0a0c12', '#10131a', '#171c28', '#1a1f2c', '#0e1320'];
const WINDOW_TONES = ['#0e1a2c', '#162236', '#0a1320'];
const HOLO_LINES = [
  'NIGHT CITY', 'NEO TOKYO', 'CHROME WORKS', 'SYNTH-77',
  'ARASAKA', 'GHOST WIRE', 'NEURO INC', 'ION DRIVE',
];

function rand(seed: number): number {
  const s = Math.sin(seed * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

const KINDS: TowerKind[] = ['glassSlab', 'twinSpire', 'steppedPyramid', 'cylinder', 'shard'];

function buildSpecs(): TowerSpec[] {
  const out: TowerSpec[] = [];
  let id = 1;
  // single ring, fewer towers, tighter to map
  const rings = [
    { count: 10, rMin: 56, rMax: 78, hMin: 22, hMax: 44 },
    { count: 12, rMin: 84, rMax: 108, hMin: 32, hMax: 70 },
  ];
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const aBase = (i / ring.count) * Math.PI * 2;
      const a = aBase + (rand(id * 7) - 0.5) * 0.18;
      const r = ring.rMin + rand(id * 3) * (ring.rMax - ring.rMin);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const kind = KINDS[Math.floor(rand(id * 11) * KINDS.length)];
      const h = ring.hMin + rand(id * 5) * (ring.hMax - ring.hMin);
      const w = 6 + rand(id * 13) * 5;
      const d = 6 + rand(id * 17) * 5;
      const bandColor = NEON[Math.floor(rand(id * 19) * NEON.length)];
      const baseColor = BASE_TONES[Math.floor(rand(id * 23) * BASE_TONES.length)];
      const windowColor = WINDOW_TONES[Math.floor(rand(id * 29) * WINDOW_TONES.length)];
      const hologram =
        rand(id * 31) > 0.78
          ? HOLO_LINES[Math.floor(rand(id * 37) * HOLO_LINES.length)]
          : undefined;
      out.push({
        pos: [x, z],
        rotY: -a + Math.PI / 2,
        kind,
        height: h,
        width: w,
        depth: d,
        bandColor,
        baseColor,
        windowColor,
        hologramText: hologram,
        hologramColor: bandColor,
      });
      id++;
    }
  }
  return out;
}

function WindowFace({
  w,
  h,
  d,
  bandColor,
}: {
  w: number;
  h: number;
  d: number;
  bandColor: string;
}) {
  // single emissive plane per face — no grid spam
  return (
    <>
      <mesh position={[0, h * 0.5, d / 2 + 0.02]}>
        <planeGeometry args={[w * 0.78, h * 0.85]} />
        <meshBasicMaterial
          color={bandColor}
          transparent
          opacity={0.18}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}

function NeonBands({ w, h, d, color, count = 3 }: { w: number; h: number; d: number; color: string; count?: number }) {
  const items: React.ReactElement[] = [];
  for (let i = 1; i <= count; i++) {
    const y = (i / (count + 1)) * h;
    items.push(
      <mesh key={`f-${i}`} position={[0, y, d / 2 + 0.04]}>
        <boxGeometry args={[w + 0.05, 0.16, 0.04]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>,
    );
  }
  return <group>{items}</group>;
}

function Beacon({ height, color }: { height: number; color: string }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const mat = m.material as THREE.MeshBasicMaterial;
    const t = clock.elapsedTime;
    mat.opacity = 0.45 + Math.abs(Math.sin(t * 3.5)) * 0.55;
  });
  return (
    <mesh ref={ref} position={[0, height + 0.6, 0]}>
      <sphereGeometry args={[0.28, 6, 6]} />
      <meshBasicMaterial color={color} transparent opacity={1} toneMapped={false} />
    </mesh>
  );
}

function GlassSlab({ s }: { s: TowerSpec }) {
  const { width: w, depth: d, height: h, baseColor, windowColor, bandColor } = s;
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={baseColor} roughness={0.4} metalness={0.6} />
        </mesh>
      </RigidBody>
      <WindowFace w={w} h={h} d={d} bandColor={windowColor} />
      <NeonBands w={w} h={h} d={d} color={bandColor} count={3} />
      <Beacon height={h} color={bandColor} />
    </group>
  );
}

function TwinSpire({ s }: { s: TowerSpec }) {
  const { width: w, depth: d, height: h, baseColor, bandColor } = s;
  const half = w * 0.45;
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-half, h / 2, 0]}>
          <boxGeometry args={[w * 0.4, h, d]} />
          <meshStandardMaterial color={baseColor} roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[half, (h * 0.85) / 2, 0]}>
          <boxGeometry args={[w * 0.4, h * 0.85, d]} />
          <meshStandardMaterial color={baseColor} roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0, h * 0.7, 0]}>
          <boxGeometry args={[w * 0.6, 1.2, d * 0.6]} />
          <meshStandardMaterial color={baseColor} roughness={0.4} metalness={0.5} />
        </mesh>
      </RigidBody>
      <mesh position={[0, h * 0.7, d / 2 * 0.6 + 0.03]}>
        <boxGeometry args={[w * 0.55, 0.8, 0.03]} />
        <meshBasicMaterial color={bandColor} toneMapped={false} />
      </mesh>
      <Beacon height={h} color={bandColor} />
    </group>
  );
}

function SteppedPyramid({ s }: { s: TowerSpec }) {
  const { width: w, depth: d, height: h, baseColor, bandColor } = s;
  const steps = 4;
  const stepMeshes: React.ReactElement[] = [];
  const neonMeshes: React.ReactElement[] = [];
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const sw = w * (1 - t * 0.55);
    const sd = d * (1 - t * 0.55);
    const sh = h / steps;
    const y = sh * (i + 0.5);
    stepMeshes.push(
      <mesh key={i} position={[0, y, 0]}>
        <boxGeometry args={[sw, sh, sd]} />
        <meshStandardMaterial color={baseColor} roughness={0.5} metalness={0.4} />
      </mesh>,
    );
    neonMeshes.push(
      <mesh key={`n-${i}`} position={[0, sh * (i + 1) - 0.06, sd / 2 + 0.04]}>
        <boxGeometry args={[sw + 0.05, 0.14, 0.04]} />
        <meshBasicMaterial color={bandColor} toneMapped={false} />
      </mesh>,
    );
  }
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        {stepMeshes}
      </RigidBody>
      {neonMeshes}
      <Beacon height={h} color={bandColor} />
    </group>
  );
}

function CylinderTower({ s }: { s: TowerSpec }) {
  const { width: w, height: h, baseColor, bandColor } = s;
  const radius = w * 0.45;
  return (
    <group>
      <RigidBody type="fixed" colliders="hull">
        <mesh position={[0, h / 2, 0]}>
          <cylinderGeometry args={[radius * 0.85, radius, h, 12]} />
          <meshStandardMaterial color={baseColor} roughness={0.4} metalness={0.7} />
        </mesh>
      </RigidBody>
      {[0.3, 0.6, 0.9].map((t, i) => (
        <mesh key={i} position={[0, t * h, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius + 0.04, 0.09, 4, 18]} />
          <meshBasicMaterial color={bandColor} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, h + 0.4, 0]}>
        <sphereGeometry args={[radius * 0.85, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={baseColor} roughness={0.3} metalness={0.85} />
      </mesh>
      <Beacon height={h + 1.2} color={bandColor} />
    </group>
  );
}

function ShardTower({ s }: { s: TowerSpec }) {
  const { width: w, depth: d, height: h, baseColor, windowColor, bandColor } = s;
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={baseColor} roughness={0.3} metalness={0.85} />
        </mesh>
      </RigidBody>
      <mesh position={[0, h + 1.5, 0]} rotation={[0, 0, 0.18]}>
        <coneGeometry args={[w * 0.55, 4, 4]} />
        <meshStandardMaterial color={baseColor} roughness={0.3} metalness={0.85} />
      </mesh>
      <WindowFace w={w} h={h} d={d} bandColor={windowColor} />
      <NeonBands w={w} h={h} d={d} color={bandColor} count={4} />
      <Beacon height={h + 4} color={bandColor} />
    </group>
  );
}

function Hologram({
  text,
  color,
  width,
  height,
  yOffset,
}: {
  text: string;
  color: string;
  width: number;
  height: number;
  yOffset: number;
}) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    g.position.y = yOffset + Math.sin(clock.elapsedTime * 1.2) * 0.12;
  });
  return (
    <Billboard ref={ref} position={[0, yOffset, 0]}>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} toneMapped={false} />
      </mesh>
      <Text
        position={[0, 0, 0.06]}
        fontSize={Math.min(height * 0.55, width / Math.max(text.length, 6))}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.05}
        outlineColor={color}
        characters="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789·-· "
      >
        {text}
      </Text>
    </Billboard>
  );
}

function Tower({ s }: { s: TowerSpec }) {
  return (
    <group position={[s.pos[0], 0, s.pos[1]]} rotation={[0, s.rotY, 0]}>
      {s.kind === 'glassSlab' && <GlassSlab s={s} />}
      {s.kind === 'twinSpire' && <TwinSpire s={s} />}
      {s.kind === 'steppedPyramid' && <SteppedPyramid s={s} />}
      {s.kind === 'cylinder' && <CylinderTower s={s} />}
      {s.kind === 'shard' && <ShardTower s={s} />}
      {s.hologramText && (
        <Hologram
          text={s.hologramText}
          color={s.hologramColor ?? s.bandColor}
          width={Math.max(s.width * 0.95, 6)}
          height={Math.max(s.height * 0.16, 3)}
          yOffset={s.height * 0.55 + 4}
        />
      )}
    </group>
  );
}

function GroundNeonRing() {
  const items = useMemo(() => {
    const out: { pos: [number, number, number]; rot: number; len: number; color: string }[] = [];
    const count = 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const start = 50;
      const end = MAP_RADIUS - 18;
      const len = end - start;
      const mid = (start + end) / 2;
      out.push({
        pos: [Math.cos(a) * mid, 0.02, Math.sin(a) * mid],
        rot: -a + Math.PI / 2,
        len,
        color: NEON[i % NEON.length],
      });
    }
    return out;
  }, []);
  return (
    <group>
      {items.map((it, i) => (
        <mesh
          key={i}
          position={it.pos}
          rotation={[-Math.PI / 2, 0, it.rot]}
        >
          <planeGeometry args={[0.4, it.len]} />
          <meshBasicMaterial color={it.color} transparent opacity={0.5} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

export default function HiTechCity() {
  const specs = useMemo(() => buildSpecs(), []);
  return (
    <group>
      <GroundNeonRing />
      {specs.map((s, i) => (
        <Tower key={i} s={s} />
      ))}
    </group>
  );
}
