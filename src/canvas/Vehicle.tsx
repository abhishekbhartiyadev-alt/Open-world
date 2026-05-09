import { CuboidCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { useFrame } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../state/gameStore';
import { usePlayerStore } from '../state/playerStore';
import CarVisual from './CarVisual';
import CarBeacon from './CarBeacon';

const ENTER_DISTANCE = 6;
const FORCE = 32;
const TURN = 1.7;
const MAX_SPEED = 24;

export default function Vehicle() {
  const ref = useRef<RapierRigidBody>(null);
  const lastToggle = useRef(0);

  useEffect(() => {
    const unsub = useGameStore.subscribe((state, prev) => {
      if (state.actions.vehicle && !prev.actions.vehicle) toggleVehicle();
    });
    return unsub;
  }, []);

  function toggleVehicle() {
    const rb = ref.current;
    if (!rb) return;
    const now = performance.now();
    if (now - lastToggle.current < 250) return;
    lastToggle.current = now;
    const player = usePlayerStore.getState();
    const carT = rb.translation();
    if (player.mode === 'foot') {
      const dx = player.pos[0] - carT.x;
      const dz = player.pos[2] - carT.z;
      if (Math.hypot(dx, dz) < ENTER_DISTANCE) {
        usePlayerStore.getState().setMode('car');
      }
    } else {
      usePlayerStore.getState().setPos([carT.x + 2.4, 1.2, carT.z]);
      usePlayerStore.getState().setMode('foot');
    }
  }

  useFrame(() => {
    const rb = ref.current;
    if (!rb) return;

    const player = usePlayerStore.getState();
    const game = useGameStore.getState();
    const driving = player.mode === 'car';

    const t = rb.translation();
    const r = rb.rotation();
    const quat = new THREE.Quaternion(r.x, r.y, r.z, r.w);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(quat);

    useGameStore.getState().setCarPos([t.x, t.y, t.z]);

    if (driving) {
      const mv = game.movement;
      const linvel = rb.linvel();
      const speed = Math.hypot(linvel.x, linvel.z);

      const throttle = mv.y;
      if (Math.abs(throttle) > 0.05 && speed < MAX_SPEED) {
        rb.applyImpulse(
          { x: fwd.x * FORCE * throttle, y: 0, z: fwd.z * FORCE * throttle },
          true,
        );
      }
      if (speed > 0.6) {
        const dir = Math.sign(linvel.x * fwd.x + linvel.z * fwd.z) || 1;
        rb.setAngvel({ x: 0, y: -mv.x * TURN * dir, z: 0 }, true);
      } else {
        rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
      }
      if (game.actions.jump) {
        rb.setLinvel({ x: linvel.x * 0.85, y: linvel.y, z: linvel.z * 0.85 }, true);
      } else {
        rb.setLinvel({ x: linvel.x * 0.995, y: linvel.y, z: linvel.z * 0.995 }, true);
      }

      usePlayerStore.getState().setPos([t.x, t.y + 0.8, t.z]);
      usePlayerStore.getState().setRotY(Math.atan2(fwd.x, fwd.z));
      usePlayerStore.getState().setSpeed(speed);
    }
  });

  return (
    <RigidBody
      ref={ref}
      colliders={false}
      type="dynamic"
      mass={3}
      linearDamping={0.4}
      angularDamping={3}
      enabledRotations={[false, true, false]}
      position={[3, 0.8, 4]}
      ccd
    >
      <CuboidCollider args={[1.1, 0.55, 2.1]} />
      <CarVisual />
      <CarBeacon />
    </RigidBody>
  );
}
