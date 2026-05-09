import { RigidBody } from '@react-three/rapier';

const GROUND_HALF = 50;
const WALL_HEIGHT = 22;
const WALL_THICKNESS = 2;

const WALL_BODY = '#3a4150';
const WALL_DARK = '#1a1f25';
const NEON_TOP = '#5fe9ff';
const NEON_ALT = '#ff3d8a';

interface SquareWall {
  pos: [number, number, number];
  rotY: number;
  length: number;
}

const WALLS: SquareWall[] = [
  { pos: [GROUND_HALF, 0, 0], rotY: Math.PI / 2, length: GROUND_HALF * 2 },
  { pos: [-GROUND_HALF, 0, 0], rotY: -Math.PI / 2, length: GROUND_HALF * 2 },
  { pos: [0, 0, GROUND_HALF], rotY: 0, length: GROUND_HALF * 2 },
  { pos: [0, 0, -GROUND_HALF], rotY: Math.PI, length: GROUND_HALF * 2 },
];

function WallSegment({ length, rotY }: { length: number; rotY: number }) {
  const PILLAR_SPACING = 12;
  const pillarCount = Math.floor(length / PILLAR_SPACING) + 1;
  const pillars: number[] = [];
  for (let i = 0; i < pillarCount; i++) {
    pillars.push(-length / 2 + i * (length / (pillarCount - 1)));
  }

  return (
    <group rotation={[0, rotY, 0]}>
      {/* main wall body collider + mesh — placed so inside of wall faces -z (away from outside) */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, WALL_HEIGHT / 2, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[length, WALL_HEIGHT, WALL_THICKNESS]} />
          <meshStandardMaterial color={WALL_BODY} roughness={0.85} metalness={0.2} />
        </mesh>
      </RigidBody>

      {/* dark base strip */}
      <mesh position={[0, 1.0, WALL_THICKNESS / 2 + 0.02]}>
        <planeGeometry args={[length, 2.0]} />
        <meshStandardMaterial color={WALL_DARK} roughness={0.9} />
      </mesh>

      {/* neon top trim — bright cyan stripe along top */}
      <mesh position={[0, WALL_HEIGHT - 0.5, WALL_THICKNESS / 2 + 0.04]}>
        <planeGeometry args={[length, 0.7]} />
        <meshBasicMaterial color={NEON_TOP} toneMapped={false} />
      </mesh>

      {/* secondary mid stripe */}
      <mesh position={[0, WALL_HEIGHT * 0.55, WALL_THICKNESS / 2 + 0.04]}>
        <planeGeometry args={[length, 0.18]} />
        <meshBasicMaterial color={NEON_ALT} toneMapped={false} />
      </mesh>

      {/* pillars at intervals — taller, glowing tops */}
      {pillars.map((px, i) => (
        <group key={`p-${i}`} position={[px, 0, 0]}>
          <mesh castShadow position={[0, WALL_HEIGHT / 2 + 0.5, 0]}>
            <boxGeometry args={[1.4, WALL_HEIGHT + 1.0, WALL_THICKNESS + 0.6]} />
            <meshStandardMaterial color={WALL_DARK} roughness={0.7} metalness={0.4} />
          </mesh>
          <mesh position={[0, WALL_HEIGHT + 1.0, 0]}>
            <boxGeometry args={[1.6, 0.4, WALL_THICKNESS + 0.8]} />
            <meshBasicMaterial color={NEON_TOP} toneMapped={false} />
          </mesh>
          {/* lamp on top of pillar */}
          <mesh position={[0, WALL_HEIGHT + 1.6, 0]}>
            <boxGeometry args={[0.6, 0.3, 0.6]} />
            <meshBasicMaterial color={i % 2 === 0 ? NEON_TOP : NEON_ALT} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function BoundaryWall() {
  return (
    <group>
      {WALLS.map((w, i) => (
        <group key={i} position={w.pos}>
          <WallSegment length={w.length} rotY={w.rotY} />
        </group>
      ))}
    </group>
  );
}
