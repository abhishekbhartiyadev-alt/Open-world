import { RigidBody } from '@react-three/rapier';
import { Text } from '@react-three/drei';
import { HOSPITAL_POS } from '../../data/boundary';

const WHITE = '#f4f4f4';
const RED = '#d62a2a';
const TRIM = '#cfd2d8';

export default function Hospital() {
  const [x, , z] = HOSPITAL_POS;
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI, 0]}>
      {/* main building */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh castShadow receiveShadow position={[0, 4, 0]}>
          <boxGeometry args={[12, 8, 10]} />
          <meshStandardMaterial color={WHITE} roughness={0.9} />
        </mesh>
        {/* annex */}
        <mesh castShadow receiveShadow position={[7.5, 2.5, 0]}>
          <boxGeometry args={[3, 5, 8]} />
          <meshStandardMaterial color={TRIM} roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* roof trim */}
      <mesh position={[0, 8.15, 0]}>
        <boxGeometry args={[12.4, 0.3, 10.4]} />
        <meshStandardMaterial color={TRIM} roughness={0.85} />
      </mesh>

      {/* big red cross on front */}
      <mesh position={[0, 4.5, 5.06]}>
        <boxGeometry args={[1.2, 4, 0.1]} />
        <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 4.5, 5.06]}>
        <boxGeometry args={[4, 1.2, 0.1]} />
        <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={0.4} />
      </mesh>

      {/* sign */}
      <Text
        position={[0, 8.7, 5.05]}
        fontSize={0.9}
        color="#0c0f1a"
        anchorX="center"
        anchorY="middle"
        outlineWidth={0.02}
        outlineColor="#fff"
        characters="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789— "
      >
        HOSPITAL
      </Text>

      {/* door */}
      <mesh position={[0, 1.5, 5.06]}>
        <boxGeometry args={[2.4, 3, 0.1]} />
        <meshStandardMaterial color="#1f2530" />
      </mesh>

      {/* spawn pad in front */}
      <mesh position={[0, 0.02, 6.4]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.8, 1.4, 24]} />
        <meshBasicMaterial color={RED} transparent opacity={0.6} toneMapped={false} />
      </mesh>
    </group>
  );
}
