// The painted backdrops of /shows, one per show: a corridor of arches lit from the far door, an art-deco sunburst on
// green baize, and a two-tower poster. Our own drawings (no set, poster or still is copied). Every scene is 1200 × 420,
// symmetric and cut from the middle ("slice"): a narrow door shows only its heart, a wide header its wings too.
import type { WorldId } from './worlds';

type P = { uid: string; className?: string };
const r1 = (n: number) => Math.round(n * 10) / 10;

function DevilScene({ uid, className }: P) {
  const W = 480, H = 420, floor = 330;
  // arches from the mouth of the corridor to the far door
  const arches = Array.from({ length: 8 }, (_, i) => {
    const k = Math.pow(0.735, i), w = 470 * k, top = floor - 400 * k + 34 * (1 - k), base = floor + 90 * k;
    return { w, top, base, i };
  });
  const arch = (w: number, top: number, base: number) => {
    const l = W / 2 - w / 2, r = W / 2 + w / 2, s = top + w * 0.52;
    return `M${r1(l)} ${r1(base)}V${r1(s)}C${r1(l)} ${r1(top + w * 0.16)} ${r1(W / 2 - w * 0.2)} ${r1(top + w * 0.04)} ${W / 2} ${r1(top - w * 0.06)}C${r1(W / 2 + w * 0.2)} ${r1(top + w * 0.04)} ${r1(r)} ${r1(top + w * 0.16)} ${r1(r)} ${r1(s)}V${r1(base)}Z`;
  };
  const last = arches[7];
  return (
    <svg viewBox={`${W / 2 - 600} 0 1200 ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id={`${uid}-d`} cx=".5" cy=".62" r=".6"><stop offset="0" stopColor="#ffd9a0" /><stop offset=".35" stopColor="#ff6a3a" /><stop offset="1" stopColor="#c01426" /></radialGradient>
        <radialGradient id={`${uid}-gl`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ff4a30" stopOpacity=".75" /><stop offset=".5" stopColor="#e01a2e" stopOpacity=".28" /><stop offset="1" stopColor="#e01a2e" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${uid}-f`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff5a34" stopOpacity=".75" /><stop offset="1" stopColor="#5a0814" stopOpacity="0" /></linearGradient>
      </defs>
      <rect x={W / 2 - 600} width="1200" height={H} fill="#160508" />
      {/* the wings: barred cells along the corridor's walls */}
      {[330, 500].flatMap((d) => [-1, 1].map((k) => { const x = W / 2 + d * k; return (
        <g key={x}>
          <path d={`M${x - 58} 344V176C${x - 58} 120 ${x - 20} 104 ${x} 92c20 12 58 28 58 84V344Z`} fill="#070203" stroke="#ff4a38" strokeOpacity=".38" strokeWidth="3" />
          {[-36, -18, 0, 18, 36].map((b) => <path key={b} d={`M${x + b} ${112 + Math.abs(b) * 0.7}V344`} stroke="#5d1a20" strokeWidth="5" />)}
          <path d={`M${x - 58} 214H${x + 58}`} stroke="#5d1a20" strokeWidth="6" />
          <rect x={x - 7} y="236" width="5" height="13" rx="2.5" fill="#ff5a3c" opacity=".85" transform={`rotate(-14 ${x - 4} 242)`} /><rect x={x + 9} y="236" width="5" height="13" rx="2.5" fill="#ff5a3c" opacity=".85" transform={`rotate(14 ${x + 11} 242)`} />
        </g>); }))}
      {arches.map(({ w, top, base, i }) => (
        <path key={i} d={arch(w, top, base)} fill={i % 2 ? '#1a0609' : '#2b090f'} stroke="#ff4a38" strokeOpacity={r1(0.16 + i * 0.09)} strokeWidth={r1(2.6 - i * 0.2)} />
      ))}
      <path d={arch(last.w * 0.72, last.top + 9, last.base)} fill={`url(#${uid}-d)`} />
      <ellipse cx={W / 2} cy="268" rx="210" ry="170" fill={`url(#${uid}-gl)`} className="sh-pulse" />
      {/* the light on the floor, and the floor's joints */}
      <path d={`M${W / 2 - 16} ${last.base}H${W / 2 + 16}L${W / 2 + 128} ${H}H${W / 2 - 128}Z`} fill={`url(#${uid}-f)`} />
      {[-560, -380, -210, -120, -50, 50, 120, 210, 380, 560].map((x) => <path key={x} d={`M${W / 2 + x * 0.13} ${last.base}L${W / 2 + x * 1.5} ${H}`} stroke="#ff4a38" strokeOpacity=".22" strokeWidth="1.2" />)}
      {[348, 362, 384, 412].map((y) => <path key={y} d={`M${W / 2 - 600} ${y}h1200`} stroke="#ff4a38" strokeOpacity=".13" strokeWidth="1.2" />)}
      {/* candles down both walls */}
      {[[92, 262, 1.15], [144, 262, 0.8], [174, 266, 0.55], [-168, 268, 1]].flatMap(([x, y, s]) => [x, W - x].map((cx) => (
        <g key={`${cx}`} transform={`translate(${cx} ${y}) scale(${s})`}>
          <circle r="22" fill="#ff8a3a" opacity=".16" />
          <rect x="-4.5" y="6" width="9" height="26" rx="2" fill="#e9c9a8" /><rect x="-4.5" y="6" width="4" height="26" rx="2" fill="#a2705a" opacity=".6" />
          <path className="sh-flame" d="M0-13C6-4 6 0 5 3a5 5 0 0 1-10 0C-6 0-4-5 0-13Z" fill="#ffc25a" />
          <path d="M-11 32h22l-4 7H-7Z" fill="#7a1a20" />
        </g>
      )))}
    </svg>
  );
}

function GeniusScene({ uid, className }: P) {
  const W = 480, H = 420, cx = W / 2, cy = 292;
  const rays = Array.from({ length: 33 }, (_, i) => Math.PI + (Math.PI * i) / 32);
  const pt = (a: number, d: number) => `${r1(cx + Math.cos(a) * d)} ${r1(cy + Math.sin(a) * d)}`;
  return (
    <svg viewBox={`${W / 2 - 600} 0 1200 ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={`${uid}-br`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9ad" /><stop offset=".5" stopColor="#cf9f48" /><stop offset="1" stopColor="#7c591d" /></linearGradient>
        <radialGradient id={`${uid}-bg`} cx=".5" cy=".66" r=".8"><stop offset="0" stopColor="#1f6a4c" /><stop offset=".5" stopColor="#0f3c2b" /><stop offset="1" stopColor="#061a13" /></radialGradient>
        <radialGradient id={`${uid}-gl`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffe7a8" stopOpacity=".5" /><stop offset="1" stopColor="#ffe7a8" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5c78" /><stop offset="1" stopColor="#7d0a26" /></linearGradient>
      </defs>
      <rect x={cx - 600} width="1200" height={H} fill={`url(#${uid}-bg)`} />
      {/* the fan */}
      {rays.slice(0, -1).map((a, i) => i % 2 === 0 && <path key={i} d={`M${pt(a, 96)}L${pt(a, 760)}L${pt(rays[i + 1], 760)}L${pt(rays[i + 1], 96)}Z`} fill="#d9ac52" opacity=".11" />)}
      {rays.map((a, i) => <path key={i} d={`M${pt(a, i % 4 === 0 ? 100 : 128)}L${pt(a, i % 4 === 0 ? 236 : 196)}`} stroke={`url(#${uid}-br)`} strokeWidth={i % 4 === 0 ? 3 : 1.4} strokeLinecap="round" opacity={i % 4 === 0 ? 0.95 : 0.55} />)}
      {[92, 100, 252, 260, 470, 478].map((d, i) => <path key={d} d={`M${cx - d} ${cy}A${d} ${d} 0 0 1 ${cx + d} ${cy}`} fill="none" stroke={`url(#${uid}-br)`} strokeWidth={i % 2 ? 1.2 : 3.2} opacity=".9" />)}
      <ellipse cx={cx} cy={cy - 30} rx="150" ry="130" fill={`url(#${uid}-gl)`} className="sh-pulse" />
      {/* garnets set on the fan's rim */}
      {[4, 8, 12, 16, 20, 24, 28].map((i) => { const [x, y] = pt(rays[i], 256).split(' ').map(Number); return (
        <g key={i} transform={`translate(${x} ${y}) scale(.62)`}><path d="M-20-6-11-17H11L20-6 0 19Z" fill={`url(#${uid}-g)`} stroke="#ffe9ad" strokeWidth="2.6" strokeLinejoin="round" /><path d="M-11-17-7-6 0-17 7-6 11-17Z" fill="#ffc2cd" opacity=".55" /></g>); })}
      {/* the table: a stepped brass edge and green baize */}
      <rect x={cx - 600} y={cy} width="1200" height={H - cy} fill="#0a2a1e" />
      <rect x={cx - 600} y={cy} width="1200" height="5" fill={`url(#${uid}-br)`} /><rect x={cx - 600} y={cy + 10} width="1200" height="1.6" fill="#d9ac52" opacity=".7" />
      {Array.from({ length: 31 }, (_, i) => <path key={i} d={`M${i * 40 - 360} ${cy + 22}l20 26-20 26-20-26Z`} fill="none" stroke="#d9ac52" strokeOpacity=".26" strokeWidth="1.3" />)}
      {Array.from({ length: 31 }, (_, i) => <path key={i} d={`M${i * 40 - 380} ${cy + 48}l20 26-20 26-20-26Z`} fill="none" stroke="#d9ac52" strokeOpacity=".16" strokeWidth="1.3" />)}
      {/* tile stacks, black against white */}
      {[[78, '#121a17', '#3f4a45'], [402, '#f3ead4', '#c4ae83'], [-62, '#f3ead4', '#c4ae83'], [-118, '#121a17', '#3f4a45'], [542, '#121a17', '#3f4a45'], [598, '#f3ead4', '#c4ae83']].map(([x, f, e]) => (
        <g key={x as number} transform={`translate(${x} ${cy + 8})`}>
          {Array.from({ length: x === -118 || x === 598 ? 3 : 5 }, (_, i) => <rect key={i} x={-23 + (i % 2) * 3} y={-14 - i * 12} width="46" height="12.5" rx="3" fill={f as string} stroke={e as string} strokeWidth="1.6" />)}
        </g>
      ))}
    </svg>
  );
}

function SocietyScene({ uid, className }: P) {
  const W = 480, H = 420, g = 330, ink = '#16130f';
  const tower = (x: number, dir: 1 | -1, main: string, dark: string, light: string) => (
    <g transform={`translate(${x} 0) scale(${dir} 1)`}>
      <path d={`M-58 ${g}V150l58-34 46 30V${g}Z`} fill={main} stroke={ink} strokeWidth="5" strokeLinejoin="round" />
      <path d={`M0 116l46 30V${g}H0Z`} fill={dark} stroke={ink} strokeWidth="5" strokeLinejoin="round" />
      {[176, 212, 248, 284].map((y) => <g key={y}><rect x="-44" y={y} width="12" height="20" fill={light} stroke={ink} strokeWidth="3" /><rect x="-23" y={y} width="12" height="20" fill={y === 212 ? ink : light} stroke={ink} strokeWidth="3" /></g>)}
      <path d="M0 118V48" stroke={ink} strokeWidth="5" strokeLinecap="round" />
      <path className="sh-flag" d="M0 50h52l-13 14 13 14H0Z" fill={main} stroke={ink} strokeWidth="4.5" strokeLinejoin="round" />
    </g>
  );
  return (
    <svg viewBox={`${W / 2 - 600} 0 1200 ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className}>
      <defs>
        <pattern id={`${uid}-dot`} width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2.3" fill="#f2592a" /><circle cx="9" cy="9" r="2.3" fill="#f2592a" /></pattern>
        <pattern id={`${uid}-dot2`} width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2.3" fill="#19a58f" /><circle cx="9" cy="9" r="2.3" fill="#19a58f" /></pattern>
      </defs>
      <rect x={W / 2 - 600} width="1200" height={H} fill="#f6e7c4" />
      <path d={`M${W / 2 - 600} 0H${W / 2}L${W / 2 - 60} ${H}H${W / 2 - 600}Z`} fill={`url(#${uid}-dot)`} opacity=".3" />
      <path d={`M${W / 2 + 600} 0H${W / 2}L${W / 2 + 60} ${H}H${W / 2 + 600}Z`} fill={`url(#${uid}-dot2)`} opacity=".3" />
      <circle cx={W / 2} cy="196" r="112" fill="#ffc22e" stroke={ink} strokeWidth="5" />
      {Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return <path key={i} d={`M${r1(W / 2 + Math.cos(a) * 124)} ${r1(196 + Math.sin(a) * 124)}L${r1(W / 2 + Math.cos(a) * 146)} ${r1(196 + Math.sin(a) * 146)}`} stroke={ink} strokeWidth="5" strokeLinecap="round" />; })}
      {/* the wings: the rest of each village */}
      {[[-250, 118, '#ffc22e', '#19a58f'], [-150, 176, '#ffe3b0', '#e6f7e0'], [-52, 92, '#b8340f', '#0b6a5e']].flatMap(([x, h, l, r]) => [-1, 1].map((k) => {
        const px = W / 2 + k * (W / 2 - (x as number)) - 42, top = g - (h as number);
        return (
          <g key={`${x}${k}`}>
            <path d={`M${px} ${g}V${top}l42-26 42 26V${g}Z`} fill={(k < 0 ? l : r) as string} stroke={ink} strokeWidth="5" strokeLinejoin="round" />
            {[14, 48, 82, 116].filter((y) => y + 30 < (h as number)).flatMap((y) => [18, 52].map((wx) => <rect key={`${y}${wx}`} x={px + wx} y={top + y} width="13" height="19" fill="#fff8e6" stroke={ink} strokeWidth="3" />))}
          </g>);
      }))}
      {tower(70, 1, '#f2592a', '#b8340f', '#ffe3b0')}
      {tower(410, -1, '#19a58f', '#0b6a5e', '#e6f7e0')}
      <rect x={W / 2 - 600} y={g} width="1200" height={H - g} fill={ink} />
      <path d={`M${W / 2 - 600} ${g + 8}H${W / 2 - 8}l-30 ${H - g}H${W / 2 - 600}Z`} fill="#f2592a" /><path d={`M${W / 2 + 600} ${g + 8}H${W / 2 + 8}l30 ${H - g}H${W / 2 + 600}Z`} fill="#19a58f" />
      {/* eleven and eleven: the two villages' people */}
      {Array.from({ length: 11 }, (_, i) => [-1, 1].map((d) => { const x = W / 2 + d * (40 + (i % 6) * 62 + (i > 5 ? 31 : 0)), y = i > 5 ? 392 : 360; return (
        <g key={`${d}${i}`}><circle cx={x} cy={y} r="13" fill={d < 0 ? '#ffe3b0' : '#e6f7e0'} stroke={ink} strokeWidth="3.5" /><path d={`M${x - d * 6} ${y - 5}v7M${x - d * 1} ${y - 5}v7`} stroke={ink} strokeWidth="2.8" strokeLinecap="round" /></g>); }))}
    </svg>
  );
}

export default function Scene({ world, uid, className }: P & { world: WorldId }) {
  return world === 'devil' ? <DevilScene uid={uid} className={className} /> : world === 'genius' ? <GeniusScene uid={uid} className={className} /> : <SocietyScene uid={uid} className={className} />;
}
