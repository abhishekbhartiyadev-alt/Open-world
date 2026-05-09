import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { tickBot } from './botBehavior';
import { useCombatStore } from '../../state/combatStore';

interface CivilianProps {
  id: string;
  shirt: string;
  pants: string;
  skin: string;
}

export default function Civilian({ id, shirt, pants, skin }: CivilianProps) {
  const groupRef = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const phase = useRef(0);

  useFrame((_, dt) => {
    const bot = useCombatStore.getState().bots[id];
    if (!bot) return;
    const now = performance.now();
    const tr = tickBot(bot, dt, now);

    if (bot.state !== 'dead') {
      const newX = bot.pos[0] + tr.vx * dt;
      const newZ = bot.pos[2] + tr.vz * dt;
      const speed = Math.hypot(tr.vx, tr.vz);
      const facing = speed > 0.05 ? Math.atan2(tr.vx, tr.vz) : tr.facing;
      useCombatStore.getState().updateBot(id, {
        pos: [newX, bot.pos[1], newZ],
        rotY: facing,
      });
      phase.current += dt * (speed > 0.1 ? 8 : 0);
    }

    const g = groupRef.current;
    if (g) {
      const fresh = useCombatStore.getState().bots[id];
      if (!fresh) return;
      g.position.set(fresh.pos[0], fresh.pos[1], fresh.pos[2]);
      g.rotation.y = fresh.rotY;
      if (fresh.state === 'dead') {
        g.rotation.x = -Math.PI / 2 + 0.1;
        g.position.y = 0.2;
      } else {
        g.rotation.x = 0;
      }
    }
    const swing = bot.state === 'flee' ? 0.85 : 0.55;
    if (rightLeg.current) rightLeg.current.rotation.x = Math.sin(phase.current) * swing;
    if (leftLeg.current) leftLeg.current.rotation.x = -Math.sin(phase.current) * swing;
    if (rightArm.current) rightArm.current.rotation.x = -Math.sin(phase.current) * swing * 0.7;
    if (leftArm.current) leftArm.current.rotation.x = Math.sin(phase.current) * swing * 0.7;
  });

  return (
    <group ref={groupRef}>
      <mesh castShadow position={[0, 0.7, 0]}>
        <boxGeometry args={[0.42, 0.2, 0.3]} />
        <meshStandardMaterial color={pants} />
      </mesh>
      <mesh castShadow position={[0, 1.0, 0]}>
        <boxGeometry args={[0.55, 0.5, 0.32]} />
        <meshStandardMaterial color={shirt} />
      </mesh>
      <mesh castShadow position={[0, 1.45, 0]}>
        <boxGeometry args={[0.28, 0.28, 0.26]} />
        <meshStandardMaterial color={skin} />
      </mesh>
      <group ref={leftArm} position={[-0.34, 1.18, 0]}>
        <mesh castShadow position={[0, -0.28, 0]}>
          <capsuleGeometry args={[0.08, 0.4, 4, 6]} />
          <meshStandardMaterial color={shirt} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.34, 1.18, 0]}>
        <mesh castShadow position={[0, -0.28, 0]}>
          <capsuleGeometry args={[0.08, 0.4, 4, 6]} />
          <meshStandardMaterial color={shirt} />
        </mesh>
      </group>
      <group ref={leftLeg} position={[-0.12, 0.55, 0]}>
        <mesh castShadow position={[0, -0.27, 0]}>
          <capsuleGeometry args={[0.09, 0.4, 4, 6]} />
          <meshStandardMaterial color={pants} />
        </mesh>
      </group>
      <group ref={rightLeg} position={[0.12, 0.55, 0]}>
        <mesh castShadow position={[0, -0.27, 0]}>
          <capsuleGeometry args={[0.09, 0.4, 4, 6]} />
          <meshStandardMaterial color={pants} />
        </mesh>
      </group>
    </group>
  );
}
