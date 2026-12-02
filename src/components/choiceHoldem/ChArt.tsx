"use client";

// 초이스 홀덤's drawings: number cards whose pips are little 바둑알 characters (one colour per number, so a glance
// counts them), the card back (a stone split in two: "I split, you choose"), the seven regulars as go stones with
// their traits, and chips.
import { useId, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff, Lock } from 'lucide-react';
import type { ChPersonaId } from '@/lib/choiceHoldemAi';
import { CH_PERSONAS } from '@/lib/choiceHoldemAi';
import { NUMBER_TONE } from './copy';

const PIPS: Record<number, [number, number][]> = {
  1: [[35, 54]],
  2: [[24, 38], [46, 70]],
  3: [[23, 34], [35, 54], [47, 74]],
  4: [[23, 38], [47, 38], [23, 70], [47, 70]],
  5: [[22, 34], [48, 34], [35, 54], [22, 74], [48, 74]],
};

/** One pip: a small glossy go stone with two eyes. */
function PipStone({ x, y, r, v, uid, i }: { x: number; y: number; r: number; v: number; uid: string; i: number }) {
  const tone = NUMBER_TONE[v];
  const gid = `pip-${uid}-${i}`;
  const ew = r * 0.2, eh = r * 0.42;
  return (
    <g>
      <defs>
        <radialGradient id={gid} cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor={tone.stone[0]} /><stop offset="55%" stopColor={tone.stone[1]} /><stop offset="100%" stopColor={tone.stone[2]} /></radialGradient>
      </defs>
      <ellipse cx={x} cy={y + r * 0.18} rx={r} ry={r * 0.96} fill="rgba(0,0,0,.18)" />
      <circle cx={x} cy={y} r={r} fill={`url(#${gid})`} stroke={tone.stone[2]} strokeWidth={0.8} />
      <rect x={x - r * 0.36 - ew / 2} y={y - r * 0.3} width={ew} height={eh} rx={ew / 2} fill={tone.eye} />
      <rect x={x + r * 0.36 - ew / 2} y={y - r * 0.3} width={ew} height={eh} rx={ew / 2} fill={tone.eye} />
      <ellipse cx={x - r * 0.38} cy={y - r * 0.58} rx={r * 0.26} ry={r * 0.13} fill="#fff" opacity={v === 5 ? 0.25 : 0.55} />
    </g>
  );
}

export type CardSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
const WIDTH: Record<CardSize, number> = { xs: 26, sm: 36, md: 50, lg: 62, xl: 76 };

/** A card's face (SVG, 70 × 100). */
export function CardFace({ v }: { v: number }) {
  const uid = useId().replace(/:/g, '');
  const tone = NUMBER_TONE[v];
  const r = v === 1 ? 15 : v <= 3 ? 9.5 : 8.6;
  return (
    <svg viewBox="0 0 70 100" className="block h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`cf-${uid}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fffdf7" /><stop offset="100%" stopColor="#ebe3d1" /></linearGradient>
      </defs>
      <rect x="1" y="1" width="68" height="98" rx="8" fill={`url(#cf-${uid})`} stroke="rgba(0,0,0,.12)" strokeWidth="1.2" />
      <rect x="4.5" y="4.5" width="61" height="91" rx="5.5" fill="none" stroke={tone.ink} strokeOpacity=".22" strokeWidth="1" />
      <text x="10.5" y="21" textAnchor="middle" fontSize="17" fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill={tone.ink}>{v}</text>
      <text x="10.5" y="21" textAnchor="middle" fontSize="17" fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill={tone.ink} transform="rotate(180 35 50)">{v}</text>
      {PIPS[v].map(([x, y], i) => <PipStone key={i} x={x} y={y} r={r} v={v} uid={uid} i={i} />)}
    </svg>
  );
}

/** The back: deep navy, a go stone split in two halves with a gap. */
export function CardBack() {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 70 100" className="block h-full w-full" aria-hidden>
      <defs>
        <linearGradient id={`cb-${uid}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#1d2a4a" /><stop offset="100%" stopColor="#0c1224" /></linearGradient>
        <pattern id={`cbp-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V6" stroke="#4fe3c1" strokeOpacity=".1" strokeWidth="1.4" /></pattern>
        <radialGradient id={`cbw-${uid}`} cx="35%" cy="30%" r="80%"><stop offset="0%" stopColor="#ffffff" /><stop offset="100%" stopColor="#cfc9bb" /></radialGradient>
        <radialGradient id={`cbk-${uid}`} cx="35%" cy="30%" r="80%"><stop offset="0%" stopColor="#5a5e6b" /><stop offset="100%" stopColor="#0a0b0f" /></radialGradient>
        <clipPath id={`cbl-${uid}`}><path d="M0 0H33L37 100H0Z" /></clipPath>
        <clipPath id={`cbr-${uid}`}><path d="M37 0H70V100H41Z" /></clipPath>
      </defs>
      <rect x="1" y="1" width="68" height="98" rx="8" fill={`url(#cb-${uid})`} stroke="#4fe3c1" strokeOpacity=".35" strokeWidth="1.2" />
      <rect x="5" y="5" width="60" height="90" rx="5" fill={`url(#cbp-${uid})`} stroke="#4fe3c1" strokeOpacity=".25" strokeWidth="1" />
      <g transform="translate(-2 0)"><circle cx="35" cy="50" r="15" fill={`url(#cbw-${uid})`} clipPath={`url(#cbl-${uid})`} /></g>
      <g transform="translate(2 0)"><circle cx="35" cy="50" r="15" fill={`url(#cbk-${uid})`} clipPath={`url(#cbr-${uid})`} /></g>
      <rect x="26.6" y="45" width="2.4" height="6" rx="1.2" fill="#22252d" />
      <rect x="40.8" y="45" width="2.4" height="6" rx="1.2" fill="#ffd66b" />
    </svg>
  );
}

/**
 * A card that turns over: `v` null = we do not know it (always the back). `up` false shows the back even when the
 * number is known (a card lying face down). Flipping is a quick rotate unless the player prefers reduced motion.
 */
export function ChCard({ v, up = true, size = 'md', delay = 0, glow, dim = false, lift = false, label, className = '', enter = 'drop' }: {
  v: number | null; up?: boolean; size?: CardSize; delay?: number; glow?: string; dim?: boolean; lift?: boolean; label?: string; className?: string;
  /** How it arrives: dropping in (a deal), turning over from its back (a face-down card that reaches its holder), or as is (it slid here). */
  enter?: 'drop' | 'flip' | 'none';
}) {
  const reduce = useReducedMotion();
  const w = WIDTH[size];
  const showFace = up && v !== null;
  return (
    <motion.span
      initial={reduce || enter !== 'drop' ? false : { y: -14, opacity: 0, scale: 0.9 }}
      animate={{ y: lift ? -8 : 0, opacity: dim ? 0.45 : 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 380, damping: 28, delay }}
      className={`relative inline-block shrink-0 select-none ${className}`} style={{ width: w, height: w * (100 / 70), perspective: 600 }}
      role="img" aria-label={label ?? (showFace ? String(v) : '?')}
    >
      <motion.span
        className="absolute inset-0 block [transform-style:preserve-3d]"
        initial={!reduce && enter === 'flip' && showFace ? { rotateY: 180 } : false}
        animate={{ rotateY: showFace ? 0 : 180 }}
        transition={reduce ? { duration: 0 } : { duration: 0.5, delay: showFace ? delay : 0, ease: [0.3, 0.7, 0.2, 1] }}
      >
        <span className="absolute inset-0 block rounded-[12%] shadow-[0_6px_16px_rgba(0,0,0,.45)] [backface-visibility:hidden]" style={glow ? { boxShadow: `0 0 0 2px ${glow}, 0 0 18px ${glow}` } : undefined}>
          {v !== null && <CardFace v={v} />}
        </span>
        <span className="absolute inset-0 block rounded-[12%] shadow-[0_6px_16px_rgba(0,0,0,.45)] [backface-visibility:hidden] [transform:rotateY(180deg)]" style={glow ? { boxShadow: `0 0 0 2px ${glow}, 0 0 18px ${glow}` } : undefined}>
          <CardBack />
        </span>
      </motion.span>
    </motion.span>
  );
}

/**
 * Who can see a card, as a small pill under it: an open eye when the other side sees it too, a closed eye when only
 * its holder does, a lock on an opponent's card I cannot see.
 */
export function SightTag({ kind, text, compact = false }: { kind: 'shared' | 'mine' | 'hidden'; text: string; compact?: boolean }) {
  const tone = kind === 'shared' ? 'border-[#ffd36b]/40 bg-[#ffd36b]/12 text-[#ffe39a]' : kind === 'mine' ? 'border-(--accent)/45 bg-(--accent)/12 text-(--accent)' : 'border-[#b48cff]/40 bg-[#b48cff]/12 text-[#d9c6ff]';
  return (
    <span title={text} aria-label={text} className={`inline-flex max-w-full items-center gap-0.5 whitespace-nowrap rounded-full border px-1 py-[1px] text-[8.5px] font-black leading-none ${tone}`}>
      {kind === 'shared' ? <Eye size={9} strokeWidth={2.6} /> : kind === 'mine' ? <EyeOff size={9} strokeWidth={2.6} /> : <Lock size={8} strokeWidth={2.8} />}
      {!compact && text}
    </span>
  );
}

// ── the regulars ─────────────────────────────────────────────────────────────────────────────────────────────

function shade(hex: string, t: number) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const m = c.map((x) => Math.round(t > 0 ? x + (255 - x) * t : x * (1 + t)));
  return `#${m.map((x) => x.toString(16).padStart(2, '0')).join('')}`;
}

export type Mood = 'idle' | 'happy' | 'sad' | 'think';

/** Each regular's trait, drawn over (or around) its stone. `under` draws behind the stone (ears, flames). */
const TRAITS: Record<ChPersonaId, { under?: (c: string) => ReactNode; over?: (c: string, id: string) => ReactNode; pattern?: (c: string) => ReactNode }> = {
  // 셈: round wire glasses, a tiny "%" freckle.
  sem: {
    over: () => <><g fill="none" stroke="#ffe08a" strokeWidth="3.2"><circle cx="39.4" cy="43" r="11" /><circle cx="60.6" cy="43" r="11" /><path d="M50.4 42.5 q-.4 -3 -.8 0" /><path d="M28.6 41 l-8 -3M71.4 41 l8 -3" /></g><circle cx="39.4" cy="43" r="11" fill="#fff" opacity=".12" /><circle cx="60.6" cy="43" r="11" fill="#fff" opacity=".12" /><text x="70" y="72" fontSize="11" fontWeight="900" fill="#ffffff" opacity=".55" fontFamily="ui-rounded, system-ui">%</text></>,
  },
  // 바위: granite speckles, a crack, a heavy flat brow.
  bawi: {
    pattern: (c) => <><g fill={shade(c, -0.5)} opacity=".35">{[[28, 66, 2.2], [68, 30, 1.6], [62, 72, 2.6], [36, 26, 1.4], [76, 58, 1.8], [24, 46, 1.4]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} />)}</g><path d="M66 12 l-6 12 l7 6 l-5 10" fill="none" stroke={shade(c, -0.6)} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></>,
    over: (c) => <path d="M31 31 H46 M54 31 H69" stroke={shade(c, -0.65)} strokeWidth="5" strokeLinecap="round" />,
  },
  // 불씨: a flame tuft on top, fierce slanted brows.
  bulssi: {
    under: () => <><path d="M50 -4 C60 8 66 12 60 24 C70 18 72 8 70 2 C80 12 78 26 68 32 H32 C22 26 22 14 30 6 C30 14 34 18 40 20 C36 10 42 2 50 -4Z" fill="#ffb02e" /><path d="M50 6 C56 14 58 18 54 26 C60 22 62 16 61 12 C66 18 64 26 58 30 H42 C36 26 37 20 41 16 C42 20 45 22 47 22 C45 16 47 10 50 6Z" fill="#fff1a8" /></>,
    over: (c) => <path d="M31 30 L46 35 M69 30 L54 35" stroke={shade(c, -0.65)} strokeWidth="4.2" strokeLinecap="round" />,
  },
  // 여우: fox ears behind the stone, one sly half-closed eye, whisker marks.
  yeou: {
    under: (c) => <><path d="M14 30 L22 -2 L44 16Z" fill={shade(c, -0.15)} stroke={shade(c, -0.55)} strokeWidth="2" strokeLinejoin="round" /><path d="M86 30 L78 -2 L56 16Z" fill={shade(c, -0.15)} stroke={shade(c, -0.55)} strokeWidth="2" strokeLinejoin="round" /><path d="M21 22 L24 6 L35 15Z M79 22 L76 6 L65 15Z" fill="#fff4e0" /></>,
    over: (c) => <><path d="M20 62 h9 M20 67 h8 M80 62 h-9 M80 67 h-8" stroke={shade(c, -0.55)} strokeWidth="1.8" strokeLinecap="round" /><path d="M35 70 q15 9 30 0" fill="#fff4e0" opacity=".55" /></>,
  },
  // 거미: a web over the stone and a little spider dangling on a thread.
  geomi: {
    pattern: () => <g fill="none" stroke="#ffffff" strokeOpacity=".28" strokeWidth="1.2"><path d="M50 4 V96 M4 50 H96 M17 17 L83 83 M83 17 L17 83" /><circle cx="50" cy="50" r="14" /><circle cx="50" cy="50" r="27" /><circle cx="50" cy="50" r="40" /></g>,
    over: () => <><path d="M82 -2 V22" stroke="#ffffff" strokeOpacity=".7" strokeWidth="1" /><circle cx="82" cy="26" r="4.6" fill="#1b1230" /><path d="M77 22 l-4 -3 M77 26 l-5 0 M77 30 l-4 3 M87 22 l4 -3 M87 26 l5 0 M87 30 l4 3" stroke="#1b1230" strokeWidth="1.4" strokeLinecap="round" /></>,
  },
  // 콩: a sprout with two leaves, pink cheeks.
  kong: {
    under: () => <><path d="M50 8 V-2" stroke="#2f8f3a" strokeWidth="3.4" strokeLinecap="round" /><path d="M50 0 C40 -8 30 -4 30 4 C38 6 46 4 50 0Z" fill="#64d26a" stroke="#2f8f3a" strokeWidth="1.6" /><path d="M50 -2 C60 -10 72 -6 72 2 C64 6 54 4 50 -2Z" fill="#8be37a" stroke="#2f8f3a" strokeWidth="1.6" /></>,
    over: () => <><ellipse cx="28" cy="60" rx="6.5" ry="4" fill="#ff8fa3" opacity=".7" /><ellipse cx="72" cy="60" rx="6.5" ry="4" fill="#ff8fa3" opacity=".7" /></>,
  },
  // 방울: a little bell on a ribbon, a nervous sweat drop.
  bangul: {
    over: () => <><path d="M37 -1 L50 7 L63 -1 L60 11 H40Z" fill="#ff7aa8" stroke="#a8325f" strokeWidth="1.6" strokeLinejoin="round" /><circle cx="50" cy="10" r="7.4" fill="#ffd54a" stroke="#8a6200" strokeWidth="1.6" /><path d="M45 10 h10" stroke="#8a6200" strokeWidth="1.3" /><circle cx="50" cy="13.4" r="1.4" fill="#8a6200" /><path d="M79 30 q-6 9 -0.6 12.6 q5.6 -3.6 0.6 -12.6Z" fill="#bff4ff" stroke="#3fa8c0" strokeWidth="1.4" /></>,
  },
};

/** One of the seven regulars: the site's 바둑알 with two eyes, in its colour, with its trait. */
export function PersonaStone({ id, size = 48, mood = 'idle', className = '' }: { id: ChPersonaId; size?: number; mood?: Mood; className?: string }) {
  const uid = useId().replace(/:/g, '');
  const p = CH_PERSONAS[id];
  const c = p.color;
  const trait = TRAITS[id];
  const eye = id === 'bawi' ? '#f3f5f8' : '#ffffff';
  const eyes = (() => {
    if (mood === 'happy') return <g fill="none" stroke={eye} strokeWidth="4.2" strokeLinecap="round"><path d="M34 46 q5.4 -7 10.8 0" /><path d="M55.2 46 q5.4 -7 10.8 0" /></g>;
    if (mood === 'sad') return <><rect x="35" y="41" width="9" height="12" rx="4.5" fill={eye} /><rect x="56" y="41" width="9" height="12" rx="4.5" fill={eye} /><path d="M33 37 l11 -4 M67 37 l-11 -4" stroke={shade(c, -0.6)} strokeWidth="3" strokeLinecap="round" /></>;
    const dx = mood === 'think' ? 3.5 : 0;
    if (id === 'yeou') return <><rect x={35 + dx} y="35" width="9" height="16" rx="4.5" fill={eye} /><path d={`M${55 + dx} 45 q5 -4 10 0`} stroke={eye} strokeWidth="4" strokeLinecap="round" fill="none" /></>;
    return <><rect x={35 + dx} y="34" width="9" height="17" rx="4.5" fill={eye} /><rect x={56 + dx} y="34" width="9" height="17" rx="4.5" fill={eye} /></>;
  })();
  return (
    <svg viewBox="-6 -10 112 116" width={size} height={size * (116 / 112)} className={`block shrink-0 overflow-visible ${className}`} role="img" aria-label={p.nameEn}>
      <defs>
        <radialGradient id={`ps-${uid}`} cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor={shade(c, 0.5)} /><stop offset="55%" stopColor={c} /><stop offset="100%" stopColor={shade(c, -0.5)} /></radialGradient>
        <clipPath id={`psc-${uid}`}><circle cx="50" cy="50" r="46" /></clipPath>
      </defs>
      {trait.under?.(c)}
      <ellipse cx="50" cy="55" rx="46" ry="44" fill="rgba(0,0,0,.25)" />
      <circle cx="50" cy="50" r="46" fill={`url(#ps-${uid})`} stroke={shade(c, -0.6)} strokeWidth="2" />
      <g clipPath={`url(#psc-${uid})`}>{trait.pattern?.(c)}</g>
      <ellipse cx="34" cy="22" rx="13" ry="6.5" fill="#fff" opacity=".35" />
      {eyes}
      {trait.over?.(c, uid)}
    </svg>
  );
}

/** A chip: a round token with notches (in-game chips, not 피스). */
export function Chip({ size = 16, tone = '#ffd36b' }: { size?: number; tone?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="block shrink-0" aria-hidden>
      <circle cx="12" cy="12.8" r="10" fill="rgba(0,0,0,.35)" />
      <circle cx="12" cy="12" r="10" fill={tone} stroke={shade(tone, -0.55)} strokeWidth="1.2" />
      <circle cx="12" cy="12" r="6.2" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" strokeDasharray="2.4 2.4" />
      {[0, 60, 120, 180, 240, 300].map((a) => <rect key={a} x="11" y="2.2" width="2" height="3" rx=".6" fill="#fff" opacity=".85" transform={`rotate(${a} 12 12)`} />)}
    </svg>
  );
}

/** A little stack of chips whose height follows the amount. */
export function ChipStack({ n, max = 8 }: { n: number; max?: number }) {
  const count = Math.max(1, Math.min(max, Math.ceil(n / 3)));
  return (
    <span className="relative inline-block" style={{ width: 18, height: 18 + count * 3 }}>
      {Array.from({ length: count }, (_, i) => <span key={i} className="absolute left-0" style={{ bottom: i * 3 }}><Chip size={18} tone={i % 3 === 2 ? '#4fe3c1' : '#ffd36b'} /></span>)}
    </span>
  );
}
