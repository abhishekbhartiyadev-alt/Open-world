import MobileControls from './MobileControls';
import Minimap from './Minimap';
import RotateOverlay from './RotateOverlay';
import VehiclePrompt from './VehiclePrompt';
import Speedometer from './Speedometer';
import HealthBar from './HealthBar';
import WantedStars from './WantedStars';
import AmmoCounter from './AmmoCounter';
import WeaponWheel from './WeaponWheel';
import CashCounter from './CashCounter';
import Crosshair from './Crosshair';
import { useGameStore } from '../state/gameStore';

export default function HUD() {
  const isMobile = useGameStore((s) => s.isMobile);
  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <Minimap />
      <HealthBar />
      <WantedStars />
      <CashCounter />
      <AmmoCounter />
      <WeaponWheel />
      <Crosshair />
      <VehiclePrompt />
      <Speedometer />
      {isMobile && <MobileControls />}
      <RotateOverlay />
    </div>
  );
}
