import { RigidBody } from '@react-three/rapier';
import { STREET_LAYOUT } from '../street/streetLayout';

type Archetype =
  | 'spire' | 'glass' | 'neon' | 'stepped'   // skyscrapers
  | 'office' | 'apartment' | 'mall'           // mid-rise
  | 'suburb' | 'park' | 'bigpark' | 'stadium'; // outer landmarks

type GateSide = 'n' | 's' | 'e' | 'w';

interface Filler {
  x: number;
  z: number;
  rotY: number;
  archetype: Archetype;
  bandColor: string;
  bodyColor: string;
  plotCx: number;
  plotCz: number;
  halfX: number;
  halfZ: number;
  gateSide: GateSide;
}

const NEON: string[] = [
  '#ff3d8a', '#5fe9ff', '#a78bff', '#ffd24a',
  '#7cf2c7', '#ff7a3a', '#ff6acb', '#5cf0ff',
];

const BODY: string[] = [
  '#5d7a9c', '#7a808a', '#4a5870', '#6c4a64',
  '#5a6a85', '#8a8478', '#3f5a72', '#6a5d50',
];

/* Real-city zoning: tallest in core, varied mid-ring, landmarks at outer corners.
   Each plot center is uniquely identified by (cx, cz) coordinates. */
function archetypeForPlot(cx: number, cz: number): Archetype {
  const r = Math.hypot(cx, cz);
  // Outer corners (r ≈ 53) → landmarks
  if (Math.abs(cx) > 30 && Math.abs(cz) > 30) {
    if (cx < 0 && cz < 0) return 'stadium';        // SW corner — sports complex
    if (cx > 0 && cz < 0) return 'suburb';         // SE corner — houses
    if (cx < 0 && cz > 0) return 'bigpark';        // NW corner — central park
    return 'suburb';                                // NE corner — houses
  }
  // Inner core (r ≈ 17.7) → tallest skyscrapers
  if (r < 25) {
    if (cx < 0 && cz < 0) return 'spire';
    if (cx > 0 && cz < 0) return 'glass';
    if (cx < 0 && cz > 0) return 'glass';
    return 'spire';
  }
  // Mid-ring (r ≈ 39.5) → mixed mid-rise
  // East/west edges (|cx| > |cz|): commercial (mall, office)
  if (Math.abs(cx) > Math.abs(cz)) {
    return cx > 0 ? 'mall' : 'office';
  }
  // North/south edges: residential mid-rise + small park
  if (cz > 0) return cx < 0 ? 'apartment' : 'park';
  return cx < 0 ? 'neon' : 'stepped';
}

/* Whether the archetype takes the full plot (no shift / no rotation). */
function isFullPlot(a: Archetype): boolean {
  return a === 'stadium' || a === 'suburb' || a === 'bigpark' || a === 'park';
}

/* Shift building from plot center toward the nearest main avenue (road) and
   rotate so its primary face points toward the street. Real-city street wall. */
function plotShiftAndRotation(
  cx: number,
  cz: number,
  archetype: Archetype,
): { dx: number; dz: number; rotY: number; gateSide: GateSide } {
  if (isFullPlot(archetype)) return { dx: 0, dz: 0, rotY: 0, gateSide: 's' };
  const SHIFT = 3.0;
  if (Math.abs(cx) >= Math.abs(cz)) {
    const sign = cx > 0 ? -1 : 1;
    return {
      dx: sign * SHIFT,
      dz: 0,
      rotY: cx > 0 ? -Math.PI / 2 : Math.PI / 2,
      gateSide: cx > 0 ? 'w' : 'e',
    };
  }
  const sign = cz > 0 ? -1 : 1;
  return {
    dx: 0,
    dz: sign * SHIFT,
    rotY: cz > 0 ? Math.PI : 0,
    gateSide: cz > 0 ? 's' : 'n',
  };
}

function pickFillers(): Filler[] {
  const usable = STREET_LAYOUT.plots
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.reserved === null);
  return usable.map(({ p, i }) => {
    const archetype = archetypeForPlot(p.cx, p.cz);
    const sr = plotShiftAndRotation(p.cx, p.cz, archetype);
    return {
      x: p.cx + sr.dx,
      z: p.cz + sr.dz,
      rotY: sr.rotY,
      archetype,
      bandColor: NEON[i % NEON.length],
      bodyColor: BODY[i % BODY.length],
      plotCx: p.cx,
      plotCz: p.cz,
      halfX: p.halfX,
      halfZ: p.halfZ,
      gateSide: sr.gateSide,
    };
  });
}

const FILLERS: Filler[] = pickFillers();

const FACES: Array<{ rotY: number; sign: 1 | -1; axis: 'z' | 'x' }> = [
  { rotY: 0, sign: 1, axis: 'z' },
  { rotY: Math.PI, sign: -1, axis: 'z' },
  { rotY: Math.PI / 2, sign: 1, axis: 'x' },
  { rotY: -Math.PI / 2, sign: -1, axis: 'x' },
];

/* ─────────── Skyscrapers ─────────── */

function GlassTower({ body, band }: { body: string; band: string }) {
  const w = 6.5, d = 6, h = 26;
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={body} roughness={0.5} metalness={0.5} />
        </mesh>
      </RigidBody>
      {FACES.map((f, fi) => {
        const faceW = f.axis === 'z' ? w : d;
        const halfDepth = f.axis === 'z' ? d / 2 : w / 2;
        return (
          <group key={fi} rotation={[0, f.rotY, 0]}>
            {Array.from({ length: 10 }).map((_, i) => {
              const y = 1.4 + i * (h / 11);
              const lit = (i * 3 + fi) % 4 !== 0;
              const c = i % 2 === 0 ? '#5fe9ff' : '#ffd28a';
              return (
                <mesh key={i} position={[0, y, halfDepth + 0.05]}>
                  <planeGeometry args={[faceW * 0.86, h / 16]} />
                  <meshBasicMaterial color={c} transparent opacity={lit ? 0.85 : 0.35} toneMapped={false} />
                </mesh>
              );
            })}
            {[1, -1].map((s) => (
              <mesh key={s} position={[s * (faceW / 2 - 0.1), h / 2, halfDepth + 0.05]}>
                <planeGeometry args={[0.18, h * 0.94]} />
                <meshBasicMaterial color={band} toneMapped={false} />
              </mesh>
            ))}
          </group>
        );
      })}
      <mesh position={[0, h + 0.2, 0]}>
        <boxGeometry args={[w + 0.4, 0.4, d + 0.4]} />
        <meshBasicMaterial color={band} toneMapped={false} />
      </mesh>
      <mesh castShadow position={[0, h + 1.4, 0]}>
        <cylinderGeometry args={[0.06, 0.1, 2, 6]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
      <mesh position={[0, h + 2.6, 0]}>
        <sphereGeometry args={[0.18, 8, 6]} />
        <meshBasicMaterial color={band} toneMapped={false} />
      </mesh>
    </group>
  );
}

function NeonTower({ body, band }: { body: string; band: string }) {
  const w = 6, d = 6, h = 30;
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={body} roughness={0.65} metalness={0.4} />
        </mesh>
      </RigidBody>
      {FACES.map((f, fi) => {
        const faceW = f.axis === 'z' ? w : d;
        const halfDepth = f.axis === 'z' ? d / 2 : w / 2;
        return (
          <group key={fi} rotation={[0, f.rotY, 0]}>
            {[-1, 0, 1].map((s, i) => (
              <mesh key={`v-${i}`} position={[s * (faceW / 3.2), h / 2, halfDepth + 0.05]}>
                <planeGeometry args={[0.22, h * 0.94]} />
                <meshBasicMaterial color={band} toneMapped={false} />
              </mesh>
            ))}
            <mesh position={[0, h * 0.6, halfDepth + 0.06]}>
              <planeGeometry args={[faceW * 0.92, 0.22]} />
              <meshBasicMaterial color="#5fe9ff" toneMapped={false} />
            </mesh>
            {Array.from({ length: 14 }).map((_, i) => {
              const y = 1.4 + i * (h / 16);
              const lit = (i * 5 + fi) % 3 !== 0;
              return (
                <mesh key={`w-${i}`} position={[0, y, halfDepth + 0.04]}>
                  <planeGeometry args={[faceW * 0.5, h / 22]} />
                  <meshBasicMaterial color="#ffd28a" transparent opacity={lit ? 0.78 : 0.22} toneMapped={false} />
                </mesh>
              );
            })}
          </group>
        );
      })}
      <mesh position={[0, h + 0.2, 0]}>
        <boxGeometry args={[w + 0.5, 0.4, d + 0.5]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
      <mesh position={[0, h + 0.55, 0]}>
        <boxGeometry args={[w * 0.4, 0.3, d * 0.4]} />
        <meshBasicMaterial color={band} toneMapped={false} />
      </mesh>
    </group>
  );
}

function SteppedTower({ body, band }: { body: string; band: string }) {
  const w1 = 7, d1 = 6.5, h1 = 14;
  const w2 = 4.8, d2 = 4.4, h2 = 11;
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh castShadow receiveShadow position={[0, h1 / 2, 0]}>
          <boxGeometry args={[w1, h1, d1]} />
          <meshStandardMaterial color={body} roughness={0.65} metalness={0.4} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh castShadow receiveShadow position={[0, h1 + h2 / 2, 0]}>
          <boxGeometry args={[w2, h2, d2]} />
          <meshStandardMaterial color={body} roughness={0.65} metalness={0.4} />
        </mesh>
      </RigidBody>
      {FACES.map((f, fi) => {
        const faceW1 = f.axis === 'z' ? w1 : d1;
        const halfDepth1 = f.axis === 'z' ? d1 / 2 : w1 / 2;
        const faceW2 = f.axis === 'z' ? w2 : d2;
        const halfDepth2 = f.axis === 'z' ? d2 / 2 : w2 / 2;
        return (
          <group key={fi} rotation={[0, f.rotY, 0]}>
            {[2.5, 5.5, 8.5, 11.5].map((y, i) => (
              <mesh key={`b-${i}`} position={[0, y, halfDepth1 + 0.05]}>
                <planeGeometry args={[faceW1 * 0.86, 1.2]} />
                <meshBasicMaterial color={i % 2 === 0 ? '#5fe9ff' : '#ffd28a'} transparent opacity={0.7} toneMapped={false} />
              </mesh>
            ))}
            {[2.5, 5.5, 8.5].map((dy, i) => (
              <mesh key={`u-${i}`} position={[0, h1 + dy, halfDepth2 + 0.05]}>
                <planeGeometry args={[faceW2 * 0.85, 1.0]} />
                <meshBasicMaterial color="#ffd28a" transparent opacity={0.78} toneMapped={false} />
              </mesh>
            ))}
          </group>
        );
      })}
      <mesh position={[0, h1 + 0.05, 0]}>
        <boxGeometry args={[w1 + 0.05, 0.12, d1 + 0.05]} />
        <meshBasicMaterial color={band} toneMapped={false} />
      </mesh>
      <mesh position={[0, h1 + h2 + 0.15, 0]}>
        <boxGeometry args={[w2 + 0.4, 0.3, d2 + 0.4]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
    </group>
  );
}

function SpireTower({ body, band }: { body: string; band: string }) {
  const w = 5.5, d = 5.5, h = 32;
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={body} roughness={0.55} metalness={0.5} />
        </mesh>
      </RigidBody>
      {FACES.map((f, fi) => {
        const faceW = f.axis === 'z' ? w : d;
        const halfDepth = f.axis === 'z' ? d / 2 : w / 2;
        return (
          <group key={fi} rotation={[0, f.rotY, 0]}>
            {[-1, 1].map((s, i) => (
              <mesh key={`e-${i}`} position={[s * (faceW / 2 - 0.05), h / 2, halfDepth + 0.05]}>
                <planeGeometry args={[0.18, h * 0.96]} />
                <meshBasicMaterial color={band} toneMapped={false} />
              </mesh>
            ))}
            {Array.from({ length: 12 }).map((_, i) => {
              const y = 1.2 + i * (h / 14);
              const lit = (i * 7 + fi) % 4 !== 0;
              return (
                <mesh key={`g-${i}`} position={[0, y, halfDepth + 0.04]}>
                  <planeGeometry args={[faceW * 0.7, h / 19]} />
                  <meshBasicMaterial color="#5fe9ff" transparent opacity={lit ? 0.82 : 0.3} toneMapped={false} />
                </mesh>
              );
            })}
          </group>
        );
      })}
      <mesh castShadow position={[0, h + 1.6, 0]}>
        <coneGeometry args={[w * 0.55, 3.2, 4]} />
        <meshStandardMaterial color={body} roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh castShadow position={[0, h + 4.2, 0]}>
        <cylinderGeometry args={[0.08, 0.18, 2.4, 6]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
      <mesh position={[0, h + 5.6, 0]}>
        <sphereGeometry args={[0.24, 10, 8]} />
        <meshBasicMaterial color={band} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ─────────── Mid-rise ─────────── */

function Office({ body }: { body: string }) {
  const w = 7, d = 6, h = 16;
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={body} roughness={0.6} metalness={0.3} />
        </mesh>
      </RigidBody>
      {FACES.map((f, fi) => {
        const faceW = f.axis === 'z' ? w : d;
        const halfDepth = f.axis === 'z' ? d / 2 : w / 2;
        return (
          <group key={fi} rotation={[0, f.rotY, 0]}>
            {[2.5, 5.5, 8.5, 11.5, 14].map((y, i) => (
              <mesh key={i} position={[0, y, halfDepth + 0.05]}>
                <planeGeometry args={[faceW * 0.85, 1.4]} />
                <meshBasicMaterial color={i % 2 === 0 ? '#5fe9ff' : '#ffd28a'} transparent opacity={0.7} toneMapped={false} />
              </mesh>
            ))}
          </group>
        );
      })}
      <mesh position={[0, h + 0.2, 0]}>
        <boxGeometry args={[w + 0.4, 0.4, d + 0.4]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
    </group>
  );
}

function Apartment({ body }: { body: string }) {
  const w = 6.5, d = 6, h = 14;
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={body} roughness={0.85} />
        </mesh>
      </RigidBody>
      {FACES.map((f, fi) => {
        const faceW = f.axis === 'z' ? w : d;
        const halfDepth = f.axis === 'z' ? d / 2 : w / 2;
        return (
          <group key={fi} rotation={[0, f.rotY, 0]}>
            {Array.from({ length: 5 }).map((_, row) =>
              Array.from({ length: 3 }).map((__, col) => {
                const wx = (col - 1) * (faceW / 4);
                const wy = 1.6 + row * (h / 6);
                const lit = (row * 7 + col + fi) % 4 !== 0;
                return (
                  <mesh key={`${row}-${col}`} position={[wx, wy, halfDepth + 0.04]}>
                    <planeGeometry args={[faceW / 6, h / 9]} />
                    <meshBasicMaterial color="#ffd28a" transparent opacity={lit ? 0.7 : 0.18} toneMapped={false} />
                  </mesh>
                );
              }),
            )}
            {/* balconies on alternating floors */}
            {[3.6, 7.4, 11.2].map((y, i) => (
              <mesh key={`bal-${i}`} position={[0, y, halfDepth + 0.25]}>
                <boxGeometry args={[faceW * 0.85, 0.08, 0.45]} />
                <meshStandardMaterial color="#1c1f25" />
              </mesh>
            ))}
          </group>
        );
      })}
      <mesh position={[0, h + 0.15, 0]}>
        <boxGeometry args={[w + 0.4, 0.3, d + 0.4]} />
        <meshStandardMaterial color="#2c3242" />
      </mesh>
    </group>
  );
}

function Mall({ body, band }: { body: string; band: string }) {
  const w = 12, d = 7, h = 7;
  return (
    <group>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh castShadow receiveShadow position={[0, h / 2, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={body} roughness={0.7} metalness={0.2} />
        </mesh>
      </RigidBody>
      {/* big marquee sign on roof */}
      <mesh position={[0, h + 1.2, 0]}>
        <boxGeometry args={[w * 0.8, 1.6, 0.8]} />
        <meshBasicMaterial color={band} toneMapped={false} />
      </mesh>
      <mesh position={[0, h + 1.2, 0]}>
        <boxGeometry args={[w * 0.78, 1.4, 0.82]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
      {FACES.map((f, fi) => {
        const faceW = f.axis === 'z' ? w : d;
        const halfDepth = f.axis === 'z' ? d / 2 : w / 2;
        return (
          <group key={fi} rotation={[0, f.rotY, 0]}>
            {/* huge ground-floor shopfront windows */}
            <mesh position={[0, 1.8, halfDepth + 0.05]}>
              <planeGeometry args={[faceW * 0.92, 2.6]} />
              <meshBasicMaterial color="#5fe9ff" transparent opacity={0.55} toneMapped={false} />
            </mesh>
            {/* upper window strip */}
            <mesh position={[0, 5.2, halfDepth + 0.05]}>
              <planeGeometry args={[faceW * 0.9, 1.0]} />
              <meshBasicMaterial color="#ffd28a" transparent opacity={0.7} toneMapped={false} />
            </mesh>
            {/* awning strip */}
            <mesh castShadow position={[0, 3.4, halfDepth + 0.5]}>
              <boxGeometry args={[faceW * 0.95, 0.16, 0.9]} />
              <meshBasicMaterial color={band} toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/* ─────────── Outer landmarks ─────────── */

function Stadium() {
  const fieldW = 8, fieldD = 6;
  return (
    <group>
      {/* outer bowl rim */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh castShadow receiveShadow position={[0, 1.5, 0]}>
          <boxGeometry args={[12.5, 3, 12.5]} />
          <meshStandardMaterial color="#7a808a" roughness={0.8} metalness={0.1} />
        </mesh>
      </RigidBody>
      {/* inner cutout — field */}
      <mesh receiveShadow position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[fieldW, fieldD]} />
        <meshStandardMaterial color="#3f7d40" roughness={1} />
      </mesh>
      {/* field center circle */}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.2, 1.32, 32]} />
        <meshBasicMaterial color="#f5f3ea" toneMapped={false} />
      </mesh>
      {/* center line */}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[fieldW * 0.95, 0.16]} />
        <meshBasicMaterial color="#f5f3ea" toneMapped={false} />
      </mesh>
      {/* seating tiers — 3 tiers of risers around the bowl */}
      {[1, 2, 3].map((tier) => {
        const inset = 4 + tier * 0.9;
        const y = 0.9 + tier * 0.7;
        return (
          <group key={`tier-${tier}`}>
            {/* north tier */}
            <mesh receiveShadow position={[0, y, inset + 0.5]}>
              <boxGeometry args={[fieldW + tier * 1.4, 0.3, 1.2]} />
              <meshStandardMaterial color="#5a606e" roughness={0.95} />
            </mesh>
            <mesh receiveShadow position={[0, y, -(inset + 0.5)]}>
              <boxGeometry args={[fieldW + tier * 1.4, 0.3, 1.2]} />
              <meshStandardMaterial color="#5a606e" roughness={0.95} />
            </mesh>
            {/* east/west tiers */}
            <mesh receiveShadow position={[inset + 0.5, y, 0]}>
              <boxGeometry args={[1.2, 0.3, fieldD + tier * 1.4]} />
              <meshStandardMaterial color="#5a606e" roughness={0.95} />
            </mesh>
            <mesh receiveShadow position={[-(inset + 0.5), y, 0]}>
              <boxGeometry args={[1.2, 0.3, fieldD + tier * 1.4]} />
              <meshStandardMaterial color="#5a606e" roughness={0.95} />
            </mesh>
          </group>
        );
      })}
      {/* floodlights at 4 corners */}
      {[
        [5.8, 5.8] as [number, number],
        [-5.8, 5.8] as [number, number],
        [5.8, -5.8] as [number, number],
        [-5.8, -5.8] as [number, number],
      ].map(([x, z], i) => (
        <group key={`fl-${i}`} position={[x, 0, z]}>
          <RigidBody type="fixed" colliders="cuboid">
            <mesh castShadow position={[0, 5, 0]}>
              <cylinderGeometry args={[0.18, 0.22, 10, 6]} />
              <meshStandardMaterial color="#1c1f25" metalness={0.6} />
            </mesh>
          </RigidBody>
          <mesh position={[0, 10.2, 0]}>
            <boxGeometry args={[1.4, 0.3, 1.0]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* goal posts each end */}
      {[1, -1].map((sgn) => (
        <group key={sgn} position={[0, 0, sgn * (fieldD / 2 - 0.3)]}>
          {[1, -1].map((sx) => (
            <mesh key={sx} castShadow position={[sx * 1.4, 1.1, 0]}>
              <boxGeometry args={[0.1, 2.2, 0.1]} />
              <meshStandardMaterial color="#e6e9ef" />
            </mesh>
          ))}
          <mesh castShadow position={[0, 2.2, 0]}>
            <boxGeometry args={[2.9, 0.1, 0.1]} />
            <meshStandardMaterial color="#e6e9ef" />
          </mesh>
        </group>
      ))}
      {/* scoreboard pole */}
      <mesh castShadow position={[0, 6.5, -7.5]}>
        <boxGeometry args={[5, 1.6, 0.4]} />
        <meshStandardMaterial color="#0a0c12" />
      </mesh>
      <mesh position={[0, 6.5, -7.3]}>
        <planeGeometry args={[4.6, 1.2]} />
        <meshBasicMaterial color="#ff3d8a" toneMapped={false} />
      </mesh>
    </group>
  );
}

function SuburbHouses() {
  const houseSpots: Array<{ p: [number, number, number]; r: number; tint: string }> = [
    { p: [-3.2, 0, -3.2], r: 0, tint: '#d6c4a4' },
    { p: [3.2, 0, -3.2], r: Math.PI / 2, tint: '#bfa884' },
    { p: [-3.2, 0, 3.2], r: -Math.PI / 2, tint: '#cbb898' },
    { p: [3.2, 0, 3.2], r: Math.PI, tint: '#a8927a' },
  ];
  return (
    <group>
      {/* lawn base */}
      <mesh receiveShadow position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13, 13]} />
        <meshStandardMaterial color="#5e8a4c" roughness={1} />
      </mesh>
      {/* internal driveway path cross */}
      <mesh position={[0, 0.027, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 13]} />
        <meshBasicMaterial color="#a0978a" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.027, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13, 1.5]} />
        <meshBasicMaterial color="#a0978a" toneMapped={false} />
      </mesh>
      {houseSpots.map(({ p, r, tint }, i) => (
        <group key={i} position={p} rotation={[0, r, 0]}>
          <RigidBody type="fixed" colliders="cuboid">
            <mesh castShadow receiveShadow position={[0, 1.4, 0]}>
              <boxGeometry args={[3.2, 2.8, 2.6]} />
              <meshStandardMaterial color={tint} roughness={0.95} />
            </mesh>
          </RigidBody>
          {/* pitched roof */}
          <mesh castShadow position={[0, 3.2, 0.5]} rotation={[Math.PI / 6, 0, 0]}>
            <boxGeometry args={[3.4, 0.1, 1.7]} />
            <meshStandardMaterial color="#7a3a2a" />
          </mesh>
          <mesh castShadow position={[0, 3.2, -0.5]} rotation={[-Math.PI / 6, 0, 0]}>
            <boxGeometry args={[3.4, 0.1, 1.7]} />
            <meshStandardMaterial color="#7a3a2a" />
          </mesh>
          {/* door */}
          <mesh position={[0, 0.85, 1.32]}>
            <boxGeometry args={[0.6, 1.4, 0.04]} />
            <meshStandardMaterial color="#3a261a" />
          </mesh>
          {/* windows */}
          {[-0.8, 0.8].map((wx, j) => (
            <mesh key={j} position={[wx, 1.7, 1.32]}>
              <boxGeometry args={[0.6, 0.6, 0.04]} />
              <meshBasicMaterial color="#ffd28a" transparent opacity={0.75} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
      {/* small tree at corners */}
      {[
        [-5.5, -5.5] as [number, number],
        [5.5, -5.5] as [number, number],
        [-5.5, 5.5] as [number, number],
        [5.5, 5.5] as [number, number],
      ].map(([x, z], i) => (
        <group key={`t-${i}`} position={[x, 0, z]} scale={0.7}>
          <mesh castShadow position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.18, 0.22, 1.1, 6]} />
            <meshStandardMaterial color="#5a3b22" />
          </mesh>
          <mesh castShadow position={[0, 1.7, 0]}>
            <icosahedronGeometry args={[0.9, 0]} />
            <meshStandardMaterial color="#3f7d40" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function BigPark() {
  return (
    <group>
      {/* lawn */}
      <mesh receiveShadow position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13, 13]} />
        <meshStandardMaterial color="#4f8e3f" roughness={1} />
      </mesh>
      {/* radial paths */}
      {[0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4].map((a, i) => (
        <mesh key={i} position={[0, 0.027, 0]} rotation={[-Math.PI / 2, 0, a]}>
          <planeGeometry args={[14, 1.0]} />
          <meshBasicMaterial color="#c9b888" toneMapped={false} />
        </mesh>
      ))}
      {/* central pond — circular water */}
      <mesh receiveShadow position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[2.4, 32]} />
        <meshStandardMaterial color="#2c5d8a" roughness={0.3} metalness={0.5} />
      </mesh>
      {/* pond rim stone */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.4, 2.7, 48]} />
        <meshStandardMaterial color="#7a7268" roughness={0.95} />
      </mesh>
      {/* small fountain in pond */}
      <mesh receiveShadow position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.5, 0.6, 1.0, 16]} />
        <meshStandardMaterial color="#cdc1a4" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 0.06, 16]} />
        <meshStandardMaterial color="#5fe9ff" emissive="#5fe9ff" emissiveIntensity={0.6} transparent opacity={0.7} />
      </mesh>
      {/* trees scattered */}
      {[
        [-4.5, -4.5] as [number, number],
        [4.5, -4.5] as [number, number],
        [-4.5, 4.5] as [number, number],
        [4.5, 4.5] as [number, number],
        [-5.5, 0] as [number, number],
        [5.5, 0] as [number, number],
        [0, -5.5] as [number, number],
        [0, 5.5] as [number, number],
      ].map(([x, z], i) => (
        <group key={`t-${i}`} position={[x, 0, z]} scale={1.0 + (i % 3) * 0.08}>
          <mesh castShadow position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.2, 0.24, 1.2, 6]} />
            <meshStandardMaterial color="#5a3b22" />
          </mesh>
          <mesh castShadow position={[0, 1.9, 0]}>
            <icosahedronGeometry args={[1.2, 0]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#3f7d40' : '#4d9050'} />
          </mesh>
        </group>
      ))}
      {/* benches — 4 around pond */}
      {[
        { p: [-3.3, 0, 0] as [number, number, number], r: Math.PI / 2 },
        { p: [3.3, 0, 0] as [number, number, number], r: -Math.PI / 2 },
        { p: [0, 0, -3.3] as [number, number, number], r: 0 },
        { p: [0, 0, 3.3] as [number, number, number], r: Math.PI },
      ].map((b, i) => (
        <group key={`b-${i}`} position={b.p} rotation={[0, b.r, 0]}>
          <mesh castShadow position={[0, 0.45, 0]}>
            <boxGeometry args={[1.6, 0.1, 0.45]} />
            <meshStandardMaterial color="#6e4a2c" />
          </mesh>
          <mesh castShadow position={[0, 0.7, -0.18]}>
            <boxGeometry args={[1.6, 0.4, 0.05]} />
            <meshStandardMaterial color="#6e4a2c" />
          </mesh>
        </group>
      ))}
      {/* flower beds */}
      {[
        [-2.8, -2.8] as [number, number],
        [2.8, -2.8] as [number, number],
        [-2.8, 2.8] as [number, number],
        [2.8, 2.8] as [number, number],
      ].map(([x, z], i) => (
        <mesh key={`fb-${i}`} position={[x, 0.05, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.0, 1.0]} />
          <meshBasicMaterial color={i % 2 === 0 ? '#ff6acb' : '#ffd24a'} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function SmallPark() {
  return (
    <group>
      <mesh receiveShadow position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13, 13]} />
        <meshStandardMaterial color="#4f8e3f" roughness={1} />
      </mesh>
      <mesh position={[0, 0.027, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.2, 13]} />
        <meshBasicMaterial color="#c9b888" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.027, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[13, 1.2]} />
        <meshBasicMaterial color="#c9b888" toneMapped={false} />
      </mesh>
      {/* central gazebo */}
      <mesh castShadow position={[0, 1.4, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 0.1, 8]} />
        <meshStandardMaterial color="#cdc1a4" />
      </mesh>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} castShadow position={[Math.cos(a) * 1.3, 0.7, Math.sin(a) * 1.3]}>
            <cylinderGeometry args={[0.06, 0.06, 1.4, 6]} />
            <meshStandardMaterial color="#1c1f25" />
          </mesh>
        );
      })}
      <mesh castShadow position={[0, 2.3, 0]}>
        <coneGeometry args={[1.8, 1.0, 8]} />
        <meshStandardMaterial color="#7a3a2a" />
      </mesh>
      {/* trees */}
      {[
        [-4, -4] as [number, number],
        [4, -4] as [number, number],
        [-4, 4] as [number, number],
        [4, 4] as [number, number],
      ].map(([x, z], i) => (
        <group key={`t-${i}`} position={[x, 0, z]}>
          <mesh castShadow position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.18, 0.22, 1.1, 6]} />
            <meshStandardMaterial color="#5a3b22" />
          </mesh>
          <mesh castShadow position={[0, 1.7, 0]}>
            <icosahedronGeometry args={[1.0, 0]} />
            <meshStandardMaterial color="#3f7d40" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ─────────── Plot fence + gate ─────────── */

interface FenceProps {
  cx: number;
  cz: number;
  halfX: number;
  halfZ: number;
  gateSide: GateSide;
  band: string;
}

function PlotFence({ cx, cz, halfX, halfZ, gateSide, band }: FenceProps) {
  const FENCE_H = 1.2;
  const FENCE_T = 0.12;
  const POST_H = 1.6;
  const POST_T = 0.22;
  const GATE_GAP = 2.6;
  const FENCE_COLOR = '#1c1f25';
  const FENCE_LIGHT = '#2c3038';
  const POST_DARK = '#0a0c12';

  /* For each side render either a continuous wall, or two segments with a gate gap. */
  function side(
    axis: 'x' | 'z',
    fixedCoord: number, // z value if axis 'x', x value if axis 'z'
    halfLen: number,
    isGateSide: boolean,
  ) {
    if (!isGateSide) {
      const pos: [number, number, number] =
        axis === 'x'
          ? [cx, FENCE_H / 2, fixedCoord]
          : [fixedCoord, FENCE_H / 2, cz];
      const size: [number, number, number] =
        axis === 'x'
          ? [halfLen * 2, FENCE_H, FENCE_T]
          : [FENCE_T, FENCE_H, halfLen * 2];
      return (
        <mesh castShadow position={pos}>
          <boxGeometry args={size} />
          <meshStandardMaterial color={FENCE_COLOR} roughness={0.85} metalness={0.3} />
        </mesh>
      );
    }
    // gate side — 2 segments leaving a gap centered on the side
    const segLen = (halfLen * 2 - GATE_GAP) / 2;
    if (segLen <= 0) return null;
    const c1 = -halfLen + segLen / 2;
    const c2 = halfLen - segLen / 2;
    if (axis === 'x') {
      return (
        <group>
          <mesh castShadow position={[cx + c1, FENCE_H / 2, fixedCoord]}>
            <boxGeometry args={[segLen, FENCE_H, FENCE_T]} />
            <meshStandardMaterial color={FENCE_COLOR} roughness={0.85} metalness={0.3} />
          </mesh>
          <mesh castShadow position={[cx + c2, FENCE_H / 2, fixedCoord]}>
            <boxGeometry args={[segLen, FENCE_H, FENCE_T]} />
            <meshStandardMaterial color={FENCE_COLOR} roughness={0.85} metalness={0.3} />
          </mesh>
        </group>
      );
    }
    return (
      <group>
        <mesh castShadow position={[fixedCoord, FENCE_H / 2, cz + c1]}>
          <boxGeometry args={[FENCE_T, FENCE_H, segLen]} />
          <meshStandardMaterial color={FENCE_COLOR} roughness={0.85} metalness={0.3} />
        </mesh>
        <mesh castShadow position={[fixedCoord, FENCE_H / 2, cz + c2]}>
          <boxGeometry args={[FENCE_T, FENCE_H, segLen]} />
          <meshStandardMaterial color={FENCE_COLOR} roughness={0.85} metalness={0.3} />
        </mesh>
      </group>
    );
  }

  /* Gate posts at the entrance */
  const gateAxis: 'x' | 'z' = gateSide === 'n' || gateSide === 's' ? 'x' : 'z';
  const gateFixed =
    gateSide === 'n' ? cz + halfZ
      : gateSide === 's' ? cz - halfZ
      : gateSide === 'e' ? cx + halfX
      : cx - halfX;

  const gatePostA: [number, number, number] =
    gateAxis === 'x'
      ? [cx - GATE_GAP / 2, POST_H / 2, gateFixed]
      : [gateFixed, POST_H / 2, cz - GATE_GAP / 2];
  const gatePostB: [number, number, number] =
    gateAxis === 'x'
      ? [cx + GATE_GAP / 2, POST_H / 2, gateFixed]
      : [gateFixed, POST_H / 2, cz + GATE_GAP / 2];

  const gateCapA: [number, number, number] = [gatePostA[0], POST_H + 0.05, gatePostA[2]];
  const gateCapB: [number, number, number] = [gatePostB[0], POST_H + 0.05, gatePostB[2]];

  /* Corner posts at all 4 plot corners */
  const corners: Array<[number, number]> = [
    [cx - halfX, cz - halfZ],
    [cx + halfX, cz - halfZ],
    [cx - halfX, cz + halfZ],
    [cx + halfX, cz + halfZ],
  ];

  /* Welcome arch over gate — bar between gate posts */
  const archPos: [number, number, number] =
    gateAxis === 'x'
      ? [cx, POST_H + 0.35, gateFixed]
      : [gateFixed, POST_H + 0.35, cz];
  const archSize: [number, number, number] =
    gateAxis === 'x'
      ? [GATE_GAP + 0.4, 0.18, 0.3]
      : [0.3, 0.18, GATE_GAP + 0.4];

  return (
    <group>
      {side('x', cz - halfZ, halfX, gateSide === 's')}
      {side('x', cz + halfZ, halfX, gateSide === 'n')}
      {side('z', cx - halfX, halfZ, gateSide === 'w')}
      {side('z', cx + halfX, halfZ, gateSide === 'e')}

      {/* corner posts */}
      {corners.map(([x, z], i) => (
        <group key={`cp-${i}`}>
          <mesh castShadow position={[x, POST_H / 2, z]}>
            <boxGeometry args={[POST_T, POST_H, POST_T]} />
            <meshStandardMaterial color={POST_DARK} roughness={0.7} metalness={0.5} />
          </mesh>
          <mesh position={[x, POST_H + 0.05, z]}>
            <boxGeometry args={[POST_T + 0.06, 0.1, POST_T + 0.06]} />
            <meshBasicMaterial color={band} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* gate posts (taller) */}
      <mesh castShadow position={gatePostA}>
        <boxGeometry args={[POST_T + 0.05, POST_H, POST_T + 0.05]} />
        <meshStandardMaterial color={POST_DARK} roughness={0.6} metalness={0.5} />
      </mesh>
      <mesh castShadow position={gatePostB}>
        <boxGeometry args={[POST_T + 0.05, POST_H, POST_T + 0.05]} />
        <meshStandardMaterial color={POST_DARK} roughness={0.6} metalness={0.5} />
      </mesh>

      {/* gate caps with bright neon glow */}
      <mesh position={gateCapA}>
        <boxGeometry args={[POST_T + 0.18, 0.18, POST_T + 0.18]} />
        <meshBasicMaterial color={band} toneMapped={false} />
      </mesh>
      <mesh position={gateCapB}>
        <boxGeometry args={[POST_T + 0.18, 0.18, POST_T + 0.18]} />
        <meshBasicMaterial color={band} toneMapped={false} />
      </mesh>

      {/* arch over the gate */}
      <mesh castShadow position={archPos}>
        <boxGeometry args={archSize} />
        <meshStandardMaterial color={FENCE_LIGHT} roughness={0.7} metalness={0.4} />
      </mesh>
    </group>
  );
}

function FillerOne({ f }: { f: Filler }) {
  const showFence = !isFullPlot(f.archetype);
  return (
    <group>
      <group position={[f.x, 0, f.z]} rotation={[0, f.rotY, 0]}>
        {f.archetype === 'spire' && <SpireTower body={f.bodyColor} band={f.bandColor} />}
        {f.archetype === 'glass' && <GlassTower body={f.bodyColor} band={f.bandColor} />}
        {f.archetype === 'neon' && <NeonTower body={f.bodyColor} band={f.bandColor} />}
        {f.archetype === 'stepped' && <SteppedTower body={f.bodyColor} band={f.bandColor} />}
        {f.archetype === 'office' && <Office body={f.bodyColor} />}
        {f.archetype === 'apartment' && <Apartment body={f.bodyColor} />}
        {f.archetype === 'mall' && <Mall body={f.bodyColor} band={f.bandColor} />}
        {f.archetype === 'stadium' && <Stadium />}
        {f.archetype === 'suburb' && <SuburbHouses />}
        {f.archetype === 'park' && <SmallPark />}
        {f.archetype === 'bigpark' && <BigPark />}
      </group>
      {showFence && (
        <PlotFence
          cx={f.plotCx}
          cz={f.plotCz}
          halfX={f.halfX}
          halfZ={f.halfZ}
          gateSide={f.gateSide}
          band={f.bandColor}
        />
      )}
    </group>
  );
}

export default function FillerBuildings() {
  return (
    <group>
      {FILLERS.map((f, i) => (
        <FillerOne key={i} f={f} />
      ))}
    </group>
  );
}
