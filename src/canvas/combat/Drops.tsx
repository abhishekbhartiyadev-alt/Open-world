import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { Billboard, Text } from '@react-three/drei';
import { usePickupStore, type Pickup } from '../../state/pickupStore';
import { usePlayerStore } from '../../state/playerStore';
import { useWeaponStore } from '../../state/weaponStore';
import { useGameStore } from '../../state/gameStore';
import { WEAPONS } from '../../data/weapons';

const PICKUP_RADIUS = 1.4;

function colorFor(p: Pickup): string {
  if (p.kind === 'health') return '#ff4a6d';
  if (p.kind === 'cash') return '#5fff7a';
  if (p.kind === 'ammo') return '#ffe04a';
  if (p.kind === 'weapon' && p.weaponId) return WEAPONS[p.weaponId].color;
  return '#ffffff';
}

function labelFor(p: Pickup): string {
  if (p.kind === 'health') return 'HEALTH';
  if (p.kind === 'cash') return `+$${p.amount ?? 50}`;
  if (p.kind === 'ammo' && p.weaponId) return `${WEAPONS[p.weaponId].name.toUpperCase()} AMMO`;
  if (p.kind === 'weapon' && p.weaponId) return WEAPONS[p.weaponId].name.toUpperCase();
  return '';
}

function labelTone(p: Pickup): string {
  if (p.kind === 'ammo') return '#ffe04a';
  if (p.kind === 'weapon') return '#ffffff';
  return '#ffffff';
}

function PickupVisual({ p }: { p: Pickup }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.y = clock.elapsedTime * 1.4;
    g.position.y = p.pos[1] + 0.5 + Math.sin(clock.elapsedTime * 2 + p.id) * 0.06;
  });
  const c = colorFor(p);
  const label = labelFor(p);
  const tone = labelTone(p);
  return (
    <group position={p.pos}>
      <group ref={ref}>
        <mesh>
          <boxGeometry args={[0.32, 0.32, 0.32]} />
          <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.6} toneMapped={false} />
        </mesh>
        <pointLight color={c} intensity={1.5} distance={3} />
      </group>
      {/* glowing pad on ground */}
      <mesh position={[0, -0.35, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.7, 24]} />
        <meshBasicMaterial color={c} transparent opacity={0.55} toneMapped={false} />
      </mesh>
      {/* floating label */}
      <Billboard position={[0, 1.4, 0]}>
        <Text
          fontSize={0.28}
          color={tone}
          outlineWidth={0.04}
          outlineColor={c}
          anchorX="center"
          anchorY="middle"
          characters="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789·-+$  "
        >
          {label}
        </Text>
      </Billboard>
    </group>
  );
}

export default function Drops() {
  const pickups = usePickupStore((s) => s.pickups);

  useFrame(() => {
    const now = performance.now();
    const player = usePlayerStore.getState();
    const list = usePickupStore.getState().pickups;

    for (const p of list) {
      // crate pre-respawn = invisible
      if (p.crateRespawnAt && now < p.crateRespawnAt) continue;

      // expiry for drops
      if (p.source === 'drop' && p.ttl > 0 && now - p.t0 > p.ttl) {
        usePickupStore.getState().remove(p.id);
        continue;
      }

      const dx = p.pos[0] - player.pos[0];
      const dz = p.pos[2] - player.pos[2];
      const dist = Math.hypot(dx, dz);
      if (dist > PICKUP_RADIUS) continue;

      consume(p, now);
    }
  });

  return (
    <group>
      {pickups.map((p) => {
        const now = performance.now();
        if (p.crateRespawnAt && now < p.crateRespawnAt) return null;
        return <PickupVisual key={p.id} p={p} />;
      })}
    </group>
  );
}

function consume(p: Pickup, now: number) {
  const ws = useWeaponStore.getState();
  if (p.kind === 'weapon' && p.weaponId) {
    ws.unlockWeapon(p.weaponId);
    if (p.weaponId !== 'fist' && p.weaponId !== 'bat' && WEAPONS[p.weaponId].ammoMax) {
      ws.addAmmo(p.weaponId, 18);
    }
    ws.select(p.weaponId);
  } else if (p.kind === 'ammo' && p.weaponId) {
    ws.addAmmo(p.weaponId, p.amount ?? 12);
  } else if (p.kind === 'cash') {
    useGameStore.getState().addCash(p.amount ?? 50);
  } else if (p.kind === 'health') {
    // not used yet but supported
  }

  if (p.source === 'crate') {
    // mark for respawn in 90s rather than remove
    usePickupStore.getState().setAll(
      usePickupStore.getState().pickups.map((q) =>
        q.id === p.id ? { ...q, crateRespawnAt: now + 90_000 } : q,
      ),
    );
  } else {
    usePickupStore.getState().remove(p.id);
  }
}
