import { useSettingsStore } from '../state/settingsStore';

export default function Lighting() {
  const high = useSettingsStore((s) => s.quality === 'high');
  return (
    <>
      {/* warm sunset key light, cool blue sky fill */}
      <hemisphereLight args={['#ffd9a8', '#1c2c4a', 0.55]} />
      <ambientLight intensity={0.25} color="#ffb474" />
      <directionalLight
        castShadow={high}
        position={[40, 28, -8]}
        intensity={2.0}
        color="#ffb27a"
        shadow-mapSize-width={high ? 1024 : 512}
        shadow-mapSize-height={high ? 1024 : 512}
        shadow-camera-left={-70}
        shadow-camera-right={70}
        shadow-camera-top={70}
        shadow-camera-bottom={-70}
        shadow-camera-near={0.5}
        shadow-camera-far={160}
        shadow-bias={-0.0005}
      />
      {/* rim/back fill — cool magenta from horizon */}
      <directionalLight
        position={[-30, 18, 30]}
        intensity={0.35}
        color="#7a3a78"
      />
    </>
  );
}
