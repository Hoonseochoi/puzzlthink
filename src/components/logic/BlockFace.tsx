import { FACE_INK, type FaceMood, faceParts } from '@/lib/blockFaces';

const path = (pts: [number, number][], close = false) => `${pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(3)} ${y.toFixed(3)}`).join('')}${close ? 'Z' : ''}`;

/**
 * A block character's face (server-safe SVG group) in the box (x, y, size). `detail` false draws only the eyes,
 * for the small cells of the view strip. `className` lets the board animate blinks and squishes.
 */
export default function BlockFace({ v, mood = 'idle', x = 0, y = 0, size = 1, detail = true, className }: {
  v: number; mood?: FaceMood; x?: number; y?: number; size?: number; detail?: boolean; className?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} className={className}>
      {faceParts(v, mood, detail).map((p, i) => (p.k === 'dot'
        ? <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={p.fill} />
        : p.k === 'fill'
          ? <path key={i} d={path(p.pts, true)} fill={p.fill} />
          : <path key={i} d={path(p.pts)} fill="none" stroke={FACE_INK} strokeWidth={p.w} strokeLinecap="round" strokeLinejoin="round" />))}
    </g>
  );
}
