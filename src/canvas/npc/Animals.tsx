import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useRailFollower } from './useRailFollower';
import { figure8, outerCircle, plazaOval, squirrelLoop } from './paths';
import { useSettingsStore } from '../../state/settingsStore';

/* ──────── Dog ──────── */
function DogMesh({ color = '#c8a063' }: { color?: string }) {
  const fl = useRef<THREE.Group>(null);
  const fr = useRef<THREE.Group>(null);
  const bl = useRef<THREE.Group>(null);
  const br = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const p = clock.elapsedTime * 9;
    if (fl.current) fl.current.rotation.x = Math.sin(p) * 0.45;
    if (fr.current) fr.current.rotation.x = -Math.sin(p) * 0.45;
    if (bl.current) bl.current.rotation.x = -Math.sin(p) * 0.45;
    if (br.current) br.current.rotation.x = Math.sin(p) * 0.45;
  });
  return (
    <group>
      {/* body */}
      <mesh castShadow position={[0, 0.4, 0]}>
        <boxGeometry args={[0.32, 0.26, 0.7]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {/* head */}
      <mesh castShadow position={[0, 0.55, 0.42]}>
        <boxGeometry args={[0.28, 0.26, 0.26]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {/* snout */}
      <mesh castShadow position={[0, 0.46, 0.6]}>
        <boxGeometry args={[0.16, 0.14, 0.16]} />
        <meshStandardMaterial color="#1a120c" roughness={0.95} />
      </mesh>
      {/* ears */}
      {[-1, 1].map((s) => (
        <mesh key={s} castShadow position={[s * 0.13, 0.7, 0.42]}>
          <boxGeometry args={[0.06, 0.14, 0.1]} />
          <meshStandardMaterial color="#7a5430" />
        </mesh>
      ))}
      {/* tail */}
      <mesh castShadow position={[0, 0.5, -0.42]} rotation={[0.5, 0, 0]}>
        <coneGeometry args={[0.08, 0.34, 6]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* legs */}
      <group ref={fl} position={[-0.12, 0.36, 0.22]}>
        <mesh castShadow position={[0, -0.18, 0]}>
          <boxGeometry args={[0.08, 0.36, 0.08]} />
          <meshStandardMaterial color={color === '#c8a063' ? '#a07a4a' : '#5a4a36'} roughness={0.95} />
        </mesh>
      </group>
      <group ref={fr} position={[0.12, 0.36, 0.22]}>
        <mesh castShadow position={[0, -0.18, 0]}>
          <boxGeometry args={[0.08, 0.36, 0.08]} />
          <meshStandardMaterial color={color === '#c8a063' ? '#a07a4a' : '#5a4a36'} roughness={0.95} />
        </mesh>
      </group>
      <group ref={bl} position={[-0.12, 0.36, -0.22]}>
        <mesh castShadow position={[0, -0.18, 0]}>
          <boxGeometry args={[0.08, 0.36, 0.08]} />
          <meshStandardMaterial color={color === '#c8a063' ? '#a07a4a' : '#5a4a36'} roughness={0.95} />
        </mesh>
      </group>
      <group ref={br} position={[0.12, 0.36, -0.22]}>
        <mesh castShadow position={[0, -0.18, 0]}>
          <boxGeometry args={[0.08, 0.36, 0.08]} />
          <meshStandardMaterial color={color === '#c8a063' ? '#a07a4a' : '#5a4a36'} roughness={0.95} />
        </mesh>
      </group>
    </group>
  );
}

function Dog({
  path,
  speed,
  initialT,
  color,
}: {
  path: ReadonlyArray<readonly [number, number, number]>;
  speed: number;
  initialT: number;
  color: string;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const sample = useRailFollower({ path, speed, initialT, speedJitter: 0.2, speedJitterFreq: 1.4 });
  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const s = sample.current;
    g.position.set(s.pos[0], s.pos[1], s.pos[2]);
    g.rotation.y = s.heading;
  });
  return (
    <group ref={groupRef}>
      <DogMesh color={color} />
    </group>
  );
}

/* ──────── Cat (sleeping, static) ──────── */
function Cat({ position, color = '#3a3a3a' }: { position: [number, number, number]; color?: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = position[1] + Math.sin(clock.elapsedTime * 1.4) * 0.018;
  });
  return (
    <group ref={ref} position={position}>
      <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.16, 0.4, 4, 8]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {/* head curl */}
      <mesh castShadow position={[0.22, 0.03, 0.0]}>
        <boxGeometry args={[0.18, 0.18, 0.18]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      {/* ears */}
      <mesh castShadow position={[0.22, 0.16, 0.06]}>
        <coneGeometry args={[0.05, 0.1, 4]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh castShadow position={[0.22, 0.16, -0.06]}>
        <coneGeometry args={[0.05, 0.1, 4]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* tail loop */}
      <mesh position={[-0.34, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.12, 0.04, 8, 16, Math.PI]} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
    </group>
  );
}

/* ──────── Squirrel ──────── */
function SquirrelMesh() {
  return (
    <group>
      <mesh castShadow position={[0, 0.18, 0]}>
        <boxGeometry args={[0.14, 0.14, 0.22]} />
        <meshStandardMaterial color="#9a6a40" roughness={0.95} />
      </mesh>
      <mesh castShadow position={[0, 0.22, 0.13]}>
        <boxGeometry args={[0.1, 0.1, 0.1]} />
        <meshStandardMaterial color="#9a6a40" />
      </mesh>
      <mesh castShadow position={[0, 0.32, -0.1]} rotation={[0.6, 0, 0]}>
        <boxGeometry args={[0.16, 0.22, 0.1]} />
        <meshStandardMaterial color="#7c5430" />
      </mesh>
    </group>
  );
}

function Squirrel({
  path,
  speed,
  initialT,
}: { path: ReadonlyArray<readonly [number, number, number]>; speed: number; initialT: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const sample = useRailFollower({ path, speed, initialT, speedJitter: 0.95, speedJitterFreq: 4 });
  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const s = sample.current;
    g.position.set(s.pos[0], s.pos[1], s.pos[2]);
    g.rotation.y = s.heading;
  });
  return (
    <group ref={groupRef}>
      <SquirrelMesh />
    </group>
  );
}

/* ──────── Bird ──────── */
function BirdMesh({ wide }: { wide?: boolean }) {
  const lw = useRef<THREE.Mesh>(null);
  const rw = useRef<THREE.Mesh>(null);
  const flap = wide ? 1.2 : 7;
  useFrame(({ clock }) => {
    const a = Math.sin(clock.elapsedTime * flap) * (wide ? 0.4 : 0.7);
    if (lw.current) lw.current.rotation.z = a;
    if (rw.current) rw.current.rotation.z = -a;
  });
  return (
    <group>
      <mesh castShadow position={[0, 0, 0]}>
        <boxGeometry args={wide ? [0.5, 0.16, 0.2] : [0.35, 0.12, 0.16]} />
        <meshStandardMaterial color={wide ? '#f3f2ec' : '#1c1f25'} roughness={0.85} />
      </mesh>
      <mesh ref={lw} position={[wide ? -0.36 : -0.26, 0, 0]}>
        <boxGeometry args={wide ? [0.6, 0.04, 0.4] : [0.45, 0.03, 0.3]} />
        <meshStandardMaterial color={wide ? '#e6e7ec' : '#0e1117'} />
      </mesh>
      <mesh ref={rw} position={[wide ? 0.36 : 0.26, 0, 0]}>
        <boxGeometry args={wide ? [0.6, 0.04, 0.4] : [0.45, 0.03, 0.3]} />
        <meshStandardMaterial color={wide ? '#e6e7ec' : '#0e1117'} />
      </mesh>
      {wide && (
        <mesh position={[0, 0, 0.15]}>
          <coneGeometry args={[0.05, 0.18, 6]} />
          <meshStandardMaterial color="#ff9d3a" emissive="#ff9d3a" emissiveIntensity={0.6} />
        </mesh>
      )}
    </group>
  );
}

function Bird({
  path,
  speed,
  initialT,
  wide,
}: {
  path: ReadonlyArray<readonly [number, number, number]>;
  speed: number;
  initialT: number;
  wide?: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const sample = useRailFollower({ path, speed, initialT, speedJitter: 0.15, speedJitterFreq: 0.6 });
  useFrame(() => {
    const g = groupRef.current;
    if (!g) return;
    const s = sample.current;
    g.position.set(s.pos[0], s.pos[1], s.pos[2]);
    g.rotation.y = s.heading;
  });
  return (
    <group ref={groupRef}>
      <BirdMesh wide={wide} />
    </group>
  );
}

/* ──────── Master Animals component ──────── */
export default function Animals() {
  const lowQ = useSettingsStore((s) => s.quality === 'low');

  const dogPathA = useMemo(() => plazaOval(2.5, 2.5, 4.5, 4.0), []);
  const dogPathB = useMemo(() => plazaOval(-2.5, -2.5, 5.0, 4.5), []);
  const birdEast = useMemo(() => figure8(20, -10, 10, 12), []);
  const birdWest = useMemo(() => figure8(-22, 14, 11, 11), []);
  const seagullPath = useMemo(() => outerCircle(70, 18), []);
  const sq1 = useMemo(() => squirrelLoop([-70, -36], [-60, -42]), []);
  const sq2 = useMemo(() => squirrelLoop([62, 35], [70, 42]), []);

  return (
    <group>
      {/* Dogs */}
      <Dog path={dogPathA} speed={1.4} initialT={0.0} color="#c8a063" />
      <Dog path={dogPathB} speed={1.2} initialT={0.4} color="#7a5430" />

      {/* Cats — static on planters / benches */}
      <Cat position={[ROAD_W / 2 + SIDEWALK + 1.5, 0.78, ROAD_W / 2 + SIDEWALK + 1.5]} color="#1c1f25" />
      <Cat position={[-ROAD_W / 2 - SIDEWALK - 1.5, 0.78, -ROAD_W / 2 - SIDEWALK - 1.5]} color="#a06a3a" />

      {/* Birds */}
      <Bird path={birdEast} speed={5} initialT={0.0} />
      <Bird path={birdEast} speed={5.2} initialT={0.5} />
      <Bird path={birdWest} speed={4.8} initialT={0.2} />
      <Bird path={birdWest} speed={5.4} initialT={0.7} />

      {/* Seagulls (skip on low quality) */}
      {!lowQ && (
        <>
          <Bird path={seagullPath} speed={6.5} initialT={0.0} wide />
          <Bird path={seagullPath} speed={6.2} initialT={0.25} wide />
          <Bird path={seagullPath} speed={6.7} initialT={0.5} wide />
          <Bird path={seagullPath} speed={6.3} initialT={0.75} wide />
        </>
      )}

      {/* Squirrels (skip on low quality) */}
      {!lowQ && (
        <>
          <Squirrel path={sq1} speed={2.4} initialT={0.0} />
          <Squirrel path={sq2} speed={2.6} initialT={0.5} />
        </>
      )}
    </group>
  );
}

// re-export consts used above for cat positions
const ROAD_W = 8;
const SIDEWALK = 1.6;
