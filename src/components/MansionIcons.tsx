/**
 * 퍼즐 크라임 EP.2 「퍼즐 저택」 profile icons (pm-*), all granted on the server (20271217000000_puzzle_crime_ep2_icons.sql).
 * Their own look, not EP.1's detective stone: a mansion seal — a round medallion, a deep green field like the mansion's
 * wallpaper, a metal rim that rises with the tier (bronze, silver, gold; emerald for the bonus badges) and a brass
 * emblem from the house: a night roofline, keys, a lamp, the chairman's puzzle cube, forking paths, joined threads.
 * Nothing in them points at the case.
 *
 * 사건   pm-clear 「저택의 하룻밤」 a moon over the roofline · pm-true 「진실의 열쇠」 one great glowing key
 * 등급   pm-c 「초대받은 손님」 a keyhole · pm-b 「저택의 탐정」 an oil lamp · pm-a 「회장의 맞수」 a puzzle cube ·
 *        pm-s 「회장의 후계자」 a crowned key in gold with a laurel and a light sweep; each grade carries its letter
 * 랭킹   pm-r1 / r2 / r3 「황금 · 은 · 청동 열쇠」 with the place on a ribbon · pm-r10 「손님방 열쇠」 a key with a room tag
 * 보너스 pm-star 「열린 별 상자」 a closed box with a star inlay · pm-ends 「모든 갈림길」 a path forking to seven lamps ·
 *        pm-map 「얽힌 실타래」 five points, every one joined
 * Names from the story session (private badges.md). Never in badge text: clocks or bells, the star box's word.
 * Drawn in the 100×100 box every stone icon shares; bold shapes so they read at 28 px.
 */
export type MansionTier = 'clear' | 'true' | 'c' | 'b' | 'a' | 's' | 'r1' | 'r2' | 'r3' | 'r10' | 'star' | 'ends' | 'map';
export const MANSION_TIERS: MansionTier[] = ['clear', 'true', 'c', 'b', 'a', 's', 'r1', 'r2', 'r3', 'r10', 'star', 'ends', 'map'];
export const MANSION_CASE: MansionTier[] = ['clear', 'true'];
export const MANSION_GRADES: MansionTier[] = ['c', 'b', 'a', 's'];
export const MANSION_RANKS: MansionTier[] = ['r1', 'r2', 'r3', 'r10'];
export const MANSION_BADGES: MansionTier[] = ['star', 'ends', 'map'];
export const isMansionTier = (s: string): s is MansionTier => (MANSION_TIERS as string[]).includes(s);
/** The Icons message key of a tier's name. */
export const mansionNameKey = (tier: MansionTier) => `mansion_${tier}`;

type Metal = [string, string, string];
const BRONZE: Metal = ['#f3c79a', '#c07a45', '#6e3a18'];
const SILVER: Metal = ['#ffffff', '#c9d2dc', '#6d7884'];
const GOLD: Metal = ['#fff3c0', '#f2c53d', '#9c6a08'];
const EMERALD: Metal = ['#c8ffe6', '#3fbf8a', '#0e5a3c'];
const BRASS = '#e9c46a', BRASS_DK = '#9c6a1c';

const SHINE_CSS = `.pm-sweep{animation:pm-sweep 4.8s cubic-bezier(.5,0,.3,1) infinite}
@keyframes pm-sweep{0%{transform:translateX(-80px)}36%,100%{transform:translateX(130px)}}
@media (prefers-reduced-motion:reduce){.pm-sweep{animation:none;opacity:0}}`;

export function MansionStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: MansionTier }) {
  const metal: Metal = tier === 's' || tier === 'r1' || tier === 'true' ? GOLD : tier === 'r2' || tier === 'b' ? SILVER
    : tier === 'star' || tier === 'ends' || tier === 'map' ? EMERALD : tier === 'a' ? GOLD : BRONZE;
  const field = tier === 'a' ? ['#3b2a5a', '#160f26'] : tier === 'star' ? ['#1d2b4f', '#0b1226'] : ['#24503d', '#0c2219'];
  const rich = tier === 's' || tier === 'r1' || tier === 'true';
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <linearGradient id={`pm-rim-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={metal[0]} /><stop offset=".5" stopColor={metal[1]} /><stop offset="1" stopColor={metal[2]} /></linearGradient>
        <radialGradient id={`pm-fld-${id}`} cx="40%" cy="32%" r="75%"><stop offset="0" stopColor={field[0]} /><stop offset="1" stopColor={field[1]} /></radialGradient>
        <linearGradient id={`pm-br-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff1c2" /><stop offset=".45" stopColor={BRASS} /><stop offset="1" stopColor={BRASS_DK} /></linearGradient>
        <clipPath id={`pm-clip-${id}`}><circle cx="50" cy="54" r="40" /></clipPath>
      </defs>
      {rich && <style>{SHINE_CSS}</style>}
      {(tier === 's' || tier === 'r1') && <Laurel />}
      {tier === 'true' && <circle cx="50" cy="54" r="46" fill="#ffe39a" opacity=".28" />}
      <circle cx="50" cy="54" r="41" fill={`url(#pm-rim-${id})`} stroke={metal[2]} strokeWidth="2" />
      <circle cx="50" cy="54" r="33.5" fill={`url(#pm-fld-${id})`} stroke={metal[2]} strokeWidth="1.6" />
      {/* the rim's rivets */}
      {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={50 + 37.3 * Math.cos((a * Math.PI) / 180)} cy={54 + 37.3 * Math.sin((a * Math.PI) / 180)} r="1.6" fill={metal[2]} opacity=".7" />)}
      <g>{EMBLEM[tier](`url(#pm-br-${id})`)}</g>
      {(tier === 'c' || tier === 'b' || tier === 'a' || tier === 's') && <Grade letter={tier.toUpperCase()} metal={metal} />}
      {(tier === 'r1' || tier === 'r2' || tier === 'r3' || tier === 'r10') && <Ribbon text={tier === 'r10' ? 'TOP 10' : tier.slice(1)} metal={metal} />}
      {tier === 's' && <Crown />}
      {rich && <g clipPath={`url(#pm-clip-${id})`} style={{ mixBlendMode: 'screen' }}>
        <linearGradient id={`pm-sw-${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <rect className="pm-sweep" x="0" y="-10" width="20" height="130" fill={`url(#pm-sw-${id})`} transform="skewX(-20)" />
      </g>}
    </svg>
  );
}

/** A mansion key: the bow (a ring with a star cut in it), the shaft and the bit. Drawn upright around (x, y). */
function Key({ x, y, s = 1, fill, rot = 0 }: { x: number; y: number; s?: number; fill: string; rot?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <circle cx="0" cy="-17" r="10" fill={fill} stroke={BRASS_DK} strokeWidth="1.6" />
    <path d="M0 -23 L1.8 -18.6 L6.4 -18.4 L2.8 -15.5 L4 -11 L0 -13.6 L-4 -11 L-2.8 -15.5 L-6.4 -18.4 L-1.8 -18.6 Z" fill="#1a3a2c" />
    <rect x="-2.6" y="-8" width="5.2" height="30" rx="1.6" fill={fill} stroke={BRASS_DK} strokeWidth="1.4" />
    <path d="M2.6 12 h7 v4 h-4 v3 h4 v4 h-7Z" fill={fill} stroke={BRASS_DK} strokeWidth="1.4" />
  </g>;
}
function Laurel() {
  // leaves along both lower sides of the rim, pointing up its curve
  const leaf = (k: number, side: 1 | -1) => {
    const th = ((100 + k * 19) * Math.PI) / 180;
    const x = 50 + 45 * Math.cos(th), y = 54 + 45 * Math.sin(th); // the left side; the right one is its mirror
    const lx = side === 1 ? 100 - x : x;
    const rot = (side === 1 ? -1 : 1) * (100 + k * 19); // the leaf's long axis along the rim
    return <ellipse key={`${side}${k}`} cx={lx} cy={y} rx="3.2" ry="7.5" fill="#d9a520" stroke="#8a5a08" strokeWidth=".8" transform={`rotate(${rot} ${lx} ${y})`} />;
  };
  return <g>{[0, 1, 2, 3, 4].flatMap((k) => [leaf(k, 1), leaf(k, -1)])}</g>;
}
function Crown() {
  return <g><path d="M33 17 L38 5 L44 13 L50 2 L56 13 L62 5 L67 17 Z" fill="#ffd34d" stroke="#8a5a08" strokeWidth="1.8" strokeLinejoin="round" />
    <rect x="33" y="15" width="34" height="6" rx="2" fill="#f2c53d" stroke="#8a5a08" strokeWidth="1.6" /><circle cx="50" cy="18" r="2" fill="#d31f33" /></g>;
}
function Grade({ letter, metal }: { letter: string; metal: Metal }) {
  return <g><circle cx="78" cy="82" r="12" fill={metal[1]} stroke={metal[2]} strokeWidth="2" />
    <text x="78" y="87.5" fontSize="15" fontWeight="900" textAnchor="middle" fill="#1a1208" fontFamily="system-ui, sans-serif">{letter}</text></g>;
}
function Ribbon({ text, metal }: { text: string; metal: Metal }) {
  const w = text.length > 2 ? 46 : 26;
  return <g><path d={`M${50 - w / 2 - 7} 84 L${50 - w / 2} 80 L${50 + w / 2} 80 L${50 + w / 2 + 7} 84 L${50 + w / 2} 88 L${50 - w / 2} 88Z`} fill="#7a1d22" />
    <rect x={50 - w / 2} y="76" width={w} height="16" rx="3" fill={metal[1]} stroke={metal[2]} strokeWidth="1.8" />
    <text x="50" y="88.5" fontSize={text.length > 2 ? 10.5 : 13} fontWeight="900" textAnchor="middle" fill="#1a1208" fontFamily="system-ui, sans-serif">{text}</text></g>;
}

const EMBLEM: Record<MansionTier, (fill: string) => React.ReactNode> = {
  // a night at the manor: a moon over the roofline, two windows still lit
  clear: (f) => <g><circle cx="61" cy="38" r="8" fill="#f6e7c2" /><circle cx="65" cy="35" r="7" fill="#1a3a2c" />
    <path d="M28 70 V54 L38 46 L48 54 L56 48 L72 58 V70Z" fill="#2a1f14" stroke={f} strokeWidth="2" strokeLinejoin="round" />
    <rect x="35" y="58" width="6" height="7" rx="1" fill="#ffd86b" /><rect x="58" y="60" width="6" height="7" rx="1" fill="#ffd86b" /></g>,
  // one great key, light behind it
  true: (f) => <g><circle cx="50" cy="50" r="22" fill="#ffe9a8" opacity=".28" /><Key x={50} y={56} s={1.05} fill={f} rot={-35} /></g>,
  // a keyhole plate: the door opens to a guest
  c: (f) => <g><rect x="36" y="32" width="28" height="42" rx="8" fill={f} stroke={BRASS_DK} strokeWidth="1.6" />
    <circle cx="50" cy="48" r="6" fill="#0c1c14" /><path d="M46 52 h8 l2 14 h-12Z" fill="#0c1c14" /></g>,
  // an oil lamp with its glass and a warm flame
  b: (f) => <g><circle cx="50" cy="51" r="17" fill="#ffd98a" opacity=".18" />
    <path d="M44 30 h12 l-2 6 h-8Z" fill={f} stroke={BRASS_DK} strokeWidth="1.4" />
    <path d="M42 36 Q36 50 42 64 h16 Q64 50 58 36Z" fill="#f6e7c2" fillOpacity=".5" stroke={f} strokeWidth="2" />
    <path d="M50 43 Q56 51 50 59 Q44 51 50 43Z" fill="#ffb347" /><path d="M50 49 Q52.5 52.5 50 57 Q47.5 52.5 50 49Z" fill="#fff3c0" />
    <rect x="38" y="64" width="24" height="7" rx="2" fill={f} stroke={BRASS_DK} strokeWidth="1.4" /></g>,
  // the chairman's puzzle cube
  a: (f) => <g><path d="M50 32 L68 41 L68 63 L50 72 L32 63 L32 41Z" fill={f} stroke={BRASS_DK} strokeWidth="1.6" />
    <path d="M32 41 L50 50 L68 41 M50 50 V72" fill="none" stroke={BRASS_DK} strokeWidth="1.6" />
    <path d="M41 36.5 L59 45.5 M41 45.5 V67.5 M59 45.5 V67.5" fill="none" stroke={BRASS_DK} strokeWidth=".9" opacity=".7" /></g>,
  // a crowned key (the crown is drawn over the rim)
  s: (f) => <Key x={50} y={56} s={1.05} fill={f} />,
  r1: (f) => <Key x={50} y={50} fill={f} rot={-30} />,
  r2: () => <Key x={50} y={50} fill="#dfe6ee" rot={-30} />,
  r3: () => <Key x={50} y={50} fill="#d79a6a" rot={-30} />,
  // a guest room key with its room tag
  r10: (f) => <g><Key x={44} y={52} s={.85} fill={f} rot={-20} />
    <path d="M52 38 L56 36" stroke="#b9a27a" strokeWidth="1.6" />
    <path d="M56 32 h14 l4 6 l-4 6 h-14Z" fill="#7a1d22" stroke="#4a0e12" strokeWidth="1.4" /><circle cx="59" cy="38" r="1.6" fill="#f3ecdc" /></g>,
  // a closed box with a star inlaid in its lid
  star: (f) => <g><rect x="29" y="44" width="42" height="26" rx="3" fill="#8a5a2c" stroke="#4a2a10" strokeWidth="1.6" />
    <path d="M27 44 L50 34 L73 44Z" fill="#a8743e" stroke="#4a2a10" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M50 46 L53 53.6 L61 54 L54.8 58.8 L57 66.6 L50 62.2 L43 66.6 L45.2 58.8 L39 54 L47 53.6Z" fill={f} stroke={BRASS_DK} strokeWidth=".8" /></g>,
  // every ending: one path that forks again and again, a lit lamp at each end
  ends: (f) => { const tips: [number, number][] = [[30, 36], [40, 30], [50, 28], [60, 30], [70, 36], [74, 48], [26, 48]];
    return <g transform="translate(0 5)"><path d="M50 70 V56" stroke={f} strokeWidth="3.4" strokeLinecap="round" />
      {tips.map(([x, y], i) => <path key={i} d={`M50 56 Q${(50 + x) / 2} ${(56 + y) / 2 + 6} ${x} ${y}`} fill="none" stroke={f} strokeWidth="2.2" strokeLinecap="round" />)}
      {tips.map(([x, y], i) => <circle key={`d${i}`} cx={x} cy={y} r="3.3" fill="#ffd86b" stroke={BRASS_DK} strokeWidth="1" />)}</g>; },
  // every thread: five people, every one joined
  map: (f) => { const pts = [0, 1, 2, 3, 4].map((i) => { const a = ((i * 72 - 90) * Math.PI) / 180; return [50 + 17 * Math.cos(a), 54 + 17 * Math.sin(a)] as const; });
    return <g>{pts.flatMap((p, i) => pts.slice(i + 1).map((q, j) => <line key={`${i}-${j}`} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={f} strokeWidth="1.6" opacity=".85" />))}
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#f3ecdc" stroke={BRASS_DK} strokeWidth="1.6" />)}</g>; },
};
