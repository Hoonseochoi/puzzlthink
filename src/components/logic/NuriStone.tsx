import { STONE_TONES } from './StoneFace';

/** 누리카베's ring colour for a finished island (also the game's accent). */
export const NURI_GREEN = '#8fe05a';

/** A numbered island: a white PUZZLTHINK stone with the number on its belly and two small eyes above it. */
/** `ring`: the happy ring's colour (누리카베 green by default; 히토리 uses its orchid). `ink`: the number's colour when not worried. `r`: the stone's radius in cells (켄켄 uses a smaller one under its cage labels). */
export function NumberStone({ prefix, cx, cy, value, mood, ring = NURI_GREEN, ink = '#22301c', r = 0.4 }: { prefix: string; cx: number; cy: number; value: number; mood: 'idle' | 'happy' | 'worried'; ring?: string; ink?: string; r?: number }) {
  const tone = STONE_TONES.white;
  const ex = r * 0.3, ey = cy - r * 0.56, ew = r * 0.12, eh = r * 0.2;
  return (
    <g pointerEvents="none">
      {mood === 'worried' && <circle cx={cx} cy={cy} r={r * 1.16} fill="none" stroke="#ff4d5e" strokeWidth={0.055 * (r / 0.4)} opacity={0.9} />}
      {mood === 'happy' && <circle cx={cx} cy={cy} r={r * 1.14} fill="none" stroke={ring} strokeWidth={0.05 * (r / 0.4)} opacity={0.95} />}
      <circle cx={cx} cy={cy + r * 0.08} r={r} fill="rgba(20,30,10,.18)" />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${prefix}-white)`} stroke={tone.rim} strokeWidth={r * 0.05} />
      {mood === 'happy' ? (
        <g fill="none" stroke={tone.eye} strokeWidth={0.035 * (r / 0.4)} strokeLinecap="round">
          <path d={`M${cx - ex - ew} ${ey + eh * 0.2} Q${cx - ex} ${ey - eh * 0.6} ${cx - ex + ew} ${ey + eh * 0.2}`} />
          <path d={`M${cx + ex - ew} ${ey + eh * 0.2} Q${cx + ex} ${ey - eh * 0.6} ${cx + ex + ew} ${ey + eh * 0.2}`} />
        </g>
      ) : (
        <g fill={tone.eye}>
          <rect x={cx - ex - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={ew / 2} transform={mood === 'worried' ? `rotate(25 ${cx - ex} ${ey})` : undefined} />
          <rect x={cx + ex - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={ew / 2} transform={mood === 'worried' ? `rotate(-25 ${cx + ex} ${ey})` : undefined} />
        </g>
      )}
      <text x={cx} y={cy + r * 0.62} textAnchor="middle" fontSize={(value >= 10 ? 0.32 : 0.4) * (r / 0.4)} fontWeight={900} fill={mood === 'worried' ? '#d93848' : ink} fontFamily="ui-rounded, system-ui, sans-serif">{value}</text>
      <ellipse cx={cx - r * 0.64} cy={cy - r * 0.22} rx={r * 0.14} ry={r * 0.08} fill="#ffffff" opacity={0.9} transform={`rotate(-55 ${cx - r * 0.64} ${cy - r * 0.22})`} />
    </g>
  );
}
