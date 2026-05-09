export default function LoadingScreen() {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeItems: 'center',
        background: '#0b0d12',
        color: '#e6e9ef',
        fontFamily: 'inherit',
      }}
    >
      <div style={{ textAlign: 'center' }}>
        <div
          style={{
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: 1.5,
            color: '#7cf2c7',
            marginBottom: 14,
          }}
        >
          PORTFOLIO CITY
        </div>
        <div style={{ width: 160, height: 4, background: '#22262e', borderRadius: 4, overflow: 'hidden', margin: '0 auto' }}>
          <div
            style={{
              height: '100%',
              width: '40%',
              background: '#7cf2c7',
              animation: 'load 900ms ease-in-out infinite alternate',
            }}
          />
        </div>
        <div style={{ marginTop: 12, opacity: 0.7, fontSize: 12 }}>Booting world…</div>
      </div>
      <style>{`@keyframes load { from { transform: translateX(-60%) } to { transform: translateX(160%) } }`}</style>
    </div>
  );
}
