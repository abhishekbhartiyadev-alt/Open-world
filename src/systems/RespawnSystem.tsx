import { useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { useCombatStore, PLAYER_MAX_HP } from '../state/combatStore';
import { useGameStore } from '../state/gameStore';
import { usePlayerStore } from '../state/playerStore';
import { useWeaponStore } from '../state/weaponStore';
import { HOSPITAL_POS } from '../data/boundary';

const RESPAWN_DELAY_MS = 1800;
const FADE_MS = 700;

export default function RespawnSystem() {
  const [, force] = useState(0);
  const dyingAt = useRef<number | null>(null);
  const respawnedAt = useRef<number | null>(null);
  const fadeRef = useRef<HTMLDivElement | null>(null);

  // attach a global fade overlay
  useEffect(() => {
    const el = document.createElement('div');
    el.style.position = 'fixed';
    el.style.inset = '0';
    el.style.background = '#0a0c12';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    el.style.zIndex = '9999';
    el.style.transition = `opacity ${FADE_MS}ms ease`;
    el.style.display = 'flex';
    el.style.alignItems = 'center';
    el.style.justifyContent = 'center';
    el.style.color = '#ff3a3a';
    el.style.fontFamily = 'var(--display, "Orbitron", system-ui)';
    el.style.fontSize = '64px';
    el.style.letterSpacing = '6px';
    el.textContent = '';
    document.body.appendChild(el);
    fadeRef.current = el;
    return () => {
      el.remove();
    };
  }, []);

  useFrame(() => {
    const combat = useCombatStore.getState();
    const game = useGameStore.getState();
    const now = performance.now();

    if (combat.playerHp <= 0 && dyingAt.current === null) {
      dyingAt.current = now;
      const fade = fadeRef.current;
      if (fade) {
        fade.style.opacity = '1';
        fade.textContent = 'BUSTED';
      }
      // pause combat input while dying
      game.setAction('fire', false);
    }

    if (
      dyingAt.current !== null &&
      now - dyingAt.current >= RESPAWN_DELAY_MS &&
      respawnedAt.current === null
    ) {
      // respawn at hospital
      const ws = useWeaponStore.getState();
      ws.dropAll();

      combat.resetPlayer();
      game.setWanted(0);
      // teleport player rigidbody by setting playerStore pos AND notifying via a flag.
      // The Player component reads exit-pos on mode toggle; we instead expose via gameStore.
      const px = HOSPITAL_POS[0];
      const pz = HOSPITAL_POS[2] + 7.5;
      usePlayerStore.getState().setMode('foot');
      usePlayerStore.getState().teleport([px, 1.2, pz]);
      // clear all bots aggro
      const bots = combat.bots;
      for (const id in bots) {
        if (bots[id].state !== 'dead') {
          combat.updateBot(id, { state: 'patrol', target: undefined });
        }
      }
      respawnedAt.current = now;
      const fade = fadeRef.current;
      if (fade) {
        fade.textContent = '';
        fade.style.opacity = '0';
      }
      force((n) => n + 1);
    }

    if (
      respawnedAt.current !== null &&
      now - respawnedAt.current > FADE_MS + 300
    ) {
      dyingAt.current = null;
      respawnedAt.current = null;
    }

    // sanity: ensure HP stays full while not dying
    if (combat.playerHp > 0 && combat.playerHp > PLAYER_MAX_HP) {
      combat.resetPlayer();
    }
  });

  return null;
}
