import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '../state/gameStore';

const MODEL_URL = '/models/car.glb';

/* ─────────────── PROCEDURAL FALLBACK ─────────────── */
function ProceduralCar() {
  const wheels = useRef<Array<THREE.Group | null>>([null, null, null, null]);
  useFrame((_, dt) => {
    const game = useGameStore.getState();
    const driving = game.movement.y;
    const steer = game.movement.x * 0.4;
    wheels.current.forEach((g, i) => {
      if (!g) return;
      g.rotation.x += dt * driving * 8;
      if (i < 2) g.rotation.y = steer;
    });
  });

  const body = '#ff3d8a';
  const bodyDark = '#c4255f';
  const roof = '#f3f2ec';
  const trim = '#f5c842';
  const tire = '#0a0c12';
  const rim = '#d6d8de';
  const glassEm = '#5fe9ff';

  return (
    <group>
      <mesh castShadow receiveShadow position={[0, 0.35, 0]}>
        <boxGeometry args={[2.05, 0.45, 4.0]} />
        <meshStandardMaterial color={bodyDark} roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.7, 0]}>
        <boxGeometry args={[2.2, 0.55, 4.2]} />
        <meshStandardMaterial color={body} roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh castShadow position={[0, 0.95, 1.5]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[2.0, 0.18, 1.2]} />
        <meshStandardMaterial color={body} roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh castShadow position={[0, 0.95, -1.5]} rotation={[0.06, 0, 0]}>
        <boxGeometry args={[2.0, 0.18, 1.2]} />
        <meshStandardMaterial color={body} roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[1.06, 0.55, 0]}>
        <boxGeometry args={[0.04, 0.06, 3.4]} />
        <meshStandardMaterial color={trim} emissive={trim} emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[-1.06, 0.55, 0]}>
        <boxGeometry args={[0.04, 0.06, 3.4]} />
        <meshStandardMaterial color={trim} emissive={trim} emissiveIntensity={0.25} />
      </mesh>
      <mesh castShadow position={[0, 1.25, -0.1]}>
        <boxGeometry args={[1.95, 0.6, 2.1]} />
        <meshStandardMaterial color={roof} roughness={0.5} metalness={0.05} />
      </mesh>
      <mesh position={[0, 1.28, 1.0]} rotation={[-0.3, 0, 0]}>
        <boxGeometry args={[1.85, 0.65, 0.06]} />
        <meshStandardMaterial color="#0e1a2c" emissive={glassEm} emissiveIntensity={0.45} roughness={0.2} metalness={0.4} />
      </mesh>
      <mesh position={[0, 1.28, -1.2]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[1.85, 0.55, 0.06]} />
        <meshStandardMaterial color="#0e1a2c" emissive={glassEm} emissiveIntensity={0.3} roughness={0.2} metalness={0.4} />
      </mesh>
      <mesh position={[1.0, 1.3, -0.1]}>
        <boxGeometry args={[0.04, 0.45, 1.7]} />
        <meshStandardMaterial color="#0e1a2c" emissive={glassEm} emissiveIntensity={0.3} roughness={0.2} metalness={0.4} />
      </mesh>
      <mesh position={[-1.0, 1.3, -0.1]}>
        <boxGeometry args={[0.04, 0.45, 1.7]} />
        <meshStandardMaterial color="#0e1a2c" emissive={glassEm} emissiveIntensity={0.3} roughness={0.2} metalness={0.4} />
      </mesh>
      <mesh position={[-0.7, 0.7, 2.12]}>
        <boxGeometry args={[0.4, 0.22, 0.05]} />
        <meshStandardMaterial color="#fff7cf" emissive="#fff7cf" emissiveIntensity={2.5} />
      </mesh>
      <mesh position={[0.7, 0.7, 2.12]}>
        <boxGeometry args={[0.4, 0.22, 0.05]} />
        <meshStandardMaterial color="#fff7cf" emissive="#fff7cf" emissiveIntensity={2.5} />
      </mesh>
      <mesh position={[0, 0.78, -2.12]}>
        <boxGeometry args={[1.9, 0.18, 0.05]} />
        <meshStandardMaterial color="#ff2a4a" emissive="#ff2a4a" emissiveIntensity={1.6} />
      </mesh>
      <mesh position={[0, 0.55, -2.12]}>
        <boxGeometry args={[0.6, 0.18, 0.04]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
      {[
        [-1.02, 0.4, 1.45],
        [1.02, 0.4, 1.45],
        [-1.02, 0.4, -1.45],
        [1.02, 0.4, -1.45],
      ].map((p, i) => (
        <group
          key={i}
          position={p as [number, number, number]}
          ref={(el) => (wheels.current[i] = el)}
        >
          <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.4, 0.4, 0.34, 18]} />
            <meshStandardMaterial color={tire} roughness={0.95} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 0.36, 10]} />
            <meshStandardMaterial color={rim} roughness={0.3} metalness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ─────────────── GLTF MODEL ─────────────── */
const SCALE = 1.0;
const ROTATION_Y = 0;
const OFFSET_Y = 0;

function GLTFCar() {
  const { scene } = useGLTF(MODEL_URL);
  const cloned = scene.clone(true);
  cloned.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  return (
    <group rotation={[0, ROTATION_Y, 0]} position={[0, OFFSET_Y, 0]} scale={SCALE}>
      <primitive object={cloned} />
    </group>
  );
}

/* ─────────────── ERROR BOUNDARY ─────────────── */
class CarBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { errored: boolean }
> {
  state = { errored: false };
  static getDerivedStateFromError() {
    return { errored: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[CarVisual] GLTF load failed, falling back to procedural car:', error);
  }
  render() {
    return this.state.errored ? this.props.fallback : this.props.children;
  }
}

/* ─────────────── ROOT ─────────────── */
export default function CarVisual() {
  const [hasModel, setHasModel] = useState<boolean | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(MODEL_URL, { method: 'HEAD' })
      .then((r) => {
        if (!alive) return;
        const ct = r.headers.get('content-type') || '';
        const looksBinary =
          ct.includes('model/gltf') ||
          ct.includes('application/octet-stream') ||
          ct.includes('binary');
        // dev servers may return text/plain for unknown bin types; only reject HTML fallback
        const isHtml = ct.includes('text/html');
        setHasModel(r.ok && !isHtml && (looksBinary || ct === ''));
      })
      .catch(() => alive && setHasModel(false));
    return () => {
      alive = false;
    };
  }, []);

  if (hasModel) {
    return (
      <CarBoundary fallback={<ProceduralCar />}>
        <Suspense fallback={<ProceduralCar />}>
          <GLTFCar />
        </Suspense>
      </CarBoundary>
    );
  }
  return <ProceduralCar />;
}
