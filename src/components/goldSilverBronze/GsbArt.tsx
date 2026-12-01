import { useId } from 'react';
import type { GsbColor } from '@/lib/goldSilverBronze';

/*
 * 금은동's pieces in the site's stone language: a round glossy 바둑알 with two eyes and a drop shadow made of a second
 * circle (never a blur). Pure SVG with one small <defs> each, so the same drawing serves the table, the home tile and
 * the OG image (the *Art functions take a fixed id and use no hooks).
 *
 * - Metal stones: gold / silver / bronze, each with real metal sheen (a three-stop body, a hot specular, a cool rim
 *   light), weight pips at the bottom (3 · 2 · 1) and one trait — gold a sparkle, silver a crescent glint, bronze a
 *   couple of patina freckles. No ribbons, rims of text or anything medal-like.
 * - Chip: the table's token (in-game chips, never 피스): a flat disc in walnut and brass.
 * - Cloche: the lid over a hand on the scale until the showdown.
 * - Coach 추추: a white stone wearing a little brass balance-weight for a cap, and a bow tie.
 */

export const METAL: Record<GsbColor, { hi: string; mid: string; lo: string; rim: string; eye: string; glow: string; text: string }> = {
  gold: { hi: '#fff6cf', mid: '#f2c14e', lo: '#8a5a0c', rim: '#5e3c05', eye: '#2b1a02', glow: '#ffd76a', text: '#ffd76a' },
  silver: { hi: '#ffffff', mid: '#c7cfda', lo: '#5f6a7a', rim: '#3d4653', eye: '#1c2129', glow: '#e6edf7', text: '#dfe6f0' },
  bronze: { hi: '#ffd8ae', mid: '#c97a3d', lo: '#6a3417', rim: '#43200c', eye: '#241005', glow: '#f0a466', text: '#f0a466' },
};
const PIPS: Record<GsbColor, number> = { gold: 3, silver: 2, bronze: 1 };

type StoneProps = { color: GsbColor; size?: number; face?: 'open' | 'happy' | 'shut'; pips?: boolean; className?: string; title?: string };

export function GsbStone(props: StoneProps) {
  return stoneArt(useId().replace(/:/g, ''), props);
}

/** A metal 바둑알, with a fixed gradient id (for the OG image, which renders without hooks). */
export function stoneArt(id: string, { color, size = 32, face = 'open', pips = true, className, title }: StoneProps) {
  const m = METAL[color];
  const cx = 50, cy = 52, r = 40;
  const n = PIPS[color];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`block shrink-0 ${className ?? ''}`} style={{ overflow: 'visible' }} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <radialGradient id={`gb${id}`} cx="34%" cy="28%" r="80%">
          <stop offset="0%" stopColor={m.hi} /><stop offset="42%" stopColor={m.mid} /><stop offset="100%" stopColor={m.lo} />
        </radialGradient>
        <linearGradient id={`gr${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" /><stop offset="70%" stopColor="#ffffff" stopOpacity="0" /><stop offset="100%" stopColor={m.hi} stopOpacity=".55" />
        </linearGradient>
      </defs>
      <circle cx={cx} cy={cy + 4} r={r} fill="rgba(0,0,0,.32)" />
      <circle cx={cx} cy={cy} r={r} fill={`url(#gb${id})`} stroke={m.rim} strokeWidth="2.4" />
      {/* Rim light from the table below, and the hot specular of the lamp above. */}
      <circle cx={cx} cy={cy} r={r - 2.5} fill={`url(#gr${id})`} />
      <ellipse cx="36" cy="27" rx="15" ry="7" fill="#ffffff" opacity={color === 'bronze' ? 0.45 : 0.7} transform="rotate(-28 36 27)" />
      <circle cx="27" cy="38" r="2.6" fill="#ffffff" opacity=".8" />
      {face === 'shut' ? (
        <g stroke={m.eye} strokeWidth="3.6" strokeLinecap="round" fill="none"><path d="M33 47 q4.6 3.6 9.2 0" /><path d="M57.8 47 q4.6 3.6 9.2 0" /></g>
      ) : face === 'happy' ? (
        <g stroke={m.eye} strokeWidth="3.8" strokeLinecap="round" fill="none"><path d="M33 49 q4.6 -6 9.2 0" /><path d="M57.8 49 q4.6 -6 9.2 0" /></g>
      ) : (
        <g>
          <rect x="33.6" y="37.5" width="8.4" height="15" rx="4.2" fill={m.eye} />
          <rect x="58" y="37.5" width="8.4" height="15" rx="4.2" fill={m.eye} />
          <circle cx="36" cy="41" r="1.6" fill="#fff" opacity=".9" /><circle cx="60.4" cy="41" r="1.6" fill="#fff" opacity=".9" />
        </g>
      )}
      {pips && (
        <g fill={m.lo} opacity=".75">
          {Array.from({ length: n }, (_, i) => <circle key={i} cx={50 + (i - (n - 1) / 2) * 9} cy="74" r="3" />)}
        </g>
      )}
      {color === 'gold' && <path d="M80 14 l3 7.5 7.5 3 -7.5 3 -3 7.5 -3 -7.5 -7.5 -3 7.5 -3z" fill="#fff8d6" stroke="#c08b14" strokeWidth="1.2" />}
      {color === 'silver' && <path d="M22 28 a32 32 0 0 1 22 -14" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" opacity=".85" />}
      {color === 'bronze' && <g fill="#5fa58e" opacity=".55"><circle cx="71" cy="60" r="2.6" /><circle cx="76" cy="54" r="1.7" /><circle cx="25" cy="63" r="1.9" /></g>}
    </svg>
  );
}

export function GsbChip({ size = 18, className }: { size?: number; className?: string }) {
  return chipArt(useId().replace(/:/g, ''), size, className);
}
/** The table's chip: walnut and brass, a small stone in the middle. Not 피스. */
export function chipArt(id: string, size = 18, className?: string) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} className={`block shrink-0 ${className ?? ''}`} style={{ overflow: 'visible' }} aria-hidden>
      <defs>
        <radialGradient id={`cg${id}`} cx="40%" cy="32%" r="75%"><stop offset="0%" stopColor="#ffe9a8" /><stop offset="55%" stopColor="#d9a43a" /><stop offset="100%" stopColor="#7a5210" /></radialGradient>
      </defs>
      <circle cx="20" cy="22" r="17" fill="rgba(0,0,0,.35)" />
      <circle cx="20" cy="20" r="17" fill={`url(#cg${id})`} stroke="#4a3208" strokeWidth="1.6" />
      <circle cx="20" cy="20" r="12.2" fill="#3a2614" stroke="#f6d27a" strokeWidth="1.4" strokeDasharray="3.2 2.6" />
      <circle cx="20" cy="20" r="5.4" fill="#f4e7c8" />
      <circle cx="18.4" cy="18.4" r="1.6" fill="#ffffff" opacity=".9" />
    </svg>
  );
}

/** The lid over a hand on the scale (a brass cloche). */
export function Cloche({ width = 64, className }: { width?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 80 52" width={width} height={(width * 52) / 80} className={`block ${className ?? ''}`} style={{ overflow: 'visible' }} aria-hidden>
      <defs>
        <linearGradient id={`cl${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6d4a12" /><stop offset="30%" stopColor="#f6d27a" /><stop offset="52%" stopColor="#fff2c4" /><stop offset="100%" stopColor="#7d5514" />
        </linearGradient>
      </defs>
      <path d="M6 46 Q6 10 40 9 Q74 10 74 46 Z" fill={`url(#cl${id})`} stroke="#4a3208" strokeWidth="1.6" />
      <path d="M16 40 Q17 20 36 16" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="2" y="44" width="76" height="6" rx="3" fill="#b5852a" stroke="#4a3208" strokeWidth="1.4" />
      <circle cx="40" cy="7" r="4.6" fill="#f6d27a" stroke="#4a3208" strokeWidth="1.4" />
      <text x="40" y="38" textAnchor="middle" fontSize="15" fontWeight="900" fill="#4a3208" opacity=".55">?</text>
    </svg>
  );
}

export function CoachStone({ size = 56, mood = 'open', className }: { size?: number; mood?: 'open' | 'happy' | 'wink'; className?: string }) {
  return coachArt(useId().replace(/:/g, ''), size, mood, className);
}
/** 추추, the weighing room's coach: a white 바둑알 with a brass balance-weight cap and a bow tie. */
export function coachArt(id: string, size = 56, mood: 'open' | 'happy' | 'wink' = 'open', className?: string) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`block shrink-0 ${className ?? ''}`} style={{ overflow: 'visible' }} role="img" aria-label="추추">
      <defs>
        <radialGradient id={`ch${id}`} cx="35%" cy="30%" r="78%"><stop offset="0%" stopColor="#ffffff" /><stop offset="60%" stopColor="#e4e6ee" /><stop offset="100%" stopColor="#9ba2b2" /></radialGradient>
        <linearGradient id={`cw${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#7d5514" /><stop offset="45%" stopColor="#ffe9a8" /><stop offset="100%" stopColor="#8a5f17" /></linearGradient>
      </defs>
      <circle cx="50" cy="61" r="36" fill="rgba(0,0,0,.25)" />
      <circle cx="50" cy="57" r="36" fill={`url(#ch${id})`} stroke="#6d7385" strokeWidth="2" />
      <ellipse cx="38" cy="38" rx="11" ry="5" fill="#fff" opacity=".8" transform="rotate(-28 38 38)" />
      {/* The cap: a little 추 (balance weight) with its hook. */}
      <path d="M36 27 L40 11 L60 11 L64 27 Z" fill={`url(#cw${id})`} stroke="#4a3208" strokeWidth="1.8" strokeLinejoin="round" />
      <rect x="33" y="25" width="34" height="5" rx="2.5" fill="#c8962f" stroke="#4a3208" strokeWidth="1.6" />
      <path d="M50 11 v-4 a3.4 3.4 0 1 1 3.4 3.4" fill="none" stroke="#4a3208" strokeWidth="2" strokeLinecap="round" />
      <text x="50" y="23.5" textAnchor="middle" fontSize="9" fontWeight="900" fill="#4a3208">g</text>
      {mood === 'happy' ? (
        <g stroke="#1b1d24" strokeWidth="3.8" strokeLinecap="round" fill="none"><path d="M35 55 q4.6 -6 9.2 0" /><path d="M55.8 55 q4.6 -6 9.2 0" /></g>
      ) : mood === 'wink' ? (
        <g><rect x="35.6" y="44" width="8.4" height="15" rx="4.2" fill="#1b1d24" /><path d="M55.8 53 q4.6 -5 9.2 0" stroke="#1b1d24" strokeWidth="3.8" strokeLinecap="round" fill="none" /></g>
      ) : (
        <g><rect x="35.6" y="44" width="8.4" height="15" rx="4.2" fill="#1b1d24" /><rect x="56" y="44" width="8.4" height="15" rx="4.2" fill="#1b1d24" /></g>
      )}
      <path d="M41 80 L50 76 L59 80 L59 72 L50 76 L41 72 Z" fill="#26406b" stroke="#141f36" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="50" cy="76" r="2.4" fill="#f2c14e" />
    </svg>
  );
}

/** A small static brass scale (entry art, home tile, OG): `tilt` in degrees, right side down when positive. */
export function scaleArt(id: string, { width = 260, tilt = -7, left = [] as GsbColor[], right = [] as GsbColor[], lidRight = true }: { width?: number; tilt?: number; left?: GsbColor[]; right?: GsbColor[]; lidRight?: boolean } = {}) {
  const t = (tilt * Math.PI) / 180;
  const arm = 92;
  const lx = 130 - arm * Math.cos(t), ly = 70 - arm * Math.sin(t);
  const rx = 130 + arm * Math.cos(t), ry = 70 + arm * Math.sin(t);
  const f = (v: number) => Math.round(v * 10) / 10;
  const pile = (cx: number, top: number, list: GsbColor[], key: string) => list.map((c, i) => {
    const row = Math.floor(i / 4), col = i % 4, inRow = Math.min(4, list.length - row * 4);
    return <g key={`${key}${i}`} transform={`translate(${f(cx - 11 + (col - (inRow - 1) / 2) * 17)} ${f(top - 22 - row * 15)})`}>{stoneArt(`${id}${key}${i}`, { color: c, size: 22, pips: false })}</g>;
  });
  const pan = (cx: number, cy: number, list: GsbColor[], key: string, lid: boolean) => (
    <g>
      <path d={`M${f(cx)} ${f(cy - 54)} L${f(cx - 34)} ${f(cy)} M${f(cx)} ${f(cy - 54)} L${f(cx + 34)} ${f(cy)}`} stroke="#c89a3c" strokeWidth="1.6" />
      <path d={`M${f(cx - 40)} ${f(cy)} Q${f(cx)} ${f(cy + 20)} ${f(cx + 40)} ${f(cy)} Z`} fill={`url(#pn${id})`} stroke="#4a3208" strokeWidth="1.6" />
      {!lid && pile(cx, cy + 4, list, key)}
      {lid && <path d={`M${f(cx - 34)} ${f(cy + 1)} Q${f(cx - 34)} ${f(cy - 34)} ${f(cx)} ${f(cy - 35)} Q${f(cx + 34)} ${f(cy - 34)} ${f(cx + 34)} ${f(cy + 1)} Z`} fill={`url(#pl${id})`} stroke="#4a3208" strokeWidth="1.6" />}
    </g>
  );
  return (
    <svg viewBox="0 0 260 230" width={width} height={(width * 230) / 260} style={{ overflow: 'visible' }} aria-hidden>
      <defs>
        <linearGradient id={`pn${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffe9a8" /><stop offset="100%" stopColor="#8a5f17" /></linearGradient>
        <linearGradient id={`pl${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#6d4a12" /><stop offset="35%" stopColor="#f6d27a" /><stop offset="55%" stopColor="#fff2c4" /><stop offset="100%" stopColor="#7d5514" /></linearGradient>
        <linearGradient id={`pb${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#7d5514" /><stop offset="50%" stopColor="#f6d27a" /><stop offset="100%" stopColor="#7d5514" /></linearGradient>
      </defs>
      <ellipse cx="130" cy="214" rx="74" ry="10" fill="rgba(0,0,0,.45)" />
      <path d="M86 212 L174 212 L160 196 L100 196 Z" fill={`url(#pb${id})`} stroke="#4a3208" strokeWidth="1.6" />
      <rect x="124" y="74" width="12" height="124" rx="4" fill={`url(#pb${id})`} stroke="#4a3208" strokeWidth="1.4" />
      <line x1={f(lx)} y1={f(ly)} x2={f(rx)} y2={f(ry)} stroke="#4a3208" strokeWidth="9" strokeLinecap="round" />
      <line x1={f(lx)} y1={f(ly)} x2={f(rx)} y2={f(ry)} stroke="#f2c14e" strokeWidth="5.5" strokeLinecap="round" />
      <circle cx="130" cy="70" r="10" fill="#1a1b21" stroke="#f6d27a" strokeWidth="2.4" />
      <circle cx="126.5" cy="66.5" r="3" fill="#ffffff" opacity=".7" />
      {pan(f(lx), f(ly + 58), left, 'l', false)}
      {pan(f(rx), f(ry + 58), right, 'r', lidRight)}
    </svg>
  );
}
