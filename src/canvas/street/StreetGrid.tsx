import { useMemo } from 'react';
import { Instances, Instance } from '@react-three/drei';
import { STREET_LAYOUT } from './streetLayout';
import { SIDEWALK_W } from '../../data/street';

const ASPHALT_COLOR = '#1d1f25';
const SIDEWALK_COLOR = '#c2c5cc';
const CURB_COLOR = '#0d1018';
const DASH_COLOR = '#f5c842';
const CROSSWALK_COLOR = '#eef1f7';

const Y_ASPHALT = 0.012;
const Y_SIDEWALK = 0.02;
const Y_CURB = 0.022;
const Y_DASH = 0.014;
const Y_CROSSWALK = 0.015;

interface RoadPlane {
  pos: [number, number, number];
  size: [number, number];
}

interface DashInst {
  pos: [number, number, number];
  scale: [number, number];
}

interface CrosswalkInst {
  pos: [number, number, number];
  rotY: number;
}

function buildAsphaltPlanes(): RoadPlane[] {
  const out: RoadPlane[] = [];
  for (const r of STREET_LAYOUT.roads) {
    if (r.axis === 'x') {
      out.push({ pos: [0, Y_ASPHALT, r.lineCoord], size: [r.length, r.width] });
    } else {
      out.push({ pos: [r.lineCoord, Y_ASPHALT, 0], size: [r.width, r.length] });
    }
  }
  return out;
}

function buildSidewalkPlanes(): RoadPlane[] {
  const out: RoadPlane[] = [];
  for (const r of STREET_LAYOUT.roads) {
    if (r.axis === 'x') {
      out.push({
        pos: [0, Y_SIDEWALK, r.lineCoord + r.width / 2 + SIDEWALK_W / 2],
        size: [r.length, SIDEWALK_W],
      });
      out.push({
        pos: [0, Y_SIDEWALK, r.lineCoord - r.width / 2 - SIDEWALK_W / 2],
        size: [r.length, SIDEWALK_W],
      });
    } else {
      out.push({
        pos: [r.lineCoord + r.width / 2 + SIDEWALK_W / 2, Y_SIDEWALK, 0],
        size: [SIDEWALK_W, r.length],
      });
      out.push({
        pos: [r.lineCoord - r.width / 2 - SIDEWALK_W / 2, Y_SIDEWALK, 0],
        size: [SIDEWALK_W, r.length],
      });
    }
  }
  return out;
}

function buildCurbPlanes(): RoadPlane[] {
  const CURB_T = 0.1;
  const out: RoadPlane[] = [];
  for (const r of STREET_LAYOUT.roads) {
    if (r.axis === 'x') {
      out.push({ pos: [0, Y_CURB, r.lineCoord + r.width / 2], size: [r.length, CURB_T] });
      out.push({ pos: [0, Y_CURB, r.lineCoord - r.width / 2], size: [r.length, CURB_T] });
    } else {
      out.push({ pos: [r.lineCoord + r.width / 2, Y_CURB, 0], size: [CURB_T, r.length] });
      out.push({ pos: [r.lineCoord - r.width / 2, Y_CURB, 0], size: [CURB_T, r.length] });
    }
  }
  return out;
}

function buildDashInstances(): DashInst[] {
  const DASH_LEN = 1.6;
  const DASH_GAP = 1.4;
  const STEP = DASH_LEN + DASH_GAP;
  const INTERSECTION_GAP = 7;
  const out: DashInst[] = [];
  const lineCoords = Array.from(
    new Set(STREET_LAYOUT.roads.map((r) => r.lineCoord)),
  );

  for (const r of STREET_LAYOUT.roads) {
    if (!r.isAvenue) continue;
    const half = r.length / 2;
    for (let t = -half + STEP / 2; t <= half - STEP / 2; t += STEP) {
      let near = false;
      for (const lc of lineCoords) {
        if (Math.abs(t - lc) < INTERSECTION_GAP) {
          near = true;
          break;
        }
      }
      if (near) continue;
      if (r.axis === 'x') {
        out.push({ pos: [t, Y_DASH, r.lineCoord], scale: [DASH_LEN, 0.18] });
      } else {
        out.push({ pos: [r.lineCoord, Y_DASH, t], scale: [0.18, DASH_LEN] });
      }
    }
  }
  return out;
}

function buildCrosswalkInstances(): CrosswalkInst[] {
  const STRIPES = 6;
  const STRIPE_W = 0.55;
  const STRIPE_GAP = 0.4;
  const TOTAL = STRIPES * STRIPE_W + (STRIPES - 1) * STRIPE_GAP;
  const out: CrosswalkInst[] = [];
  for (const it of STREET_LAYOUT.intersections) {
    const arms: Array<{ ax: 'x' | 'z'; sign: 1 | -1 }> = [
      { ax: 'x', sign: 1 },
      { ax: 'x', sign: -1 },
      { ax: 'z', sign: 1 },
      { ax: 'z', sign: -1 },
    ];
    for (const arm of arms) {
      const offset = (arm.ax === 'x' ? it.widthX : it.widthZ) / 2 + 1.2;
      const baseX = arm.ax === 'z' ? it.x + arm.sign * offset : it.x;
      const baseZ = arm.ax === 'x' ? it.z + arm.sign * offset : it.z;
      for (let s = 0; s < STRIPES; s++) {
        const o = -TOTAL / 2 + s * (STRIPE_W + STRIPE_GAP) + STRIPE_W / 2;
        const px = arm.ax === 'x' ? baseX + o : baseX;
        const pz = arm.ax === 'z' ? baseZ + o : baseZ;
        out.push({
          pos: [px, Y_CROSSWALK, pz],
          rotY: arm.ax === 'x' ? 0 : Math.PI / 2,
        });
      }
    }
  }
  return out;
}

export default function StreetGrid() {
  const asphalt = useMemo(buildAsphaltPlanes, []);
  const sidewalks = useMemo(buildSidewalkPlanes, []);
  const curbs = useMemo(buildCurbPlanes, []);
  const dashes = useMemo(buildDashInstances, []);
  const crosswalks = useMemo(buildCrosswalkInstances, []);

  return (
    <group>
      {asphalt.map((p, i) => (
        <mesh
          key={`a-${i}`}
          position={p.pos}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={p.size} />
          <meshStandardMaterial color={ASPHALT_COLOR} roughness={0.95} metalness={0.05} />
        </mesh>
      ))}

      {sidewalks.map((p, i) => (
        <mesh
          key={`s-${i}`}
          position={p.pos}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={p.size} />
          <meshStandardMaterial color={SIDEWALK_COLOR} roughness={1} />
        </mesh>
      ))}

      {curbs.map((p, i) => (
        <mesh key={`c-${i}`} position={p.pos} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={p.size} />
          <meshBasicMaterial color={CURB_COLOR} toneMapped={false} />
        </mesh>
      ))}

      <Instances limit={Math.max(1, dashes.length)}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={DASH_COLOR} toneMapped={false} />
        {dashes.map((d, i) => (
          <Instance
            key={`d-${i}`}
            position={d.pos}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[d.scale[0], d.scale[1], 1]}
          />
        ))}
      </Instances>

      <Instances limit={Math.max(1, crosswalks.length)}>
        <planeGeometry args={[0.55, 4.5]} />
        <meshBasicMaterial color={CROSSWALK_COLOR} toneMapped={false} />
        {crosswalks.map((c, i) => (
          <Instance
            key={`x-${i}`}
            position={c.pos}
            rotation={[-Math.PI / 2, 0, c.rotY]}
          />
        ))}
      </Instances>
    </group>
  );
}
