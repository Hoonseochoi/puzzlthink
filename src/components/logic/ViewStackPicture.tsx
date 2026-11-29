import { isoScene } from '@/lib/viewstackIso';

/** A still picture of a 시점 쌓기 build (server-safe SVG): the home tile, the guide and the replay demo. */
export default function ViewStackPicture({ n, height, build, theta = 35, phi = 30, floor = true, className = '' }: {
  n: number; height: number; build: ArrayLike<number>; theta?: number; phi?: number; floor?: boolean; className?: string;
}) {
  const scene = isoScene(n, height, build, theta, phi);
  const polys = floor ? scene.polys : scene.polys.filter((p) => p.cell >= 0 && p.stroke !== 'none'); // cubes only, no base plate or tiles
  return (
    <svg viewBox={`0 0 ${scene.width.toFixed(3)} ${scene.height.toFixed(3)}`} className={className} aria-hidden>
      {polys.map((p, k) => (
        <polygon key={k} points={p.pts.map((v) => v.toFixed(3)).join(' ')} fill={p.fill} fillOpacity={p.opacity}
          stroke={p.stroke === 'none' ? undefined : p.stroke} strokeWidth={p.glass ? 0.035 : 0.025} strokeLinejoin="round" />
      ))}
    </svg>
  );
}
