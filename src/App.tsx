import { Suspense, useEffect } from 'react';
import GameCanvas from './canvas/GameCanvas';
import HUD from './hud/HUD';
import LoadingScreen from './hud/LoadingScreen';
import { useSettingsStore } from './state/settingsStore';
import { useGameStore } from './state/gameStore';
import { detectMobile } from './utils/device';

export default function App() {
  const setMobile = useGameStore((s) => s.setMobile);

  useEffect(() => {
    setMobile(detectMobile());
    const onResize = () => setMobile(detectMobile());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [setMobile]);

  // hydrate settings from localStorage
  useEffect(() => {
    useSettingsStore.getState().hydrate();
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Suspense fallback={<LoadingScreen />}>
        <GameCanvas />
      </Suspense>
      <HUD />
    </div>
  );
}
