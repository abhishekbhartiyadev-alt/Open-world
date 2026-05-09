import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/* Basketball court tucked into the SW filler block.
   Court center at (-23, -16), 12x8 painted asphalt rectangle. */
const CENTER: [number, number, number] = [-23, 0, 8];

export default function BasketballCourt() {
  const ballRef = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (ballRef.current) {
      const t = clock.elapsedTime * 1.6;
      const h = Math.abs(Math.sin(t));
      ballRef.current.position.y = 0.3 + h * 1.6;
      ballRef.current.rotation.x += 0.06;
      ballRef.current.rotation.z += 0.04;
    }
  });

  return (
    <group position={CENTER}>
      {/* asphalt court */}
      <mesh receiveShadow position={[0, 0.022, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 7]} />
        <meshStandardMaterial color="#383b44" roughness={0.95} />
      </mesh>
      {/* outer line */}
      <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.4, 3.5, 64]} />
        <meshBasicMaterial color="#f5c842" toneMapped={false} />
      </mesh>
      {/* free-throw lane */}
      <mesh position={[-3.6, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 3.6]} />
        <meshBasicMaterial color="#ff3d8a" toneMapped={false} transparent opacity={0.85} />
      </mesh>
      {/* center line */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.12, 7]} />
        <meshBasicMaterial color="#fefefe" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.7, 0.78, 32]} />
        <meshBasicMaterial color="#fefefe" toneMapped={false} />
      </mesh>

      {/* Hoop pole */}
      <mesh castShadow position={[-5.9, 1.6, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 3.2, 6]} />
        <meshStandardMaterial color="#1c1f25" metalness={0.5} />
      </mesh>
      {/* Backboard */}
      <mesh castShadow position={[-5.7, 3.2, 0]}>
        <boxGeometry args={[0.06, 0.9, 1.4]} />
        <meshStandardMaterial color="#fefefe" emissive="#5fe9ff" emissiveIntensity={0.2} />
      </mesh>
      {/* Square mark */}
      <mesh position={[-5.66, 3.2, 0]}>
        <boxGeometry args={[0.005, 0.5, 0.7]} />
        <meshBasicMaterial color="#ff3d8a" />
      </mesh>
      {/* Hoop ring */}
      <mesh position={[-5.4, 2.95, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.32, 0.04, 8, 18]} />
        <meshStandardMaterial color="#ff3d8a" emissive="#ff3d8a" emissiveIntensity={0.8} />
      </mesh>
      {/* Net (cone hint) */}
      <mesh position={[-5.4, 2.7, 0]}>
        <coneGeometry args={[0.32, 0.45, 12, 1, true]} />
        <meshStandardMaterial color="#fefefe" transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>

      {/* Basketball */}
      <mesh ref={ballRef} castShadow position={[2.4, 0.3, 0.5]}>
        <sphereGeometry args={[0.28, 14, 12]} />
        <meshStandardMaterial color="#e16a25" roughness={0.85} />
      </mesh>
      {/* shadow disc */}
      <mesh position={[2.4, 0.024, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.28, 16]} />
        <meshBasicMaterial color="#000" transparent opacity={0.35} />
      </mesh>

      {/* Fence posts (visual) */}
      {[[-6.2, -3.7], [6.2, -3.7], [-6.2, 3.7], [6.2, 3.7]].map((p, i) => (
        <mesh key={i} castShadow position={[p[0], 1.2, p[1]]}>
          <boxGeometry args={[0.1, 2.4, 0.1]} />
          <meshStandardMaterial color="#0e1117" />
        </mesh>
      ))}
    </group>
  );
}
