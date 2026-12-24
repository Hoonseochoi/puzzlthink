// 산타의 빙판 배달 profile icons (sd-*), granted on the server (20280101001300_ice_delivery.sql) until 2026-12-31 KST.
// The site's stone family, same 100×100 box as the crowns (body centre 57, radius 34): a round glossy go stone with the
// game's trait planted in it. Never a medal, ribbon or seal.
//   sd-clear  a challenge map delivered: a frosted pearl stone with ice skid lines behind it, hugging a wrapped present,
//             a snowflake caught on its cheek (kept for good)
//   sd-first  1st in a day's ranking when it closed: a crimson stone in a Santa hat with a gold star on its bobble,
//             riding a gold sleigh runner over the ice, a ring of warm light and a falling star (kept for good)
export const SD_TIERS = ['clear', 'first'] as const;
export type SdTier = (typeof SD_TIERS)[number];
export const isSdTier = (s: string): s is SdTier => (SD_TIERS as readonly string[]).includes(s);
export const sdNameKey = (tier: SdTier) => `sd_${tier}`;

const K = '#120f1c', CX = 50, CY = 57, R = 34;

function Flake({ x, y, s, c = '#ffffff' }: { x: number; y: number; s: number; c?: string }) {
  const arms = [0, 60, 120].map((a) => {
    const r = (a * Math.PI) / 180, dx = Math.cos(r) * s, dy = Math.sin(r) * s;
    return `M${(x - dx).toFixed(1)} ${(y - dy).toFixed(1)} L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`;
  }).join(' ');
  return <path d={arms} stroke={c} strokeWidth={s * 0.32} strokeLinecap="round" />;
}

function Present({ x, y, s }: { x: number; y: number; s: number }) {
  const w = s, h = s * 0.82;
  return (
    <g strokeLinejoin="round">
      <rect x={x - w / 2} y={y - h / 2 + 1.6} width={w} height={h} rx="2.4" fill="rgba(0,0,0,.25)" />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx="2.4" fill="#e8343c" stroke={K} strokeWidth="2" />
      <rect x={x - w / 2 + 1.5} y={y - h / 2 + 1.5} width={w - 3} height={h * 0.3} rx="1.6" fill="#ff7a7e" opacity=".55" />
      <rect x={x - w * 0.09} y={y - h / 2} width={w * 0.18} height={h} fill="#ffd23e" stroke={K} strokeWidth="1.2" />
      <path d={`M${x} ${y - h / 2} c-6 -7 -12 -2 -7 1.5 z M${x} ${y - h / 2} c6 -7 12 -2 7 1.5 z`} fill="#ffd23e" stroke={K} strokeWidth="1.5" />
      <circle cx={x} cy={y - h / 2} r="1.9" fill="#ffd23e" stroke={K} strokeWidth="1.2" />
    </g>
  );
}

export function SdIconStone({ id, name, size, tier }: { id: string; name?: string; size: number; tier: SdTier }) {
  const first = tier === 'first';
  const [hi, mid, lo] = first ? ['#ffb4b0', '#d4202c', '#4c0408'] : ['#ffffff', '#e4f3ff', '#8fb3d6'];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name} aria-hidden={name ? undefined : true}>
      <defs>
        <radialGradient id={`sdi${id}`} cx="35%" cy="30%" r="78%"><stop offset="0%" stopColor={hi} /><stop offset="52%" stopColor={mid} /><stop offset="100%" stopColor={lo} /></radialGradient>
        {first && <>
          <radialGradient id={`sdg${id}`} cx="50%" cy="50%" r="50%"><stop offset="55%" stopColor="#ffd23e" stopOpacity=".55" /><stop offset="100%" stopColor="#ffd23e" stopOpacity="0" /></radialGradient>
          <linearGradient id={`sdr${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#b86a00" /><stop offset="45%" stopColor="#fff3b0" /><stop offset="100%" stopColor="#d88a00" /></linearGradient>
          <linearGradient id={`sdh${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#ff5a5f" /><stop offset="100%" stopColor="#a8101a" /></linearGradient>
        </>}
      </defs>
      {first ? (
        <>
          {/* a ring of warm light with rays */}
          <circle cx={CX} cy={CY} r={R + 15} fill={`url(#sdg${id})`} />
          <g stroke="#ffd23e" strokeWidth="2.4" strokeLinecap="round" opacity=".75">
            {[200, 225, 250, 290, 315, 340].map((a) => {
              const r = (a * Math.PI) / 180;
              return <path key={a} d={`M${(CX + Math.cos(r) * (R + 6)).toFixed(1)} ${(CY + Math.sin(r) * (R + 6)).toFixed(1)} L${(CX + Math.cos(r) * (R + 12)).toFixed(1)} ${(CY + Math.sin(r) * (R + 12)).toFixed(1)}`} />;
            })}
          </g>
          {/* ice under the runner */}
          <ellipse cx={CX} cy="94" rx="40" ry="4.2" fill="#bfe9ff" opacity=".55" />
          <path d="M14 94 H86" stroke="#ffffff" strokeOpacity=".7" strokeWidth="1.2" strokeDasharray="7 4" />
          <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.28)" />
          <circle cx={CX} cy={CY} r={R} fill={`url(#sdi${id})`} stroke={K} strokeWidth="2.2" />
          <ellipse cx="36" cy="42" rx="10" ry="4.6" fill="#fff" opacity=".55" transform="rotate(-28 36 42)" />
          {/* eyes set, a proud smile, rosy cheeks */}
          <g fill="#fff6e6"><rect x="37.4" y="52" width="6.6" height="10.5" rx="3.3" /><rect x="56" y="52" width="6.6" height="10.5" rx="3.3" /></g>
          <g fill={K}><circle cx="41" cy="58.6" r="2.4" /><circle cx="59.6" cy="58.6" r="2.4" /></g>
          <path d="M43 68 q7 5 14 0" fill="none" stroke="#fff6e6" strokeWidth="2.6" strokeLinecap="round" />
          {/* the Santa hat, tilted, its tip falling to the right with a gold star bobble */}
          <path d="M22 37 C24 16 46 6 66 10 C76 12 84 18 86 28 L78 31 C74 24 68 22 62 24 C70 28 74 34 76 40 Z" fill={`url(#sdh${id})`} stroke={K} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M32 20 C42 12 56 10 64 13" fill="none" stroke="#ffffff" strokeOpacity=".4" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18.5 40 C30 31 64 29 80 38 C82 39 82 45 79 46 C64 38 34 39 20 47 C17 46 16.5 41 18.5 40 Z" fill="#fffaf2" stroke={K} strokeWidth="2" strokeLinejoin="round" />
          <g fill="#e6dccb"><circle cx="28" cy="41" r="1.6" /><circle cx="40" cy="38" r="1.6" /><circle cx="54" cy="37.5" r="1.6" /><circle cx="68" cy="39.5" r="1.6" /></g>
          <path d="M86 21 l2.4 5.2 5.6 0.6 -4.2 3.8 1.2 5.6 -5 -2.9 -5 2.9 1.2 -5.6 -4.2 -3.8 5.6 -0.6z" fill="#ffe37a" stroke="#8a5200" strokeWidth="1.3" strokeLinejoin="round" />
          {/* the gold sleigh runner it rides */}
          <path d="M20 86 C30 92 70 92 80 86 C86 83 90 78 86 74" fill="none" stroke={K} strokeWidth="6.4" strokeLinecap="round" />
          <path d="M20 86 C30 92 70 92 80 86 C86 83 90 78 86 74" fill="none" stroke={`url(#sdr${id})`} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M34 89 V84 M66 89 V84" stroke={K} strokeWidth="3" strokeLinecap="round" />
          {/* a falling star */}
          <path d="M8 14 L22 22" stroke="#fff3b0" strokeWidth="2" strokeLinecap="round" opacity=".8" />
          <path d="M24 22.5 l1.3 2.8 2.8 1.3 -2.8 1.3 -1.3 2.8 -1.3 -2.8 -2.8 -1.3 2.8 -1.3z" fill="#fff8d6" />
        </>
      ) : (
        <>
          {/* skid lines on the ice behind it: it just slid in */}
          <g stroke="#9fe3ff" strokeLinecap="round" opacity=".85"><path d="M2 70 H22" strokeWidth="2.6" /><path d="M6 80 H20" strokeWidth="2" /><path d="M10 60 H20" strokeWidth="1.6" /></g>
          <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.24)" />
          <circle cx={CX} cy={CY} r={R} fill={`url(#sdi${id})`} stroke={K} strokeWidth="2.2" />
          <ellipse cx="37" cy="36" rx="11" ry="5" fill="#fff" opacity=".95" transform="rotate(-28 37 36)" />
          {/* frost on its crown */}
          <path d="M25 40 C30 30 42 24 52 24 C62 24 70 28 75 36 C70 34 66 37 62 33 C58 37 52 33 48 36 C44 32 38 37 34 34 C31 38 28 37 25 40 Z" fill="#ffffff" stroke="#9cc4e4" strokeWidth="1.1" />
          {/* happy eyes, cheeks */}
          <g stroke="#1b2436" strokeWidth="3.6" strokeLinecap="round" fill="none"><path d="M35.5 50 q4.4 -5.6 8.8 0" /><path d="M55.7 50 q4.4 -5.6 8.8 0" /></g>
          <g fill="#ff8f8f" opacity=".6"><ellipse cx="32" cy="57" rx="4" ry="2.4" /><ellipse cx="68" cy="57" rx="4" ry="2.4" /></g>
          <Flake x={73} y={46} s={4.6} c="#7fc8f0" />
          <Present x={50} y={78} s={22} />
          <g fill="#ffffff" stroke={K} strokeWidth="2"><circle cx="35" cy="80" r="5.6" /><circle cx="65" cy="80" r="5.6" /></g>
          <Flake x={84} y={22} s={3.4} c="#bfe9ff" /><Flake x={14} y={30} s={2.6} c="#bfe9ff" />
        </>
      )}
    </svg>
  );
}

/** The same icons inside the game (the result, the notes under the ranking). */
export const IceIconStone = SdIconStone;
