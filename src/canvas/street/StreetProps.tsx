import { useMemo } from 'react';
import { Instances, Instance } from '@react-three/drei';
import { STREET_LAYOUT } from './streetLayout';
import { SIDEWALK_W } from '../../data/street';

const LAMP_POLE_COLOR = '#1c1f25';
const LAMP_HEAD_COLOR = '#0e1117';
const LAMP_GLOW_COLOR = '#ffb24a';
const HYDRANT_COLOR = '#d62a2a';
const PLANTER_BOX_COLOR = '#7a6a52';
const PLANTER_LEAF_COLOR = '#3f8d4a';

interface CornerSpot {
  x: number;
  z: number;
  cornerSign: [1 | -1, 1 | -1];
}

function intersectionCorners(): CornerSpot[] {
  const out: CornerSpot[] = [];
  for (const it of STREET_LAYOUT.intersections) {
    const offX = it.widthZ / 2 + SIDEWALK_W * 0.55;
    const offZ = it.widthX / 2 + SIDEWALK_W * 0.55;
    for (const sx of [1, -1] as const) {
      for (const sz of [1, -1] as const) {
        out.push({
          x: it.x + sx * offX,
          z: it.z + sz * offZ,
          cornerSign: [sx, sz],
        });
      }
    }
  }
  return out;
}

export default function StreetProps() {
  const corners = useMemo(intersectionCorners, []);
  const lamps = corners;
  const hydrants = useMemo(
    () => corners.filter((_, i) => i % 7 === 0).slice(0, 24),
    [corners],
  );
  const planters = useMemo(
    () =>
      STREET_LAYOUT.intersections
        .filter((it) => it.isMain)
        .flatMap((it) => {
          const off = it.widthZ / 2 + SIDEWALK_W + 1.5;
          return [
            [it.x + off, it.z + off],
            [it.x - off, it.z + off],
            [it.x + off, it.z - off],
            [it.x - off, it.z - off],
          ] as Array<[number, number]>;
        }),
    [],
  );

  return (
    <group>
      <Instances limit={Math.max(1, lamps.length)}>
        <cylinderGeometry args={[0.08, 0.12, 4.0, 6]} />
        <meshStandardMaterial color={LAMP_POLE_COLOR} roughness={0.6} metalness={0.5} />
        {lamps.map((c, i) => (
          <Instance key={`lp-${i}`} position={[c.x, 2.0, c.z]} />
        ))}
      </Instances>

      <Instances limit={Math.max(1, lamps.length)}>
        <boxGeometry args={[0.5, 0.18, 0.4]} />
        <meshStandardMaterial color={LAMP_HEAD_COLOR} metalness={0.4} />
        {lamps.map((c, i) => (
          <Instance
            key={`lh-${i}`}
            position={[
              c.x + c.cornerSign[0] * 0.55,
              3.92,
              c.z + c.cornerSign[1] * 0.55,
            ]}
          />
        ))}
      </Instances>

      <Instances limit={Math.max(1, lamps.length)}>
        <boxGeometry args={[0.42, 0.08, 0.32]} />
        <meshBasicMaterial color={LAMP_GLOW_COLOR} toneMapped={false} />
        {lamps.map((c, i) => (
          <Instance
            key={`lg-${i}`}
            position={[
              c.x + c.cornerSign[0] * 0.55,
              3.78,
              c.z + c.cornerSign[1] * 0.55,
            ]}
          />
        ))}
      </Instances>

      <Instances limit={Math.max(1, hydrants.length)}>
        <cylinderGeometry args={[0.18, 0.22, 0.7, 8]} />
        <meshStandardMaterial color={HYDRANT_COLOR} roughness={0.7} />
        {hydrants.map((c, i) => (
          <Instance key={`hy-${i}`} position={[c.x, 0.35, c.z]} />
        ))}
      </Instances>

      <Instances limit={Math.max(1, planters.length)}>
        <boxGeometry args={[1.6, 0.7, 1.6]} />
        <meshStandardMaterial color={PLANTER_BOX_COLOR} roughness={0.95} />
        {planters.map((p, i) => (
          <Instance key={`pb-${i}`} position={[p[0], 0.35, p[1]]} />
        ))}
      </Instances>

      <Instances limit={Math.max(1, planters.length)}>
        <icosahedronGeometry args={[0.4, 0]} />
        <meshStandardMaterial color={PLANTER_LEAF_COLOR} roughness={1} />
        {planters.map((p, i) => (
          <Instance key={`pl-${i}`} position={[p[0], 1.0, p[1]]} />
        ))}
      </Instances>
    </group>
  );
}
