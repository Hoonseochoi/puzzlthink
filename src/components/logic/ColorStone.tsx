// The coloured PUZZLTHINK stone used by 컬러 잇기 (board, home art and guide pictures). Plain module: safe in server pages.

/** Pair colours: the PUZZLTHINK stone palette (eye colour picked for contrast). */
export const LINK_COLORS = [
  { fill: '#ff5b45', hi: '#ff9a8a', lo: '#b8291a', eye: '#ffffff' },
  { fill: '#3f8cff', hi: '#9cc2ff', lo: '#1b56b8', eye: '#ffffff' },
  { fill: '#ffd23f', hi: '#fff0a0', lo: '#c99a08', eye: '#2a2000' },
  { fill: '#3fcf6a', hi: '#a8f0b4', lo: '#1c8a3d', eye: '#ffffff' },
  { fill: '#8b5cf6', hi: '#c3a8ff', lo: '#5530b0', eye: '#ffffff' },
  { fill: '#ff8a2b', hi: '#ffc58a', lo: '#b9560c', eye: '#ffffff' },
  { fill: '#f05aa8', hi: '#ff9fcf', lo: '#a82a6b', eye: '#ffffff' },
];

/** More than seven pairs (지역대전's big boards): 24 colours, told apart by the letter on each stone as well. */
const HUES = [4, 214, 46, 140, 268, 26, 326, 184, 84, 236, 350, 160, 300, 200, 62, 116, 14, 252, 36, 172, 336, 100, 284, 226];
export const WIDE_COLORS = HUES.map((h, i) => {
  const deep = i >= 12, light = (h > 40 && h < 95) || h === 116; // the second dozen is darker, so near hues differ in depth too
  const l = (light ? 56 : 58) - (deep ? 18 : 0);
  return { fill: `hsl(${h} ${deep ? 62 : 84}% ${l}%)`, hi: `hsl(${h} 90% ${l + 20}%)`, lo: `hsl(${h} 70% ${l - 22}%)`, eye: light && !deep ? '#2a2000' : '#ffffff' };
});
/** The letter on pair k's stones (1 = A). */
export const pairLetter = (k: number) => String.fromCharCode(64 + k);

export type StoneColor = { fill: string; hi: string; lo: string; eye: string };

/**
 * A coloured PUZZLTHINK stone with eyes (^ ^ when happy, slanted inside a red ring when worried).
 * `color` overrides the 컬러 잇기 palette; `label` (컬러 링크's A–N) sits under smaller eyes.
 */
export function ColorStone({ id, k, cx, cy, r, mood, color, label }: {
  id: string; k: number; cx: number; cy: number; r: number; mood: 'idle' | 'happy' | 'worried'; color?: StoneColor; label?: string;
}) {
  const c = color ?? LINK_COLORS[(k - 1) % LINK_COLORS.length];
  const small = !!label;
  const ew = r * (small ? 0.13 : 0.2), eh = r * (small ? 0.24 : 0.38), ex = r * (small ? 0.24 : 0.3), ey = cy - r * (small ? 0.48 : 0.12);
  return (
    <g>
      <defs><radialGradient id={`${id}-${k}`} cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor={c.hi} /><stop offset="55%" stopColor={c.fill} /><stop offset="100%" stopColor={c.lo} /></radialGradient></defs>
      {mood === 'worried' && <circle cx={cx} cy={cy} r={r * 1.22} fill="none" stroke="#ff4d5e" strokeWidth={r * 0.14} />}
      <circle cx={cx} cy={cy + r * 0.08} r={r} fill="rgba(40,24,10,.18)" />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-${k})`} stroke={c.lo} strokeWidth={r * 0.05} />
      {mood === 'happy' ? (
        <g fill="none" stroke={c.eye} strokeWidth={r * 0.13} strokeLinecap="round">
          <path d={`M${cx - ex - ew * 0.9} ${ey + eh * 0.15} Q${cx - ex} ${ey - eh * 0.55} ${cx - ex + ew * 0.9} ${ey + eh * 0.15}`} />
          <path d={`M${cx + ex - ew * 0.9} ${ey + eh * 0.15} Q${cx + ex} ${ey - eh * 0.55} ${cx + ex + ew * 0.9} ${ey + eh * 0.15}`} />
        </g>
      ) : (
        <g fill={c.eye}>
          <rect x={cx - ex - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={ew / 2} transform={mood === 'worried' ? `rotate(25 ${cx - ex} ${ey})` : undefined} />
          <rect x={cx + ex - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={ew / 2} transform={mood === 'worried' ? `rotate(-25 ${cx + ex} ${ey})` : undefined} />
        </g>
      )}
      {label && <text x={cx} y={cy + r * 0.5} textAnchor="middle" fontSize={r * 1.02} fontWeight={900} fill={c.eye} stroke={c.lo} strokeWidth={r * 0.05} paintOrder="stroke" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>{label}</text>}
      <ellipse cx={cx - r * 0.42} cy={cy - r * 0.5} rx={r * 0.18} ry={r * 0.1} fill="#ffffff" opacity={0.5} transform={`rotate(-35 ${cx - r * 0.42} ${cy - r * 0.5})`} />
    </g>
  );
}
