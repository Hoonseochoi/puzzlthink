import type { FaceMood } from '@/lib/blockFaces';
import { isoScene } from '@/lib/blockstackIso';
import BlockFace from './BlockFace';

/** A still picture of a 블록쌓기 build (server-safe SVG): the home tile, the guide and the replay demo. */
export default function BlockStackPicture({ n, height, build, theta = 35, phi = 30, floor = true, mood = 'idle', className = '' }: {
  n: number; height: number; build: ArrayLike<number>; theta?: number; phi?: number; floor?: boolean; mood?: FaceMood; className?: string;
}) {
  const scene = isoScene(n, height, build, theta, phi);
  const polys = floor ? scene.polys : scene.polys.filter((p) => p.cell >= 0 && p.stroke !== 'none'); // cubes only, no base plate or tiles
  return (
    <svg viewBox={`0 0 ${scene.width.toFixed(3)} ${scene.height.toFixed(3)}`} className={className} aria-hidden>
      {polys.map((p, k) => (
        <g key={k}>
          <polygon points={p.pts.map((v) => v.toFixed(3)).join(' ')} fill={p.fill} fillOpacity={p.opacity}
            stroke={p.stroke === 'none' ? undefined : p.stroke} strokeWidth={p.glass ? 0.035 : 0.025} strokeLinejoin="round" />
          {p.face && <g transform={`matrix(${[p.pts[4] - p.pts[6], p.pts[5] - p.pts[7], p.pts[0] - p.pts[6], p.pts[1] - p.pts[7], p.pts[6], p.pts[7]].map((v) => v.toFixed(3)).join(' ')})`}><BlockFace v={p.face} mood={mood} /></g>}
        </g>
      ))}
    </svg>
  );
}
