// 퍼즐띵크 큐브 profile icons (cb-*), same 100×100 stone box as the crowns: go stones with a cube trait, never medals.
//   cb-clear  a numbered cube solved: a cream stone hugging its solved cube (kept for good)
//   cb-king   1st place of the last three days: a midnight stone that turns like a cube, its top layer mid-turn over a
//             seam of gold light, a small cube spinning above it (lent for three days)
export const CB_TIERS = ['clear', 'king'] as const;
export type CbTier = (typeof CB_TIERS)[number];
export const isCbTier = (s: string): s is CbTier => (CB_TIERS as readonly string[]).includes(s);
export const cbNameKey = (tier: CbTier) => `cb_${tier}`;

const K = '#120f1c', CX = 50, CY = 57, R = 34;

/** A small cube seen from its corner, centre (x, y), edge s. */
function MiniCube({ x, y, s, top = '#fbf8ef', left = '#12a150', right = '#e0202f', edge = K, w = 1.8 }: { x: number; y: number; s: number; top?: string; left?: string; right?: string; edge?: string; w?: number }) {
  const h = s * 0.866, n = (v: number) => Math.round(v * 10) / 10;
  const line = (a: [number, number], b: [number, number], c: [number, number], d: [number, number]) => [1, 2].map((i) => {
    const k = i / 3, p = (u: [number, number], v: [number, number]) => `${n(x + u[0] + (v[0] - u[0]) * k)} ${n(y + u[1] + (v[1] - u[1]) * k)}`;
    return `M${p(a, b)} L${p(d, c)} M${p(a, d)} L${p(b, c)}`;
  }).join(' ');
  const T: [number, number] = [0, -s], RT: [number, number] = [h, -s / 2], C: [number, number] = [0, 0], LT: [number, number] = [-h, -s / 2], RB: [number, number] = [h, s / 2], B: [number, number] = [0, s], LB: [number, number] = [-h, s / 2];
  const face = (p: [number, number][], f: string) => <path d={`M${p.map(([a, b]) => `${n(x + a)} ${n(y + b)}`).join(' L')} Z`} fill={f} />;
  return (
    <g strokeLinejoin="round">
      {face([T, RT, C, LT], top)}{face([LT, C, B, LB], left)}{face([C, RT, RB, B], right)}
      <path d={`${line(T, RT, C, LT)} ${line(LT, C, B, LB)} ${line(C, RT, RB, B)}`} stroke={edge} strokeOpacity=".5" strokeWidth={w * 0.45} />
      <path d={`M${n(x)} ${n(y - s)} L${n(x + h)} ${n(y - s / 2)} V${n(y + s / 2)} L${n(x)} ${n(y + s)} L${n(x - h)} ${n(y + s / 2)} V${n(y - s / 2)} Z M${n(x - h)} ${n(y - s / 2)} L${n(x)} ${n(y)} L${n(x + h)} ${n(y - s / 2)} M${n(x)} ${n(y)} V${n(y + s)}`} fill="none" stroke={edge} strokeWidth={w} />
    </g>
  );
}

export function CbIconStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: CbTier }) {
  const king = tier === 'king';
  const [hi, mid, lo] = king ? ['#9fc4ff', '#1d3f86', '#060d24'] : ['#ffffff', '#f3ead6', '#b9a888'];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`cbi${id}`} cx="35%" cy="30%" r="78%"><stop offset="0%" stopColor={hi} /><stop offset="50%" stopColor={mid} /><stop offset="100%" stopColor={lo} /></radialGradient>
        {king && <>
          <linearGradient id={`cbg${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#ff9d1f" /><stop offset="50%" stopColor="#fff6c8" /><stop offset="100%" stopColor="#ff9d1f" /></linearGradient>
          <clipPath id={`cbt${id}`}><rect x="0" y="0" width="100" height="45.5" /></clipPath>
          <clipPath id={`cbb${id}`}><rect x="0" y="48.5" width="100" height="60" /></clipPath>
        </>}
      </defs>
      {king ? (
        <>
          <circle cx={CX} cy={CY} r={R + 9} fill="#ffd21a" opacity=".2" />
          <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.26)" />
          {/* gold light inside, seen through the seam between the layers */}
          <ellipse cx={CX + 1} cy="47" rx={R + 1.5} ry="4.6" fill={`url(#cbg${id})`} stroke={K} strokeWidth="1.6" />
          <g clipPath={`url(#cbb${id})`}>
            <circle cx={CX} cy={CY} r={R} fill={`url(#cbi${id})`} stroke={K} strokeWidth="2.2" />
            <path d="M18 72 Q50 82 82 72" fill="none" stroke="#ffd21a" strokeOpacity=".75" strokeWidth="1.8" /><path d="M39 78 V90 M61 78 V90" stroke="#ffd21a" strokeOpacity=".5" strokeWidth="1.6" />
          </g>
          <path d="M17.2 48.5 H82.8" stroke={K} strokeWidth="1.8" strokeLinecap="round" />
          {/* the top layer, a few degrees into its turn */}
          <g transform="rotate(-9 50 46) translate(2.4 -1.4)">
            <g clipPath={`url(#cbt${id})`}><circle cx={CX} cy={CY} r={R} fill={`url(#cbi${id})`} stroke={K} strokeWidth="2.2" /></g>
            <path d="M18.2 45.5 H81.8" stroke={K} strokeWidth="1.8" strokeLinecap="round" />
            <ellipse cx="38" cy="33.5" rx="9" ry="4" fill="#fff" opacity=".6" transform="rotate(-20 38 33.5)" />
          </g>
          <g fill="#fff6c8"><rect x="38.6" y="54" width="6.8" height="12" rx="3.4" /><rect x="54.6" y="54" width="6.8" height="12" rx="3.4" /></g>
          <g transform="rotate(12 53 14)"><MiniCube x={53} y={14} s={11.5} top="#ffd21a" left="#1668e8" right="#e0202f" /></g>
          <path d="M34 16 A20 9 0 0 1 40 9 M72 12 A20 9 0 0 1 73 21" fill="none" stroke="#ffd21a" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.26)" />
          <circle cx={CX} cy={CY} r={R} fill={`url(#cbi${id})`} stroke={K} strokeWidth="2.2" />
          <ellipse cx="37" cy="36" rx="11" ry="5" fill="#fff" opacity=".9" transform="rotate(-28 37 36)" />
          <g stroke="#1b2436" strokeWidth="3.6" strokeLinecap="round" fill="none"><path d="M35.5 48 q4.4 -5.6 8.8 0" /><path d="M55.7 48 q4.4 -5.6 8.8 0" /></g>
          <g fill="#ff8f8f" opacity=".55"><ellipse cx="32" cy="54" rx="4" ry="2.4" /><ellipse cx="68" cy="54" rx="4" ry="2.4" /></g>
          <MiniCube x={50} y={77} s={19} w={2.2} />
          {/* hands on the cube */}
          <g fill="#fffaf0" stroke={K} strokeWidth="2"><circle cx="31" cy="79" r="6" /><circle cx="69" cy="79" r="6" /></g>
        </>
      )}
    </svg>
  );
}
