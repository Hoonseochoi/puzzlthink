// The parts every puzzle board uses to lay the answer over my work after a room match (src/lib/answerCheck.ts), in board
// units (one cell = 1). Wrong places are never told by colour alone: a wrong line is dashed with an ✕ badge, a wrong
// cell has a box round it with what I had put there in its corner; places I had not done yet get a dashed ring.
import { STONE_TONES } from './StoneFace';

export const ANSWER_WRONG = '#e5484d';
/** The answer's road under my lines: 슬리더링크's green (blue on the Christmas board, whose lines are green), by board skin. */
export const ANSWER_TRACK: Record<string, string> = { classic: '#2fb47c', wood: '#1c8a4d', night: '#2fd08a', galaxy: '#2fd08a', xmas: '#4fa8e8' };
/** My right lines on the boards whose own line is red or orange: next to the red wrong ones they turn green. */
export const ANSWER_MINE = '#14603f';
/** A stone or number I had not placed yet: a little see-through, inside a dashed ring. */
export const LEFT_OPACITY = 0.62;
export const LEFT_DASH = '0.13 0.09';

type Line = readonly [number, number, number, number];

/** The answer drawing itself along its road, once, as it appears (all at once under reduced motion). `solid`: on its own, with none of my lines on it. */
export function AnswerTrack({ ranks, line, color, width, solid = false }: { ranks: ReadonlyMap<number, number>; line: (e: number) => Line; color: string | ((e: number) => string); width: number; solid?: boolean }) {
  const step = Math.min(60, 1500 / Math.max(1, ...ranks.values()));
  return (
    <g opacity={solid ? 1 : 0.45} pointerEvents="none" data-answer="track">
      {[...ranks].map(([e, k]) => {
        const [x1, y1, x2, y2] = line(e);
        return <line key={e} className="ans-draw" style={{ animationDelay: `${Math.round(k * step)}ms` }} x1={x1} y1={y1} x2={x2} y2={y2} stroke={typeof color === 'string' ? color : color(e)} strokeWidth={width} strokeLinecap="round" />;
      })}
    </g>
  );
}

const cross = (x: number, y: number, s: number) => `M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}`;

/** A line of mine the answer does not have: dashed red on a light casing, with an ✕ badge in the middle. */
export function WrongLine({ line: [x1, y1, x2, y2], width, color = ANSWER_WRONG }: { line: Line; width: number; color?: string }) {
  const x = (x1 + x2) / 2, y = (y1 + y2) / 2, r = Math.max(0.13, width * 0.8);
  return (
    <g pointerEvents="none" data-answer="wrong">
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ffffff" strokeOpacity={0.85} strokeWidth={width + 0.06} strokeLinecap="round" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeDasharray="0.15 0.1" />
      <circle cx={x} cy={y} r={r} fill={color} stroke="#ffffff" strokeWidth={0.035} />
      <path d={cross(x, y, r * 0.4)} stroke="#ffffff" strokeWidth={0.045} strokeLinecap="round" />
    </g>
  );
}

/** An ✕ of mine on a line the answer has: my ✕ in red, in a ring. */
export function WrongCross({ x, y, color = ANSWER_WRONG }: { x: number; y: number; color?: string }) {
  return (
    <g pointerEvents="none" data-answer="wrong">
      <circle cx={x} cy={y} r={0.16} fill="#ffffff" stroke={color} strokeWidth={0.04} />
      <path d={cross(x, y, 0.075)} stroke={color} strokeWidth={0.05} strokeLinecap="round" />
    </g>
  );
}

/** What I had put in a wrong cell: a number, my ✕, a dot or ring, or a stone. */
export type WrongMark = number | 'x' | 'dot' | 'ring' | 'black' | 'white';

/** A wrong cell: a red box on the cell whose top left corner is (x, y), and (`was`) what I had put there in its corner. */
export function WrongCell({ x, y, was }: { x: number; y: number; was?: WrongMark }) {
  const cx = x + 0.81, cy = y + 0.19;
  return (
    <g pointerEvents="none" data-answer="wrong">
      <rect x={x + 0.055} y={y + 0.055} width={0.89} height={0.89} rx={0.13} fill={ANSWER_WRONG} fillOpacity={0.14} stroke="#ffffff" strokeOpacity={0.8} strokeWidth={0.11} />
      <rect x={x + 0.055} y={y + 0.055} width={0.89} height={0.89} rx={0.13} fill="none" stroke={ANSWER_WRONG} strokeWidth={0.07} />
      {was !== undefined && <>
        <circle cx={cx} cy={cy} r={0.19} fill={was === 'black' ? '#22242b' : was === 'white' ? '#ffffff' : ANSWER_WRONG} stroke={was === 'black' || was === 'white' ? ANSWER_WRONG : '#ffffff'} strokeWidth={was === 'black' || was === 'white' ? 0.06 : 0.035} />
        {typeof was === 'number' && <>
          <text x={cx} y={cy + 0.1} textAnchor="middle" fontSize={0.28} fontWeight={900} fill="#ffffff" fontFamily="ui-rounded, system-ui, sans-serif">{was}</text>
          <path d={`M${cx - 0.12} ${cy + 0.1}L${cx + 0.12} ${cy - 0.1}`} stroke="#ffffff" strokeWidth={0.035} strokeLinecap="round" />
        </>}
        {was === 'x' && <path d={cross(cx, cy, 0.075)} stroke="#ffffff" strokeWidth={0.055} strokeLinecap="round" />}
        {was === 'dot' && <circle cx={cx} cy={cy} r={0.07} fill="#ffffff" />}
        {was === 'ring' && <circle cx={cx} cy={cy} r={0.09} fill="none" stroke="#ffffff" strokeWidth={0.045} />}
      </>}
    </g>
  );
}

/** The dashed ring round a place I had not done yet. */
export function LeftRing({ cx, cy, r, color }: { cx: number; cy: number; r: number; color: string }) {
  return <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={0.06} strokeDasharray={LEFT_DASH} pointerEvents="none" data-answer="left" />;
}

/** A stone of mine where the answer has none, seen through (it goes under its WrongCell box). */
export function GhostStone({ cx, cy, r, kind, prefix }: { cx: number; cy: number; r: number; kind: 'black' | 'white'; prefix: string }) {
  return <circle cx={cx} cy={cy} r={r} fill={`url(#${prefix}-${kind})`} stroke={STONE_TONES[kind].rim} strokeWidth={r * 0.06} opacity={0.6} pointerEvents="none" />;
}
