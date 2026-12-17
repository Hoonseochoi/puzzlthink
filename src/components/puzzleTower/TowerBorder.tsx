"use client";

import { type ReactNode, useEffect, useId, useState } from 'react';
import { getSupabase } from '@/lib/supabase';

/**
 * 퍼즐의 탑 테두리: a ring round the profile icon of players who climbed the tower, one tier per 5 floors cleared
 * (5F → tier 1 … 100F → tier 20). Pure SVG drawn over the icon like the 후원자 커버 (SupporterCover), which wins when a
 * player has both. Five looks of four steps each; the steps add notches, spires and gems:
 * - 1–4   a thin stone ring (slate, granite), then bronze; dots on the band from step 2
 * - 5–8   bronze / copper, then steel: a double ring with the tower's floors notched between the two
 * - 9–12  silver, then jade: a bevelled band, notches, small spires on top (one, then three)
 * - 13–16 gold with gems round the band (4 → 8), three spires and a soft glow
 * - 17–19 radiant (sunlit gold, rose gold, diamond): light rays outside the band, gems, a slowly turning sparkle
 * - 20    (100F) the crowning ring: a prismatic gold band, a prism halo, rays, a tall spire crest with a glowing beacon
 * Under 28px only a plain coloured ring is drawn (no detail, no motion).
 */

const MAX_TIER = 20;
const clampTier = (n: unknown) => Math.max(0, Math.min(MAX_TIER, Math.floor(Number(n) || 0)));

// Nicknames with a tower border and their tier, fetched once per page load and shared by every avatar.
let tiersPromise: Promise<Map<string, number>> | null = null;
const listeners = new Set<() => void>();
function loadTiers() {
  tiersPromise ??= (async () => {
    const map = new Map<string, number>();
    const supabase = getSupabase();
    if (!supabase) return map;
    try {
      // A missing RPC (not deployed yet) answers with an error: no borders, then.
      const { data, error } = await supabase.rpc('tower_border_names');
      if (error || !Array.isArray(data)) return map;
      for (const r of data as { nickname: string; tier: number }[]) {
        const t = clampTier(r.tier);
        if (r.nickname && t > 0) map.set(r.nickname, t);
      }
    } catch { /* offline: no borders */ }
    return map;
  })();
  return tiersPromise;
}
/** Call after a player's tower border changes (a new floor cleared): every avatar on the page redraws. */
export function refreshTowerBorders() {
  tiersPromise = null;
  listeners.forEach((fn) => fn());
}

/** This nickname's tower border tier (0 = none). `skip` (a preview) never looks it up. */
export function useTowerBorder(name: string, skip = false): number {
  const [tier, setTier] = useState(0);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((v) => v + 1);
    listeners.add(bump);
    return () => { listeners.delete(bump); };
  }, []);
  useEffect(() => {
    if (skip || !name) return;
    let alive = true;
    loadTiers().then((m) => { if (alive) setTier(m.get(name) ?? 0); });
    return () => { alive = false; };
  }, [name, skip, version]);
  return skip ? 0 : tier;
}

/** The share of the box the icon keeps inside the tower border. */
export const TOWER_INNER = 0.79;

/** The floor a tier is earned at (tier 1 → 5F … tier 20 → 100F). */
export const towerBorderFloor = (tier: number) => clampTier(tier) * 5;

// ─── drawing ────────────────────────────────────────────────────────────────────────────────────────────────

const C = 50, RB = 45;
const f1 = (n: number) => Math.round(n * 10) / 10;
const pt = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return [f1(C + r * Math.cos(a)), f1(C + r * Math.sin(a))] as const; };
/** Angles (0 = top, clockwise) of n marks spread evenly, starting at `from`. */
const spread = (n: number, from = 0) => Array.from({ length: n }, (_, i) => from + (i * 360) / n);
const ticks = (n: number, r0: number, r1: number, from = 0) => spread(n, from).map((a) => { const [x0, y0] = pt(a, r0), [x1, y1] = pt(a, r1); return `M${x0} ${y0}L${x1} ${y1}`; }).join('');
const spark = (x: number, y: number, s: number) => `M${x} ${f1(y - s)}L${f1(x + s * 0.28)} ${f1(y - s * 0.28)}L${f1(x + s)} ${y}L${f1(x + s * 0.28)} ${f1(y + s * 0.28)}L${x} ${f1(y + s)}L${f1(x - s * 0.28)} ${f1(y + s * 0.28)}L${f1(x - s)} ${y}L${f1(x - s * 0.28)} ${f1(y - s * 0.28)}Z`;
const gem = (x: number, y: number, s: number) => `M${x} ${f1(y - s)}L${f1(x + s * 0.75)} ${y}L${x} ${f1(y + s)}L${f1(x - s * 0.75)} ${y}Z`;
const rays = (n: number, r0: number, r1: number, half: number) => spread(n, 180 / n).map((a) => {
  const [x0, y0] = pt(a - half, r0), [x1, y1] = pt(a, r1), [x2, y2] = pt(a + half, r0);
  return `M${x0} ${y0}L${x1} ${y1}L${x2} ${y2}Z`;
}).join('');

type Tone = { c: [string, string, string]; gem?: string; rays?: string };
/** Each tier's metal (highlight · mid · shadow), and its gems / rays where it has them. */
const TONES: Tone[] = [
  { c: ['#e8ebef', '#9aa3af', '#59616d'] }, // 1 slate
  { c: ['#e2ddd4', '#8f877c', '#4f4840'] }, // 2 granite
  { c: ['#ffe3c8', '#cf8f55', '#7a4418'] }, // 3 light bronze
  { c: ['#ffd6ae', '#b86e32', '#5e300c'] }, // 4 bronze
  { c: ['#ffdcb8', '#c27a3c', '#6a3510'] }, // 5 bronze
  { c: ['#ffd2bc', '#cf6438', '#6e2410'] }, // 6 copper
  { c: ['#eef2f7', '#8b97a8', '#3f4856'] }, // 7 steel
  { c: ['#ffffff', '#a9b5c6', '#4b586a'] }, // 8 polished steel
  { c: ['#ffffff', '#ccd4df', '#6d788b'] }, // 9 silver
  { c: ['#ffffff', '#dbe2ec', '#7d889b'] }, // 10 bright silver
  { c: ['#dcffee', '#46c993', '#0e6040'] }, // 11 jade
  { c: ['#eafff6', '#2fbf86', '#0a4f35'] }, // 12 deep jade
  { c: ['#fff6cf', '#e9c158', '#9a6c10'], gem: '#ff4d6d' }, // 13 pale gold, rubies
  { c: ['#fff3b8', '#f2c53d', '#a8740c'], gem: '#4f8bff' }, // 14 gold, sapphires
  { c: ['#fff0a8', '#f0b52a', '#94600a'], gem: '#2fd48f' }, // 15 rich gold, emeralds
  { c: ['#fff6d8', '#f5bf4a', '#9c5f0e'], gem: '#c08bff' }, // 16 royal gold, amethysts
  { c: ['#fffbe6', '#ffd24a', '#b07a0a'], gem: '#ff4d6d', rays: '#ffc93c' }, // 17 sunlit gold
  { c: ['#fff2ec', '#f2a28a', '#9a4a32'], gem: '#7fe8ff', rays: '#ffb3a0' }, // 18 rose gold
  { c: ['#ffffff', '#d6f1ff', '#6d93c4'], gem: '#ff9ad5', rays: '#bfefff' }, // 19 diamond
  { c: ['#fffdf0', '#ffd860', '#b57a0c'], gem: '#7cf3ff', rays: '#ffc21f' }, // 20 prismatic gold
];

/** Scales a group about the top of the band (C, 5), so a spire keeps standing on the band. */
const atTop = (s: number) => (s === 1 ? '' : ` translate(${f1(C * (1 - s))} ${f1(5 * (1 - s))}) scale(${s})`);

/** A small spire standing on the band at the top, turned to `deg`; `s` scales it. */
function Spire({ deg, s, fill, line, tip }: { deg: number; s: number; fill: string; line: string; tip?: string }) {
  return (
    <g transform={`rotate(${deg} ${C} ${C})${atTop(s)}`}>
      <rect x={C - 3.4} y="2.5" width="6.8" height="7.5" fill={fill} stroke={line} strokeWidth="1" />
      <path d={`M${C - 4.6} 2.9L${C} -5.5L${C + 4.6} 2.9Z`} fill={fill} stroke={line} strokeWidth="1" strokeLinejoin="round" />
      <rect x={C - 0.9} y="4.9" width="1.8" height="3" rx=".9" fill={tip ?? line} fillOpacity={tip ? 1 : 0.6} />
    </g>
  );
}

/** The crowning crest of tier 20: a two-stage spire with a jewel and a star beacon that pulses. */
function Crest({ fill, line, gemC, motion }: { fill: string; line: string; gemC: string; motion: boolean }) {
  return (
    <g transform={atTop(0.95).trim()}>
      <circle cx={C} cy="-12.5" r="5" fill="#fff6c2" opacity=".5">
        {motion && <animate attributeName="r" values="4.5;7.5;4.5" dur="2.4s" repeatCount="indefinite" />}
        {motion && <animate attributeName="opacity" values=".65;.2;.65" dur="2.4s" repeatCount="indefinite" />}
      </circle>
      <rect x={C - 5.5} y="1" width="11" height="8" fill={fill} stroke={line} strokeWidth="1" />
      <rect x={C - 7} y="-0.4" width="14" height="2.6" rx=".8" fill={fill} stroke={line} strokeWidth=".9" />
      <rect x={C - 3.6} y="-5" width="7.2" height="4.8" fill={fill} stroke={line} strokeWidth="1" />
      <path d={`M${C - 5} -4.6L${C} -11L${C + 5} -4.6Z`} fill={fill} stroke={line} strokeWidth="1" strokeLinejoin="round" />
      <path d={gem(C, 5, 2.4)} fill={gemC} stroke="#ffffff" strokeWidth=".7" />
      <path d={spark(C, -12.5, 3.4)} fill="#fffbe6" stroke="#d9901c" strokeWidth=".6" />
    </g>
  );
}

/**
 * The tower border, drawn over a box of `size` (the icon sits inside at TOWER_INNER), for a tier of 1–20.
 * Spires and rays reach a little past the box.
 */
export function TowerBorderRing({ size, tier }: { size: number; tier: number }) {
  const id = useId().replace(/:/g, '');
  const t = clampTier(tier);
  if (!t) return null;
  const tone = TONES[t - 1];
  const [hi, mid, lo] = tone.c;
  const look = Math.ceil(t / 4); // 1…5
  const step = ((t - 1) % 4) + 1; // 1…4
  const top = t === MAX_TIER;
  const svg = (children: ReactNode) => (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden className="pointer-events-none absolute inset-0 overflow-visible">{children}</svg>
  );
  if (size < 28) return svg(<><circle cx={C} cy={C} r={RB} fill="none" stroke={mid} strokeWidth="5.5" /><circle cx={C} cy={C} r={RB + 2.8} fill="none" stroke={lo} strokeWidth="1.2" /></>);

  const band = `url(#tbm${id})`;
  const prism = `url(#tbp${id})`;
  const bw = [3.2, 0, 4.4, 5, 5.6][look - 1];
  const spires = top ? [-24, 24] : look >= 4 || (look === 3 && step >= 3) ? [-24, 24, 0] : look === 3 ? [0] : [];
  const gemCount = look === 4 ? [4, 6, 8, 8][step - 1] : look === 5 ? 8 : 0;
  // Gems sit round the band but leave the top (where the spires stand) clear.
  const gems = spread(gemCount, 180 / gemCount).filter((a) => !spires.length || Math.abs(((a + 180) % 360) - 180) > 30);
  return svg(
    <>
      <defs>
        <linearGradient id={`tbm${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={hi} /><stop offset="50%" stopColor={mid} /><stop offset="100%" stopColor={lo} /></linearGradient>
        {top && (
          <linearGradient id={`tbp${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff9ad5" /><stop offset="25%" stopColor="#ffe680" /><stop offset="50%" stopColor="#8ff5d2" /><stop offset="75%" stopColor="#8ec5ff" /><stop offset="100%" stopColor="#c9a2ff" />
          </linearGradient>
        )}
      </defs>

      {/* glow and rays behind the band (gold and radiant tiers) */}
      {look >= 4 && <circle cx={C} cy={C} r={RB} fill="none" stroke={top ? '#ffd76a' : tone.rays ?? mid} strokeWidth={look === 5 ? 12 : 9} strokeOpacity={look === 5 ? 0.3 : 0.2} />}
      {tone.rays && <path d={rays(top ? 24 : 12 + (step - 1) * 4, RB + 3, RB + (top ? 11 : 9), top ? 3 : 3.4)} fill={tone.rays} opacity=".6" />}
      {top && <circle cx={C} cy={C} r={RB + 6.5} fill="none" stroke={prism} strokeWidth="1.8" strokeOpacity=".85" />}

      {look === 2 ? (
        // a double ring with the floors notched between
        <>
          <circle cx={C} cy={C} r="46.4" fill="none" stroke={band} strokeWidth="2.6" />
          <circle cx={C} cy={C} r="41.6" fill="none" stroke={band} strokeWidth="1.8" />
          <path d={ticks(8 + step * 4, 42.4, 45.2, 180 / (8 + step * 4))} stroke={mid} strokeWidth="1.5" />
          <circle cx={C} cy={C} r="47.9" fill="none" stroke={lo} strokeOpacity=".7" strokeWidth=".6" />
        </>
      ) : (
        <>
          <circle cx={C} cy={C} r={RB} fill="none" stroke={top ? prism : band} strokeWidth={bw} />
          {look >= 3 && <circle cx={C} cy={C} r={RB + bw / 2} fill="none" stroke={top ? '#b57a0c' : lo} strokeWidth=".8" />}
          {look >= 3 && <circle cx={C} cy={C} r={RB - bw / 2} fill="none" stroke={top ? '#fffbe6' : hi} strokeWidth=".8" />}
          {look === 1 && step > 1 && spread((step - 1) * 4, 45).map((a) => { const [x, y] = pt(a, RB); return <circle key={a} cx={x} cy={y} r=".95" fill={hi} />; })}
          {look >= 3 && <path d={ticks(16, RB - bw / 2 + 0.4, RB + bw / 2 - 0.4, 11.25)} stroke={lo} strokeOpacity=".55" strokeWidth=".9" />}
        </>
      )}

      {gems.map((a) => { const [x, y] = pt(a, RB); return <path key={a} d={gem(x, y, look === 5 ? 3 : 2.6)} fill={tone.gem} stroke="#ffffff" strokeWidth=".7" />; })}
      {spires.map((a) => <Spire key={a} deg={a} s={a === 0 ? 1.3 : 1} fill={band} line={lo} tip={look >= 4 ? tone.gem : undefined} />)}
      {top && <Crest fill={band} line="#7a5206" gemC={tone.gem!} motion />}

      {look === 5 && (
        <g>
          {spread(3, 60).map((a) => { const [x, y] = pt(a, RB + 4.5); return <path key={a} d={spark(x, y, top ? 4 : 3.4)} fill="#ffffff" stroke={lo} strokeWidth=".5" />; })}
          <animateTransform attributeName="transform" type="rotate" from={`0 ${C} ${C}`} to={`360 ${C} ${C}`} dur="16s" repeatCount="indefinite" />
        </g>
      )}
    </>,
  );
}
