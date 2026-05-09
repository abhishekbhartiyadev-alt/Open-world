import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { Sky } from '@react-three/drei';
import World from './World';
import Player from './Player';
import Vehicle from './Vehicle';
import FollowCamera from './FollowCamera';
import Lighting from './Lighting';
import PostFX from './PostFX';
import Pedestrians from './npc/Pedestrians';
import Traffic from './npc/Traffic';
import Animals from './npc/Animals';
import FillerBuildings from './filler/FillerBuildings';
import Props from './filler/Props';
import BoundaryWall from './boundary/BoundaryWall';
import StreetGrid from './street/StreetGrid';
import StreetProps from './street/StreetProps';
import Hospital from './landmarks/Hospital';
import WeaponCrates from './combat/WeaponCrates';
import BotsLayer from './npc/BotsLayer';
import Bullets from './combat/Bullets';
import Drops from './combat/Drops';
import WorldDirector from '../systems/WorldDirector';
import RespawnSystem from '../systems/RespawnSystem';
import WantedDecay from '../systems/WantedDecay';
import WeaponHold from './combat/WeaponHold';
import PlayerCombat from './combat/PlayerCombat';
import { useKeyboard } from '../controls/useKeyboard';
import { useMouseLook } from '../controls/useMouseLook';
import { useSettingsStore } from '../state/settingsStore';

export default function GameCanvas() {
  const quality = useSettingsStore((s) => s.quality);

  useKeyboard();
  useMouseLook();

  return (
    <Canvas
      shadows={quality === 'high'}
      gl={{
        antialias: quality === 'high',
        powerPreference: 'high-performance',
      }}
      dpr={quality === 'high' ? [1, 1.5] : [1, 1]}
      camera={{ fov: 58, near: 0.3, far: 140, position: [0, 8, 16] }}
    >
      {/* sunset gradient — warm orange near horizon */}
      <color attach="background" args={['#ffb27a']} />
      <fog attach="fog" args={['#ffb27a', 40, 110]} />
      <Sky
        distance={450}
        sunPosition={[18, 1.6, -10]}
        turbidity={9}
        rayleigh={3.4}
        mieCoefficient={0.006}
        mieDirectionalG={0.92}
        inclination={0.495}
        azimuth={0.25}
      />
      <Lighting />
      <Physics gravity={[0, -20, 0]}>
        <World />
        <StreetGrid />
        <StreetProps />
        <BoundaryWall />
        <Hospital />
        <FillerBuildings />
        <Props />
        <Pedestrians />
        <Traffic />
        <Animals />
        <BotsLayer />
        <WeaponCrates />
        <Drops />
        <Bullets />
        <Vehicle />
        <Player />
        <WeaponHold />
      </Physics>
      <PlayerCombat />
      <WorldDirector />
      <RespawnSystem />
      <WantedDecay />
      <FollowCamera />
      <PostFX />
    </Canvas>
  );
}
