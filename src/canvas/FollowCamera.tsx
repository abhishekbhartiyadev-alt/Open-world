import { useFrame, useThree } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { usePlayerStore } from '../state/playerStore';
import { useGameStore } from '../state/gameStore';

const CLAMP_PITCH = 0.7;
const USER_GRACE_MS = 700;       // delay before auto-follow kicks back in after mouse drag
const FOLLOW_SPEED_FOOT = 2.2;   // higher = camera snaps faster behind player on foot
const FOLLOW_SPEED_CAR = 4.5;    // car follow is snappier

export default function FollowCamera() {
  const { camera } = useThree();
  const desired = useRef(new THREE.Vector3());
  const target = useRef(new THREE.Vector3());

  useFrame((_, dt) => {
    const player = usePlayerStore.getState();
    const game = useGameStore.getState();

    /* ── auto-follow: realign yaw behind movement direction ── */
    const moving = player.speed > 1.4;
    const sinceUser = performance.now() - game.lastUserLook;
    if (moving && sinceUser > USER_GRACE_MS) {
      // Camera offset = (sin yaw, _, cos yaw) * d. We want the camera BEHIND the player.
      // Player moves toward (sin rotY, _, cos rotY) with our atan2(vx,vz) convention.
      // → desired yaw such that camera offset is OPPOSITE of player forward = rotY + π.
      const desiredYaw = player.rotY + Math.PI;
      const cur = game.look.x;
      let diff = desiredYaw - cur;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const speedFactor = player.mode === 'car' ? FOLLOW_SPEED_CAR : FOLLOW_SPEED_FOOT;
      const newYaw = cur + diff * Math.min(1, dt * speedFactor);
      useGameStore.setState({ look: { x: newYaw, y: game.look.y } });
    }

    const yaw = useGameStore.getState().look.x;
    const pitch = Math.max(-CLAMP_PITCH, Math.min(CLAMP_PITCH, game.look.y));

    const isCar = player.mode === 'car';
    const distance = isCar ? 9 : 6;
    const baseHeight = isCar ? 4.0 : 2.8;

    const offsetX = Math.sin(yaw) * distance;
    const offsetZ = Math.cos(yaw) * distance;
    const offsetY = baseHeight + pitch * 3;

    desired.current.set(
      player.pos[0] + offsetX,
      player.pos[1] + offsetY,
      player.pos[2] + offsetZ,
    );
    target.current.set(player.pos[0], player.pos[1] + 1.4, player.pos[2]);

    const lerp = Math.min(1, dt * 8);
    camera.position.lerp(desired.current, lerp);
    camera.lookAt(target.current);
  });

  return null;
}
