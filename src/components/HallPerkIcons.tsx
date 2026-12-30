// 명예의 전당 특전 icons (hp-*), the same 100×100 stone box as the crowns: go stones with a trait, never medals. The two grandest
// stones of the site (owner 12/30: 「500점 찬란찬란, 1000점 sssss급 찬란」, 「1000점 아이콘 ad x 아이콘」).
//   hp-500   「광휘의 바둑알」 500 points: a stone of poured gold with a sun rising inside it, wings of gold, rays of every colour and a ruby
//            crown
//   hp-1000  「불멸의 바둑알」 1,000 points: a cut black diamond with every colour inside, eight wings of light, a crown of five
//            stars, and an 「AD」 plate crossed out
export const HP_TIERS = [500, 1000] as const;
export type HpTier = (typeof HP_TIERS)[number];
export const hpNameKey = (tier: HpTier) => `hp_${tier}`;

const CX = 50, CY = 58, R = 31;
const n = (v: number) => Math.round(v * 100) / 100;
const at = (r: number, deg: number) => { const a = (deg * Math.PI) / 180; return `${n(CX + Math.cos(a) * r)} ${n(CY + Math.sin(a) * r)}`; };
const spark = (x: number, y: number, r: number) => `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;
const star = (x: number, y: number, r: number) => `M${Array.from({ length: 10 }, (_, i) => { const a = ((i * 36 - 90) * Math.PI) / 180, k = i % 2 ? r * 0.46 : r; return `${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k)}`; }).join(' L')} Z`;
/** A ray from the rim outwards: `len` past the rim, `w` degrees wide at its foot. */
const ray = (deg: number, len: number, w: number) => `M${at(R - 3, deg - w)} L${at(R + len, deg)} L${at(R - 3, deg + w)} Z`;
const feather = (deg: number, len: number, w: number) => `M${at(R - 5, deg)} L${at(R + 1, deg - w)} Q${at(R + len * 0.75, deg - w * 0.8)} ${at(R + len, deg)} Q${at(R + len * 0.6, deg + w * 0.95)} ${at(R, deg + w)} Z`;
const stops = (c: readonly string[]) => c.map((v, i) => <stop key={i} offset={i / (c.length - 1)} stopColor={v} />);
const PRISM = ['#ff4f7b', '#ff9a3c', '#ffe95c', '#5cf0a8', '#45c8ff', '#7d7bff', '#e66bff', '#ff4f7b'];

const CSS = `.hp-spin{animation:hp-spin 40s linear infinite}.hp-back{animation:hp-spin 60s linear infinite reverse}.hp-spin,.hp-back{transform-origin:50px 58px;transform-box:view-box}
@keyframes hp-spin{to{transform:rotate(360deg)}}
.hp-beat{animation:hp-beat 3.2s ease-in-out infinite;transform-origin:50px 58px;transform-box:view-box}
@keyframes hp-beat{0%,100%{opacity:.7;transform:scale(.96)}50%{opacity:1;transform:scale(1.05)}}
.hp-glint{animation:hp-glint 2.8s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes hp-glint{0%,100%{opacity:.35;transform:scale(.55)}50%{opacity:1;transform:scale(1.12)}}
.hp-sheen{animation:hp-sheen 4.4s ease-in-out infinite}
@keyframes hp-sheen{0%,35%{transform:translateX(-78px)}75%,100%{transform:translateX(78px)}}
@media (prefers-reduced-motion:reduce){.hp-spin,.hp-back,.hp-beat,.hp-glint{animation:none}.hp-sheen{animation:none;opacity:0}}`;

/** Four golden wings on the left, swept up; the right ones are their mirror: [angle, length, width]. */
const GOLD_WINGS = [[-153, 21, 10], [-172, 22, 10], [169, 19, 9.5], [151, 14, 9]] as const;

function Radiance({ u }: { u: string }) {
  const K = '#4a1c00';
  return (
    <>
      <defs>
        <radialGradient id={`${u}h`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="52">{[[0.5, '#fff6c0', 1], [0.72, '#ffc53d', 0.55], [1, '#ff7a1f', 0]].map(([o, c, a]) => <stop key={o} offset={o} stopColor={c as string} stopOpacity={a} />)}</radialGradient>
        <radialGradient id={`${u}s`} gradientUnits="userSpaceOnUse" cx="38" cy="38" r="56">{stops(['#fffef0', '#ffe678', '#ffb01f', '#d86a00', '#7a2a00'])}</radialGradient>
        <linearGradient id={`${u}g`} x1="0" y1="0" x2="0" y2="1">{stops(['#fffbe0', '#ffd23f', '#b96600'])}</linearGradient>
        <radialGradient id={`${u}f`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="54"><stop offset=".56" stopColor="#ff8a00" /><stop offset=".76" stopColor="#ffd84a" /><stop offset=".97" stopColor="#fffef0" /></radialGradient>
        <linearGradient id={`${u}r`} x1="0" y1="0" x2="1" y2="1">{stops(['#ff9ab0', '#f0193f', '#7a0020'])}</linearGradient>
        <linearGradient id={`${u}w`} x1="0" y1="0" x2="1" y2="0">{stops(['#ffffff00', '#ffffffd9', '#ffffff00'])}</linearGradient>
        <clipPath id={`${u}c`}><circle cx={CX} cy={CY} r={R - 1} /></clipPath>
      </defs>
      <circle className="hp-beat" cx={CX} cy={CY} r="51" fill={`url(#${u}h)`} />
      <g className="hp-spin">{Array.from({ length: 24 }, (_, i) => <path key={i} d={ray(i * 15, i % 2 ? 11 : 20, i % 2 ? 3 : 4.4)} fill={i % 2 ? PRISM[((i - 1) / 2) % 7] : '#ffe066'} stroke="#fff3b0" strokeWidth=".5" />)}</g>
      {[1, -1].map((s) => <g key={s} transform={s < 0 ? 'translate(100 0) scale(-1 1)' : undefined}>{[...GOLD_WINGS].reverse().map(([d, len, w]) => <path key={d} d={feather(d, len, w)} fill={`url(#${u}f)`} stroke={K} strokeWidth="1.5" strokeLinejoin="round" />)}</g>)}
      <circle cx={CX} cy={CY} r={R + 1.8} fill={K} />
      <circle cx={CX} cy={CY} r={R} fill={`url(#${u}s)`} />
      <circle cx={CX} cy={CY} r={R - 3.4} fill="none" stroke="#fff6c8" strokeOpacity=".75" strokeWidth="1.1" />
      {/* a sun poured into the stone */}
      <g clipPath={`url(#${u}c)`}>
        <g opacity=".55">{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M50 92 L${n(50 + Math.cos(((200 + i * 17.5) * Math.PI) / 180) * 62)} ${n(92 + Math.sin(((200 + i * 17.5) * Math.PI) / 180) * 62)}`} stroke="#fff3a8" strokeWidth="2.6" />)}</g>
        <circle cx="50" cy="92" r="15" fill="#fff9d8" opacity=".9" />
        <rect className="hp-sheen" x="38" y="20" width="24" height="76" fill={`url(#${u}w)`} transform="skewX(-16)" />
      </g>
      <ellipse cx="37" cy="39.5" rx="10.5" ry="4.4" fill="#fff" opacity=".95" transform="rotate(-30 37 39.5)" />
      <g fill={K}><path d="M34.6 51 Q41 50 46.6 54.4 Q46 64 40.6 64 Q35 63.4 34.6 51 Z" /><path d="M65.4 51 Q59 50 53.4 54.4 Q54 64 59.4 64 Q65 63.4 65.4 51 Z" /></g>
      <g fill="#fff"><circle cx="39.8" cy="56" r="2" /><circle cx="57.6" cy="56" r="2" /></g>
      <path d="M44.4 71 Q50 74.6 55.6 71" fill="none" stroke={K} strokeWidth="2.6" strokeLinecap="round" />
      {/* the crown */}
      <path d="M29 31 L25.5 9 L37.5 17.5 L50 1 L62.5 17.5 L74.5 9 L71 31 Q50 25.5 29 31 Z" fill={`url(#${u}g)`} stroke={K} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M29.6 29.6 Q50 24.4 70.4 29.6" fill="none" stroke="#fffbe0" strokeWidth="1.6" />
      <path d="M50 11 L55.4 17.6 L50 24.6 L44.6 17.6 Z" fill={`url(#${u}r)`} stroke={K} strokeWidth="1.6" strokeLinejoin="round" /><path d="M50 12.6 L46.6 17.4 L50 18.4 Z" fill="#fff" opacity=".7" />
      {[[25.5, 8], [50, 0.5], [74.5, 8]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.3" fill="#fff6c8" stroke={K} strokeWidth="1.5" />)}
      <circle cx="35.4" cy="23.4" r="2.3" fill="#4fd6ff" stroke={K} strokeWidth="1.2" /><circle cx="64.6" cy="23.4" r="2.3" fill="#4fd6ff" stroke={K} strokeWidth="1.2" />
      {([[13, 26, 8, 0], [89, 34, 6.5, 0.9], [84, 88, 7.5, 1.7], [14, 86, 5.5, 2.2]] as const).map(([x, y, r, w]) => <path key={x} className="hp-glint" style={{ animationDelay: `${-w}s` }} d={spark(x, y, r)} fill="#fffbe0" stroke="#ffb01f" strokeWidth=".7" />)}
    </>
  );
}

/** Four wings of light on the left: [angle, length, width, colours]. */
const WINGS = [[-152, 23, 10, '#fff6c0', '#ffb32e'], [-172, 24, 10, '#ffd9f4', '#ff4fb0'], [168, 22, 10, '#dff4ff', '#4a8dff'], [149, 17, 9, '#e6dcff', '#8a4dff']] as const;
/** The facets of the cut stone: a table in the middle and the planes around it. */
const TABLE = Array.from({ length: 8 }, (_, i) => 22.5 + i * 45);
function Immortal({ u }: { u: string }) {
  const K = '#07030f';
  return (
    <>
      <defs>
        <radialGradient id={`${u}h`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="56">{[[0.45, '#ffffff', 1], [0.62, '#ffe07a', 0.75], [0.8, '#d85cff', 0.4], [1, '#3f7bff', 0]].map(([o, c, a]) => <stop key={o} offset={o} stopColor={c as string} stopOpacity={a} />)}</radialGradient>
        <radialGradient id={`${u}s`} gradientUnits="userSpaceOnUse" cx="40" cy="38" r="54">{stops(['#8f7cff', '#3a1a8c', '#120638', '#04010c'])}</radialGradient>
        <linearGradient id={`${u}p`} gradientUnits="userSpaceOnUse" x1="18" y1="28" x2="82" y2="90">{stops(PRISM)}</linearGradient>
        <linearGradient id={`${u}g`} x1="0" y1="0" x2="0" y2="1">{stops(['#ffffff', '#ffe27a', '#e08a00', '#8a4300'])}</linearGradient>
        <linearGradient id={`${u}x`} x1="0" y1="0" x2="0" y2="1">{stops(['#ff8a7a', '#ff1f3d', '#a80022'])}</linearGradient>
        <linearGradient id={`${u}w`} x1="0" y1="0" x2="1" y2="0">{stops(['#ffffff00', '#ffffffe6', '#ffffff00'])}</linearGradient>
        {WINGS.map(([d, , , a, b]) => <radialGradient key={d} id={`${u}f${d + 200}`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="56"><stop offset=".55" stopColor={b} /><stop offset=".8" stopColor={a} /><stop offset="1" stopColor="#fff" /></radialGradient>)}
        <clipPath id={`${u}c`}><circle cx={CX} cy={CY} r={R - 0.6} /></clipPath>
      </defs>
      <circle className="hp-beat" cx={CX} cy={CY} r="54" fill={`url(#${u}h)`} />
      <g className="hp-spin">{Array.from({ length: 32 }, (_, i) => <path key={i} d={ray(i * 11.25, i % 4 === 0 ? 21 : i % 2 ? 9 : 14, 2.6)} fill={PRISM[i % 7]} opacity=".85" />)}</g>
      <g className="hp-back"><circle cx={CX} cy={CY} r="43.5" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="1" strokeDasharray="1 5.83" strokeLinecap="round" /></g>
      {[1, -1].map((s) => <g key={s} transform={s < 0 ? 'translate(100 0) scale(-1 1)' : undefined}>{[...WINGS].reverse().map(([d, len, w]) => <path key={d} d={feather(d, len, w)} fill={`url(#${u}f${d + 200})`} stroke={K} strokeWidth="1.5" strokeLinejoin="round" />)}</g>)}
      <circle cx={CX} cy={CY} r={R + 3.4} fill={K} />
      <circle cx={CX} cy={CY} r={R + 1.7} fill="none" stroke={`url(#${u}g)`} strokeWidth="2.6" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#${u}s)`} />
      <g clipPath={`url(#${u}c)`}>
        {TABLE.map((d, i) => <path key={d} d={`M${at(18, d)} L${at(R + 1, d - 22.5)} L${at(R + 1, d + 22.5)} L${at(18, d + 45)} Z`} fill={PRISM[i % 7]} opacity={[0.62, 0.3, 0.5, 0.26, 0.58, 0.34, 0.66, 0.42][i]} />)}
        <path d={`M${TABLE.map((d) => at(18, d)).join(' L')} Z`} fill="#0b0424" opacity=".55" stroke={`url(#${u}p)`} strokeWidth="1.3" />
        {TABLE.map((d) => <path key={d} d={`M${at(18, d)} L${at(R, d - 22.5)} M${at(18, d)} L${at(R, d + 22.5)}`} stroke="#fff" strokeOpacity=".55" strokeWidth=".8" />)}
        <rect className="hp-sheen" x="36" y="20" width="28" height="76" fill={`url(#${u}w)`} transform="skewX(-16)" />
      </g>
      <ellipse cx="36.5" cy="40" rx="9" ry="3.6" fill="#fff" opacity=".9" transform="rotate(-32 36.5 40)" />
      {/* eyes lit from inside */}
      <g fill="#fff" stroke="#ffe27a" strokeWidth="1.4"><path d="M35 47.6 Q41 46.6 46.4 51.4 Q45.6 58.6 40.6 58.6 Q35.4 58 35 47.6 Z" /><path d="M65 47.6 Q59 46.6 53.6 51.4 Q54.4 58.6 59.4 58.6 Q64.6 58 65 47.6 Z" /></g>
      <circle cx="41.6" cy="53.6" r="2.2" fill="#7a1fff" /><circle cx="58.4" cy="53.6" r="2.2" fill="#7a1fff" />
      {/* the AD plate, and the ✕ that ended it */}
      <g transform="rotate(-5 50 78)">
        <rect x="22.5" y="64.5" width="46" height="27" rx="6" fill={K} />
        <rect x="24.6" y="66.6" width="41.8" height="22.8" rx="4.4" fill="#fdfdff" stroke={`url(#${u}g)`} strokeWidth="2" />
        <g fill="none" stroke="#1b1436" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M29.4 84.6 L35 71.6 L40.6 84.6 M31.8 80.4 H38.2" /><path d="M45.6 71.6 V84.6 H48.4 Q55.4 84.6 55.4 78.1 Q55.4 71.6 48.4 71.6 Z" /></g>
        <path d="M27.4 87.2 L56 69" stroke="#fdfdff" strokeWidth="4.2" /><path d="M27.4 87.2 L56 69" stroke="#ff1f3d" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="68.5" cy="79" r="13" fill={K} /><circle cx="68.5" cy="79" r="11.4" fill={`url(#${u}x)`} stroke="#fff3c0" strokeWidth="1.8" />
        <path d="M64 74.5 L73 83.5 M73 74.5 L64 83.5" stroke="#fff" strokeWidth="4.2" strokeLinecap="round" />
      </g>
      {/* a crown of five stars */}
      <path d="M27 33 L20.5 13.5 L34 20 L38 6.5 L46 17.5 L50 14 L54 17.5 L62 6.5 L66 20 L79.5 13.5 L73 33 Q50 26 27 33 Z" fill={`url(#${u}g)`} stroke={K} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M27.8 31.4 Q50 24.6 72.2 31.4" fill="none" stroke="#fff" strokeWidth="1.5" opacity=".9" />
      {([[37, 26, '#ff4fb0'], [50, 24.3, '#39d8ff'], [63, 26, '#5cf07a']] as const).map(([x, y, c]) => <path key={x} d={`M${x} ${y - 3.4} L${x + 2.8} ${y} L${x} ${y + 3.4} L${x - 2.8} ${y} Z`} fill={c} stroke={K} strokeWidth="1.1" strokeLinejoin="round" />)}
      {([[20, 11.5, 5.4], [36.6, 3.5, 5.8], [50, -1.5, 8.2], [63.4, 3.5, 5.8], [80, 11.5, 5.4]] as const).map(([x, y, r], i) => <path key={x} d={star(x, y, r)} fill={i === 2 ? '#fff' : '#fff2a8'} stroke={K} strokeWidth="1.7" strokeLinejoin="round" paintOrder="stroke" />)}
      {([[7, 36, 7.5, 0], [94, 41, 7, 0.8], [90, 91, 8, 1.6], [9, 90, 7, 2.3]] as const).map(([x, y, r, w]) => <path key={x} className="hp-glint" style={{ animationDelay: `${-w}s` }} d={spark(x, y, r)} fill="#fff" stroke="#c98bff" strokeWidth=".7" />)}
    </>
  );
}

export function HpIconStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: HpTier }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <style>{CSS}</style>
      {tier === 1000 ? <Immortal u={`hpi${id}`} /> : <Radiance u={`hpr${id}`} />}
    </svg>
  );
}
