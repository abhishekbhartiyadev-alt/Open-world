import { RigidBody } from '@react-three/rapier';

const ROAD_W = 8;
const SIDEWALK = 1.6;
const CURB = ROAD_W / 2 + SIDEWALK;

/* ─── parked car ─── */
function ParkedCar({
  position,
  rotY,
  body,
  bodyDark,
  roof,
}: {
  position: [number, number, number];
  rotY: number;
  body: string;
  bodyDark: string;
  roof: string;
}) {
  return (
    <RigidBody type="fixed" colliders="cuboid" position={position} rotation={[0, rotY, 0]}>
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
          <meshStandardMaterial color={roof} roughness={0.5} />
        </mesh>
        <mesh position={[0, 1.12, 0.9]} rotation={[-0.3, 0, 0]}>
          <boxGeometry args={[1.65, 0.55, 0.05]} />
          <meshStandardMaterial color="#0e1a2c" emissive="#5fe9ff" emissiveIntensity={0.25} />
        </mesh>
        {[
          [-0.95, 0.36, 1.25],
          [0.95, 0.36, 1.25],
          [-0.95, 0.36, -1.25],
          [0.95, 0.36, -1.25],
        ].map((p, i) => (
          <mesh key={i} castShadow position={p as [number, number, number]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.36, 0.36, 0.3, 12]} />
            <meshStandardMaterial color="#0a0c12" />
          </mesh>
        ))}
      </group>
    </RigidBody>
  );
}

/* ─── trash bin ─── */
function TrashBin({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.5, 0]}>
        <boxGeometry args={[0.7, 1.0, 0.5]} />
        <meshStandardMaterial color="#2a3138" roughness={0.85} />
      </mesh>
      <mesh castShadow position={[0, 1.05, 0]}>
        <boxGeometry args={[0.78, 0.1, 0.58]} />
        <meshStandardMaterial color="#101218" />
      </mesh>
      <mesh position={[0, 1.12, 0]}>
        <boxGeometry args={[0.3, 0.04, 0.3]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
    </group>
  );
}

/* ─── food cart ─── */
function FoodCart({
  position,
  rotY = 0,
  color = '#ff3d8a',
}: {
  position: [number, number, number];
  rotY?: number;
  color?: string;
}) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* base */}
      <mesh castShadow position={[0, 0.7, 0]}>
        <boxGeometry args={[1.6, 1.2, 1.0]} />
        <meshStandardMaterial color="#f3f2ec" roughness={0.85} />
      </mesh>
      {/* counter top */}
      <mesh position={[0, 1.32, 0]}>
        <boxGeometry args={[1.7, 0.06, 1.1]} />
        <meshStandardMaterial color="#1c1f25" />
      </mesh>
      {/* striped umbrella */}
      <mesh castShadow position={[0, 2.4, 0]}>
        <coneGeometry args={[1.4, 0.7, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.3} />
      </mesh>
      {/* umbrella stripes (visual only) */}
      {[0, 1, 2, 3, 4, 5, 6, 7].filter((i) => i % 2 === 0).map((i) => (
        <mesh key={i} position={[0, 2.4, 0]} rotation={[0, (i / 8) * Math.PI * 2, 0]}>
          <coneGeometry args={[1.41, 0.71, 2, 1, false, 0, Math.PI / 4]} />
          <meshStandardMaterial color="#fefefe" />
        </mesh>
      ))}
      {/* pole */}
      <mesh position={[0, 1.9, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 1.0, 6]} />
        <meshStandardMaterial color="#1c1f25" />
      </mesh>
      {/* wheels */}
      {[-1, 1].map((s) => (
        <mesh key={s} castShadow position={[0, 0.18, s * 0.55]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.18, 0.18, 0.1, 8]} />
          <meshStandardMaterial color="#0a0c12" />
        </mesh>
      ))}
    </group>
  );
}

/* ─── bus stop ─── */
function BusStop({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {/* roof */}
      <mesh castShadow position={[0, 2.2, 0]}>
        <boxGeometry args={[3.0, 0.12, 1.2]} />
        <meshStandardMaterial color="#1c1f25" roughness={0.6} metalness={0.4} />
      </mesh>
      {/* glass back */}
      <mesh position={[0, 1.3, -0.55]}>
        <boxGeometry args={[3.0, 1.8, 0.05]} />
        <meshStandardMaterial color="#0e1a2c" emissive="#5fe9ff" emissiveIntensity={0.2} roughness={0.2} metalness={0.6} />
      </mesh>
      {/* posts */}
      {[-1.4, 1.4].map((x) => (
        <mesh key={x} castShadow position={[x, 1.1, -0.55]}>
          <boxGeometry args={[0.1, 2.2, 0.1]} />
          <meshStandardMaterial color="#0a0c12" />
        </mesh>
      ))}
      {/* bench */}
      <mesh castShadow position={[0, 0.55, -0.2]}>
        <boxGeometry args={[2.4, 0.1, 0.4]} />
        <meshStandardMaterial color="#6e4a2c" />
      </mesh>
      {/* sign */}
      <mesh castShadow position={[1.6, 1.7, 0.4]}>
        <boxGeometry args={[0.5, 0.5, 0.06]} />
        <meshStandardMaterial color="#f5c842" emissive="#f5c842" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[1.6, 1.0, 0.4]}>
        <cylinderGeometry args={[0.04, 0.04, 1.4, 6]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
    </group>
  );
}

/* ─── phone booth ─── */
function PhoneBooth({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh castShadow position={[0, 1.2, 0]}>
        <boxGeometry args={[0.9, 2.4, 0.9]} />
        <meshStandardMaterial color="#c63030" roughness={0.85} />
      </mesh>
      {/* glass */}
      <mesh position={[0, 1.5, 0.46]}>
        <boxGeometry args={[0.7, 1.4, 0.04]} />
        <meshStandardMaterial color="#0e1a2c" emissive="#fff7cf" emissiveIntensity={0.7} roughness={0.2} />
      </mesh>
      {/* roof */}
      <mesh castShadow position={[0, 2.5, 0]}>
        <boxGeometry args={[1.0, 0.16, 1.0]} />
        <meshStandardMaterial color="#7a1818" />
      </mesh>
      {/* TELEPHONE label */}
      <mesh position={[0, 2.3, 0.46]}>
        <boxGeometry args={[0.78, 0.18, 0.02]} />
        <meshStandardMaterial color="#fefefe" emissive="#fefefe" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

/* ─── ATM (wall-mounted) ─── */
function ATM({ position, rotY = 0 }: { position: [number, number, number]; rotY?: number }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh castShadow position={[0, 1.4, 0]}>
        <boxGeometry args={[1.0, 1.6, 0.4]} />
        <meshStandardMaterial color="#3a3f4d" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[0, 1.6, 0.21]}>
        <boxGeometry args={[0.7, 0.5, 0.02]} />
        <meshStandardMaterial color="#0e1a2c" emissive="#5fe9ff" emissiveIntensity={1.4} roughness={0.2} />
      </mesh>
      {/* keypad */}
      <mesh position={[0, 1.0, 0.21]}>
        <boxGeometry args={[0.4, 0.3, 0.02]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
    </group>
  );
}

export default function Props() {
  return (
    <group>
      {/* Parked cars — along sidewalks, facing the curb */}
      <ParkedCar
        position={[CURB + 1.4, 0.08, 18]}
        rotY={Math.PI / 2}
        body="#3a72d4"
        bodyDark="#244ea0"
        roof="#0e1a2c"
      />
      <ParkedCar
        position={[-CURB - 1.4, 0.08, -22]}
        rotY={-Math.PI / 2}
        body="#e9b14b"
        bodyDark="#a47b25"
        roof="#1c1f25"
      />
      <ParkedCar
        position={[18, 0.08, CURB + 1.4]}
        rotY={Math.PI}
        body="#fefefe"
        bodyDark="#bfbfbf"
        roof="#1c1f25"
      />
      <ParkedCar
        position={[-22, 0.08, -CURB - 1.4]}
        rotY={0}
        body="#222730"
        bodyDark="#0e1117"
        roof="#0a0c12"
      />

      {/* Trash bins — by lamps */}
      <TrashBin position={[CURB + 0.4, 0, 8]} />
      <TrashBin position={[-CURB - 0.4, 0, 8]} />
      <TrashBin position={[8, 0, CURB + 0.4]} />
      <TrashBin position={[8, 0, -CURB - 0.4]} />
      <TrashBin position={[-8, 0, CURB + 0.4]} />
      <TrashBin position={[-8, 0, -CURB - 0.4]} />

      {/* Food carts at plaza corners */}
      <FoodCart position={[6.5, 0, 6.5]} rotY={-Math.PI / 4} color="#ff3d8a" />
      <FoodCart position={[-6.5, 0, -6.5]} rotY={(3 * Math.PI) / 4} color="#5fe9ff" />

      {/* Bus stop south sidewalk */}
      <BusStop position={[12, 0, -CURB - 0.7]} rotY={Math.PI} />

      {/* Phone booth east sidewalk */}
      <PhoneBooth position={[CURB + 0.6, 0, -16]} rotY={-Math.PI / 2} />

      {/* ATM mounted on the front face of AI Lab dome (approximate) */}
      <ATM position={[36, 0, 5]} rotY={-Math.PI / 2} />
    </group>
  );
}
