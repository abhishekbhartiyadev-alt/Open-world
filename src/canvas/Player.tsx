import { CapsuleCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../state/gameStore';
import { usePlayerStore } from '../state/playerStore';

const SPEED = 6.2;
const SPRINT_MULT = 1.7;
const JUMP_V = 8.2;

export default function Player() {
  const ref = useRef<RapierRigidBody>(null);
  const visualRef = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Group>(null);
  const targetRotY = useRef(0);
  const grounded = useRef(false);
  const lastJump = useRef(0);
  const walkPhase = useRef(0);
  const prevMode = useRef<'foot' | 'car'>('foot');

  const mode = usePlayerStore((s) => s.mode);
  const teleportToken = usePlayerStore((s) => s.teleportToken);

  useEffect(() => {
    if (teleportToken === 0) return;
    const rb = ref.current;
    if (!rb) return;
    const target = usePlayerStore.getState().pos;
    rb.setTranslation({ x: target[0], y: target[1], z: target[2] }, true);
    rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
    rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
  }, [teleportToken]);

  /* Sync physics body to mode transitions WITHOUT unmounting it.
     - On enter car: disable + freeze in place.
     - On exit car: teleport next to the car, zero velocity, re-enable. */
  useEffect(() => {
    const rb = ref.current;
    if (!rb) return;

    if (mode === 'car') {
      rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
      rb.setEnabled(false);
    } else {
      // exiting car — read latest store-published exit pos
      if (prevMode.current === 'car') {
        const target = usePlayerStore.getState().pos;
        rb.setTranslation({ x: target[0], y: target[1], z: target[2] }, true);
        rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      }
      rb.setEnabled(true);
    }
    prevMode.current = mode;
  }, [mode]);

  useFrame((state, dt) => {
    const rb = ref.current;
    if (!rb || mode === 'car') return;

    const game = useGameStore.getState();
    const mv = game.movement;

    const camDir = new THREE.Vector3();
    state.camera.getWorldDirection(camDir);
    camDir.y = 0;
    camDir.normalize();
    const camRight = new THREE.Vector3()
      .crossVectors(camDir, new THREE.Vector3(0, 1, 0))
      .normalize();

    const moveX = camRight.x * mv.x + camDir.x * mv.y;
    const moveZ = camRight.z * mv.x + camDir.z * mv.y;
    const len = Math.hypot(moveX, moveZ);
    const inputMag = Math.min(len, 1);
    const speed = SPEED * (game.actions.sprint ? SPRINT_MULT : 1);
    const vx = len > 0.001 ? (moveX / len) * speed * inputMag : 0;
    const vz = len > 0.001 ? (moveZ / len) * speed * inputMag : 0;

    const linvel = rb.linvel();
    rb.setLinvel({ x: vx, y: linvel.y, z: vz }, true);

    const now = state.clock.elapsedTime;
    if (game.actions.jump && grounded.current && now - lastJump.current > 0.3) {
      rb.setLinvel({ x: linvel.x, y: JUMP_V, z: linvel.z }, true);
      lastJump.current = now;
      grounded.current = false;
    }
    if (Math.abs(linvel.y) < 0.05) grounded.current = true;

    if (len > 0.05) {
      targetRotY.current = Math.atan2(vx, vz);
    }
    if (visualRef.current) {
      const cur = visualRef.current.rotation.y;
      let diff = targetRotY.current - cur;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      visualRef.current.rotation.y = cur + diff * Math.min(1, dt * 12);
    }

    const walking = inputMag > 0.05 && grounded.current;
    const cadence = walking ? (game.actions.sprint ? 14 : 9) : 0;
    walkPhase.current += dt * cadence;
    const phase = walkPhase.current;
    const swing = walking ? 0.7 * inputMag : 0;
    const idle = walking ? 0 : Math.sin(now * 1.6) * 0.05;
    if (leftLeg.current) leftLeg.current.rotation.x = Math.sin(phase) * swing;
    if (rightLeg.current) rightLeg.current.rotation.x = -Math.sin(phase) * swing;
    if (leftArm.current) leftArm.current.rotation.x = -Math.sin(phase) * swing * 0.85;
    if (rightArm.current) rightArm.current.rotation.x = Math.sin(phase) * swing * 0.85;
    if (torso.current) {
      torso.current.position.y = 0.0 + Math.abs(Math.sin(phase)) * 0.04 * (walking ? 1 : 0) + idle;
      torso.current.rotation.z = Math.sin(phase) * 0.06 * swing;
    }

    const t = rb.translation();
    usePlayerStore.getState().setPos([t.x, t.y, t.z]);
    usePlayerStore.getState().setRotY(targetRotY.current);
    usePlayerStore.getState().setSpeed(inputMag * speed);
  });

  const skin = '#f1c19a';
  const jacket = '#22b3c9';
  const jacketDark = '#0e7a8a';
  const pants = '#1d2747';
  const shoes = '#0b0f1a';

  // Hide visual when in car, but KEEP RigidBody + collider mounted to avoid Rapier teardown crash.
  return (
    <RigidBody
      ref={ref}
      colliders={false}
      mass={1}
      lockRotations
      position={[0, 1.2, 8]}
      type="dynamic"
      ccd
      friction={0}
      linearDamping={0.5}
    >
      <CapsuleCollider args={[0.45, 0.4]} friction={0} />
      <group ref={visualRef} position={[0, -0.85, 0]} visible={mode !== 'car'}>
        <group ref={torso}>
          <mesh castShadow position={[0, 0.7, 0]}>
            <boxGeometry args={[0.46, 0.22, 0.32]} />
            <meshStandardMaterial color={pants} roughness={0.85} />
          </mesh>
          <mesh castShadow position={[0, 1.05, 0]}>
            <boxGeometry args={[0.6, 0.55, 0.36]} />
            <meshStandardMaterial color={jacket} roughness={0.75} />
          </mesh>
          <mesh position={[0, 1.05, 0.185]}>
            <boxGeometry args={[0.18, 0.5, 0.02]} />
            <meshStandardMaterial color={jacketDark} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.83, 0]}>
            <boxGeometry args={[0.48, 0.06, 0.34]} />
            <meshStandardMaterial color="#2a1d10" roughness={0.6} />
          </mesh>

          <group ref={leftArm} position={[-0.36, 1.25, 0]}>
            <mesh castShadow position={[0, -0.32, 0]}>
              <capsuleGeometry args={[0.1, 0.45, 4, 8]} />
              <meshStandardMaterial color={jacket} roughness={0.75} />
            </mesh>
            <mesh castShadow position={[0, -0.62, 0]}>
              <sphereGeometry args={[0.09, 10, 8]} />
              <meshStandardMaterial color={skin} roughness={0.85} />
            </mesh>
          </group>
          <group ref={rightArm} position={[0.36, 1.25, 0]}>
            <mesh castShadow position={[0, -0.32, 0]}>
              <capsuleGeometry args={[0.1, 0.45, 4, 8]} />
              <meshStandardMaterial color={jacket} roughness={0.75} />
            </mesh>
            <mesh castShadow position={[0, -0.62, 0]}>
              <sphereGeometry args={[0.09, 10, 8]} />
              <meshStandardMaterial color={skin} roughness={0.85} />
            </mesh>
          </group>

          <mesh castShadow position={[0, 1.55, 0]}>
            <boxGeometry args={[0.32, 0.34, 0.3]} />
            <meshStandardMaterial color={skin} roughness={0.85} />
          </mesh>
          <mesh castShadow position={[0, 1.74, -0.02]}>
            <boxGeometry args={[0.34, 0.1, 0.32]} />
            <meshStandardMaterial color="#1b1a18" roughness={0.85} />
          </mesh>
          <mesh position={[0, 1.55, 0.16]}>
            <boxGeometry args={[0.26, 0.06, 0.02]} />
            <meshStandardMaterial color="#0a0a10" roughness={0.2} metalness={0.6} emissive="#0a0a10" />
          </mesh>
          <mesh position={[0, 1.5, 0.16]}>
            <boxGeometry args={[0.05, 0.05, 0.04]} />
            <meshStandardMaterial color="#d8a079" roughness={0.85} />
          </mesh>
        </group>

        <group ref={leftLeg} position={[-0.13, 0.58, 0]}>
          <mesh castShadow position={[0, -0.3, 0]}>
            <capsuleGeometry args={[0.11, 0.45, 4, 8]} />
            <meshStandardMaterial color={pants} roughness={0.85} />
          </mesh>
          <mesh castShadow position={[0, -0.6, 0.03]}>
            <boxGeometry args={[0.18, 0.1, 0.28]} />
            <meshStandardMaterial color={shoes} roughness={0.6} />
          </mesh>
        </group>
        <group ref={rightLeg} position={[0.13, 0.58, 0]}>
          <mesh castShadow position={[0, -0.3, 0]}>
            <capsuleGeometry args={[0.11, 0.45, 4, 8]} />
            <meshStandardMaterial color={pants} roughness={0.85} />
          </mesh>
          <mesh castShadow position={[0, -0.6, 0.03]}>
            <boxGeometry args={[0.18, 0.1, 0.28]} />
            <meshStandardMaterial color={shoes} roughness={0.6} />
          </mesh>
        </group>
      </group>
    </RigidBody>
  );
}
