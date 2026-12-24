// 산타의 빙판 배달 profile icons (sd-*), granted on the server (20280101001300_ice_delivery.sql) until 2026-12-31 KST.
// The site's stone family, same 100×100 box as the crowns: a round glossy go stone with the game's trait growing out of
// it, so that each reads by its outline alone at 22 px. Never a medal, ribbon or seal.
//   sd-clear  a challenge map delivered: a stone of blue ice at the heart of a snow crystal, six cut-ice arms round it,
//             light caught in its facets (kept for good)
//   sd-first  1st in a day's ranking when it closed: Rudolph as a ruby stone in a gold bezel, great gold antlers hung
//             with jewels, his nose alight, the tree-top star over him and rays of light behind (kept for good)
export const SD_TIERS = ['clear', 'first'] as const;
export type SdTier = (typeof SD_TIERS)[number];
export const isSdTier = (s: string): s is SdTier => (SD_TIERS as readonly string[]).includes(s);
export const sdNameKey = (tier: SdTier) => `sd_${tier}`;

const f = (n: number) => n.toFixed(1);
const at = (cx: number, cy: number, r: number, deg: number) => `${f(cx + Math.cos((deg * Math.PI) / 180) * r)} ${f(cy + Math.sin((deg * Math.PI) / 180) * r)}`;
/** A four-point glint. */
const glint = (x: number, y: number, s: number) => `M${x} ${f(y - s)} Q${x} ${y} ${f(x + s)} ${y} Q${x} ${y} ${x} ${f(y + s)} Q${x} ${y} ${f(x - s)} ${y} Q${x} ${y} ${x} ${f(y - s)}z`;

export function SdIconStone({ id, name, size, tier }: { id: string; name?: string; size: number; tier: SdTier }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name} aria-hidden={name ? undefined : true}>
      {tier === 'first' ? <First id={id} /> : <Clear id={id} />}
    </svg>
  );
}

function Clear({ id }: { id: string }) {
  const CX = 50, CY = 52, R = 27;
  const u = (k: string) => `url(#sdc${k}${id})`;
  return (
    <>
      <defs>
        <radialGradient id={`sdcb${id}`} cx="36%" cy="28%" r="82%"><stop offset="0%" stopColor="#d9f7ff" /><stop offset="26%" stopColor="#6fcbf7" /><stop offset="60%" stopColor="#1f72cf" /><stop offset="100%" stopColor="#0a2467" /></radialGradient>
        <radialGradient id={`sdcl${id}`} cx="58%" cy="92%" r="58%"><stop offset="0%" stopColor="#a9fff6" stopOpacity=".85" /><stop offset="100%" stopColor="#58c8ff" stopOpacity="0" /></radialGradient>
        <radialGradient id={`sdca${id}`}><stop offset="45%" stopColor="#7fdcff" stopOpacity=".5" /><stop offset="100%" stopColor="#7fdcff" stopOpacity="0" /></radialGradient>
        <linearGradient id={`sdcw${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffffff" /><stop offset="100%" stopColor="#8fdcff" /></linearGradient>
        <linearGradient id={`sdcd${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a8e4ff" /><stop offset="100%" stopColor="#2f86dc" /></linearGradient>
        <clipPath id={`sdcc${id}`}><circle cx={CX} cy={CY} r={R - 1} /></clipPath>
      </defs>
      <circle cx={CX} cy={CY} r="50" fill={u('a')} />
      {/* the crystal's six arms: a cut-ice blade (light half, dark half) with a pair of barbs */}
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <g key={a} transform={`rotate(${a} ${CX} ${CY})`} strokeLinejoin="round">
          <path d="M50 -1 L55.2 9 L54 27 H46 L44.8 9z M44.8 13 L36.5 6.5 L35.6 12.5 L45.6 21z M55.2 13 L63.5 6.5 L64.4 12.5 L54.4 21z" fill="none" stroke="#0b2a6e" strokeWidth="3.4" />
          <path d="M44.8 13 L36.5 6.5 L35.6 12.5 L45.6 21z" fill={u('w')} /><path d="M55.2 13 L63.5 6.5 L64.4 12.5 L54.4 21z" fill={u('d')} />
          <path d="M50 -1 L44.8 9 L46 27 H50z" fill={u('w')} /><path d="M50 -1 L55.2 9 L54 27 H50z" fill={u('d')} />
        </g>
      ))}
      <circle cx={CX} cy={CY} r={R} fill={u('b')} stroke="#0b2a6e" strokeWidth="2" />
      <g clipPath={u('c')}>
        {/* facets inside the ice, and the light pooled low in it */}
        <path d="M22 46 L43 27 L36 57z" fill="#fff" opacity=".16" /><path d="M43 27 L70 30 L58 46z" fill="#fff" opacity=".10" />
        <path d="M78 50 L58 46 L68 74z" fill="#04154a" opacity=".22" /><path d="M36 57 L50 80 L26 74z" fill="#04154a" opacity=".18" />
        <circle cx={CX} cy={CY} r={R} fill={u('l')} />
      </g>
      <circle cx={CX} cy={CY} r={R - 2} fill="none" stroke="#d8f8ff" strokeOpacity=".55" strokeWidth="1.1" />
      <path d="M29.5 45 C32 34.5 40 29 50 28.6 C43 32.5 36 37 32.5 46.5 C31.5 48.5 29 47.5 29.5 45z" fill="#fff" opacity=".85" />
      <g fill="#ffffff"><rect x="40.2" y="48" width="6" height="12" rx="3" /><rect x="53.8" y="48" width="6" height="12" rx="3" /></g>
      <g fill="#ffffff"><path d={glint(84, 20, 7)} /><path d={glint(13, 78, 5)} /></g>
    </>
  );
}

/** One antler (left); the right one is its mirror. */
const BEAM = 'M38 41 C36 31 25 29 19.5 19 C16.5 13.5 16 7 18 0';
const TINES = 'M29.5 29.5 C21 31.5 12 30 5.5 23.5 M20 20 C13 19 7.5 14.5 5 8 M24.5 25 C28.5 20 30.5 14 29.5 7';

function First({ id }: { id: string }) {
  const CX = 50, CY = 62, R = 28;
  const u = (k: string) => `url(#sdf${k}${id})`;
  const antler = (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g stroke="#3a1602"><path d={BEAM} strokeWidth="9.6" /><path d={TINES} strokeWidth="8" /></g>
      <g stroke={u('g')}><path d={TINES} strokeWidth="4.6" /><path d={BEAM} strokeWidth="6.2" /></g>
      <g stroke="#fffbe0" strokeOpacity=".9" strokeWidth="1.3"><path d="M35.5 36 C32 30 23.5 27.5 18.5 18 C16 13 15.7 7 17 2" /><path d="M24 29.8 C17 30 11 27.5 7 23.5" /><path d="M28 18 C29.3 14.5 29.6 11 29.2 8" /></g>
    </g>
  );
  const jewel = (x: number, y: number, c: string, d: string) => (
    <g><path d={`M${x} ${y - 7} V${y - 3}`} stroke="#ffe9a0" strokeWidth="1" /><circle cx={x} cy={y} r="3.7" fill={c} stroke={d} strokeWidth="1.3" /><circle cx={x - 1.2} cy={y - 1.3} r="1.1" fill="#fff" opacity=".9" /></g>
  );
  return (
    <>
      <defs>
        <radialGradient id={`sdfb${id}`} cx="37%" cy="28%" r="80%"><stop offset="0%" stopColor="#d9546a" /><stop offset="26%" stopColor="#8f1236" /><stop offset="62%" stopColor="#4a0424" /><stop offset="100%" stopColor="#180010" /></radialGradient>
        <radialGradient id={`sdfl${id}`} cx="60%" cy="95%" r="55%"><stop offset="0%" stopColor="#ff6a4c" stopOpacity=".55" /><stop offset="100%" stopColor="#ff3b5c" stopOpacity="0" /></radialGradient>
        <linearGradient id={`sdfg${id}`} gradientUnits="userSpaceOnUse" x1="4" y1="0" x2="40" y2="42"><stop offset="0%" stopColor="#fff6c2" /><stop offset="38%" stopColor="#ffcf4a" /><stop offset="72%" stopColor="#e08a12" /><stop offset="100%" stopColor="#ffd968" /></linearGradient>
        <linearGradient id={`sdfr${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fffbd8" /><stop offset="30%" stopColor="#ffc93a" /><stop offset="55%" stopColor="#b45f06" /><stop offset="78%" stopColor="#ffd75e" /><stop offset="100%" stopColor="#fff3b0" /></linearGradient>
        <radialGradient id={`sdfh${id}`}><stop offset="30%" stopColor="#ffdf7a" stopOpacity=".75" /><stop offset="62%" stopColor="#ff7a4a" stopOpacity=".28" /><stop offset="100%" stopColor="#ff4a6a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`sdfy${id}`} gradientUnits="userSpaceOnUse" cx={CX} cy="50" r="62"><stop offset="35%" stopColor="#fff1a8" stopOpacity=".95" /><stop offset="100%" stopColor="#ffb52e" stopOpacity="0" /></radialGradient>
        <radialGradient id={`sdfn${id}`} cx="36%" cy="30%" r="75%"><stop offset="0%" stopColor="#fff4ec" /><stop offset="30%" stopColor="#ff6a5c" /><stop offset="100%" stopColor="#e00020" /></radialGradient>
        <radialGradient id={`sdfm${id}`}><stop offset="22%" stopColor="#ff6a4a" /><stop offset="55%" stopColor="#ff2a3a" stopOpacity=".5" /><stop offset="100%" stopColor="#ff2a3a" stopOpacity="0" /></radialGradient>
      </defs>
      {/* light behind him: a halo and long and short rays */}
      <circle cx={CX} cy="50" r="56" fill={u('h')} />
      <g fill={u('y')}>
        {Array.from({ length: 16 }, (_, i) => { const a = i * 22.5 - 90, r = i % 2 ? 50 : 61, w = i % 2 ? 2.4 : 3.4; return <path key={i} d={`M${at(CX, 50, 24, a - w * 2)} L${at(CX, 50, r, a)} L${at(CX, 50, 24, a + w * 2)}z`} />; })}
      </g>
      {antler}
      <g transform="translate(100 0) scale(-1 1)">{antler}</g>
      {jewel(6.5, 34, '#19b26b', '#04502c')}{jewel(93.5, 34, '#19b26b', '#04502c')}{jewel(20, 40, '#3aa0ff', '#0a3a86')}{jewel(80, 40, '#3aa0ff', '#0a3a86')}
      {/* the stone in its gold bezel */}
      <circle cx={CX} cy={CY} r={R + 5} fill="#3a1602" /><circle cx={CX} cy={CY} r={R + 3.6} fill={u('r')} /><circle cx={CX} cy={CY} r={R + 0.4} fill="#3a1602" />
      <circle cx={CX} cy={CY} r={R - 1} fill={u('b')} />
      <circle cx={CX} cy={CY} r={R - 1} fill={u('l')} />
      <path d="M28.5 55 C31 44 39.5 38 50 37.6 C42 41.5 35 47 31.6 56.5 C30.6 58.7 28 57.6 28.5 55z" fill="#fff" opacity=".72" />
      <g fill="#fff8ea"><rect x="36.5" y="51" width="6.4" height="11.5" rx="3.2" /><rect x="57.1" y="51" width="6.4" height="11.5" rx="3.2" /></g>
      {/* the nose: a lamp, its light on his face */}
      <circle cx={CX} cy="69" r="20" fill={u('m')} />
      <circle cx={CX} cy="69" r="7.4" fill={u('n')} /><ellipse cx="47.6" cy="66.2" rx="2.5" ry="1.7" fill="#fff" />
      <path d={glint(50, 69, 12)} fill="#fff" opacity=".55" />
      {/* the tree-top star, cut in facets */}
      <g strokeLinejoin="round">
        <path d={starPath(CX, 17, 14.5, 6)} fill="#ffc933" stroke="#6b2f00" strokeWidth="2.6" />
        {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${CX} 17 L${at(CX, 17, i % 2 ? 6 : 14.5, i * 36 - 90)} L${at(CX, 17, i % 2 ? 14.5 : 6, (i + 1) * 36 - 90)}z`} fill={i % 2 ? '#fff3a6' : '#f59a12'} />)}
      </g>
      <g fill="#ffffff"><path d={glint(54.5, 11, 6)} /><path d={glint(84, 74, 6)} /><path d={glint(14, 62, 4.5)} /></g>
    </>
  );
}
const starPath = (cx: number, cy: number, r: number, q: number) => Array.from({ length: 10 }, (_, i) => `${i ? 'L' : 'M'}${at(cx, cy, i % 2 ? q : r, i * 36 - 90)}`).join(' ') + 'z';

/** The same icons inside the game (the result, the notes under the ranking). */
export const IceIconStone = SdIconStone;
