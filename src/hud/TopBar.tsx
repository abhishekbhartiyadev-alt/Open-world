import { useSettingsStore } from '../state/settingsStore';
import { useGameStore } from '../state/gameStore';

export default function TopBar() {
  const audioOn = useSettingsStore((s) => s.audioOn);
  const setAudio = useSettingsStore((s) => s.setAudio);
  const quality = useSettingsStore((s) => s.quality);
  const setQuality = useSettingsStore((s) => s.setQuality);
  const isMobile = useGameStore((s) => s.isMobile);

  const btn: React.CSSProperties = {
    background: 'linear-gradient(180deg, rgba(19,26,43,0.92) 0%, rgba(13,18,32,0.92) 100%)',
    border: '1px solid rgba(95,233,255,0.18)',
    color: 'var(--text)',
    borderRadius: 6,
    padding: '7px 12px',
    fontSize: 12,
    fontFamily: 'var(--body)',
    fontWeight: 500,
    letterSpacing: 0.6,
    cursor: 'pointer',
    pointerEvents: 'auto',
    backdropFilter: 'blur(10px)',
    WebkitBackdropFilter: 'blur(10px)',
    textTransform: 'uppercase',
  };

  return (
    <div
      style={{
        position: 'absolute',
        top: 14,
        left: 14,
        display: 'flex',
        gap: 8,
        alignItems: 'stretch',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 14px 6px',
          background: 'linear-gradient(135deg, #ff3d8a 0%, #ff9d3a 100%)',
          color: '#0a0c12',
          borderRadius: 6,
          boxShadow: '0 4px 18px rgba(255,61,138,0.35)',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: '#fff',
            boxShadow: '0 0 10px #fff',
            animation: 'pulse 1.4s ease-in-out infinite',
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
          <div
            style={{
              fontFamily: 'var(--display)',
              fontSize: 22,
              letterSpacing: 2,
            }}
          >
            VOXEL CITY
          </div>
          <div
            style={{
              fontFamily: 'var(--mono)',
              fontSize: 9,
              letterSpacing: 1.6,
              opacity: 0.7,
              marginTop: 2,
            }}
          >
            OPEN WORLD · WANTED
          </div>
        </div>
      </div>

      <button style={btn} onClick={() => setAudio(!audioOn)}>
        {audioOn ? 'Sound On' : 'Sound Off'}
      </button>
      {!isMobile && (
        <button style={btn} onClick={() => setQuality(quality === 'high' ? 'low' : 'high')}>
          {quality === 'high' ? 'GFX High' : 'GFX Low'}
        </button>
      )}
      <div
        style={{
          ...btn,
          cursor: 'default',
          opacity: 0.7,
          fontWeight: 400,
          textTransform: 'none',
          letterSpacing: 0.3,
        }}
      >
        {isMobile
          ? 'Joystick · Tap FIRE · ⚡ sprint'
          : 'WASD · Shift sprint · drag look · LMB fire · 1-4 weapon · F car'}
      </div>
      <style>{`
        @keyframes pulse { 0%,100% { opacity: 1 } 50% { opacity: 0.35 } }
      `}</style>
    </div>
  );
}
