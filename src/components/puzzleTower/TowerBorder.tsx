"use client";

import { type ReactNode, useEffect, useId, useState } from 'react';
import { getSupabase } from '@/lib/supabase';

/**
 * 퍼즐의 탑 테두리: a ring round the profile icon of players who climbed the tower, one tier per 5 floors cleared
 * (5F → tier 1 … 100F → tier 20). Pure SVG drawn over the icon like the 후원자 커버 (SupporterCover), which wins when a
 * player has both. The tower's theme is the night sky, so the ring climbs from starlight to a galaxy; five looks of
 * four steps each:
 * - 1–4   starlight: a thin night-blue ring with 1 → 4 silver stars on it
 * - 5–8   orbit: a second, outer orbit ring with a small planet on it (a second moon, more stars, a ringed planet)
 * - 9–12  moon halo: a silver band in a soft silver glow with a crescent moon on it (gold from 11), more stars
 * - 13–16 constellation: a gold band with 4 → 7 stars joined by thin lines round it, a gold glow at 16
 * - 17–19 radiant galaxy (violet, rose, starlight blue): a nebula glow, rays, and sparkles that slowly turn
 * - 20    (100F) the crowning ring: a gold-and-silver band in a violet-and-gold galaxy halo, rays, and a crest of a
 *         full moon with a pulsing halo between a gold and a silver star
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
const spark = (x: number, y: number, s: number) => `M${x} ${f1(y - s)}L${f1(x + s * 0.26)} ${f1(y - s * 0.26)}L${f1(x + s)} ${y}L${f1(x + s * 0.26)} ${f1(y + s * 0.26)}L${x} ${f1(y + s)}L${f1(x - s * 0.26)} ${f1(y + s * 0.26)}L${f1(x - s)} ${y}L${f1(x - s * 0.26)} ${f1(y - s * 0.26)}Z`;
const rays = (n: number, r0: number, r1: number, half: number) => spread(n, 180 / n).map((a) => {
  const [x0, y0] = pt(a - half, r0), [x1, y1] = pt(a, r1), [x2, y2] = pt(a + half, r0);
  return `M${x0} ${y0}L${x1} ${y1}L${x2} ${y2}Z`;
}).join('');
/** A crescent of radius r at (x, y), lit on its upper right. */
const crescent = (x: number, y: number, r: number) => {
  const x2 = x - r * 0.42, y2 = y + r * 0.3, r2 = r * 0.9;
  const d = Math.hypot(x2 - x, y2 - y), a = (r * r - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(r * r - a * a);
  const ux = (x2 - x) / d, uy = (y2 - y) / d, px = x + a * ux, py = y + a * uy;
  const p1 = `${f1(px - h * uy)} ${f1(py + h * ux)}`, p2 = `${f1(px + h * uy)} ${f1(py - h * ux)}`;
  return `M${p1}A${f1(r)} ${f1(r)} 0 1 1 ${p2}A${f1(r2)} ${f1(r2)} 0 0 0 ${p1}Z`;
};

type Tone = { c: [string, string, string]; star: string; glow?: string; rays?: string };
/** Each tier's band (highlight · mid · shadow), its stars, and its glow / rays where it has them. */
const TONES: Tone[] = [
  { c: ['#8a9ac4', '#3a4870', '#141a32'], star: '#ffffff' }, // 1 starlight
  { c: ['#8ea2d0', '#384c80', '#121a3a'], star: '#ffffff' }, // 2
  { c: ['#94aade', '#3a5296', '#111a44'], star: '#ffffff' }, // 3
  { c: ['#9cb4ec', '#3e5aa8', '#121c4e'], star: '#fff6d6' }, // 4
  { c: ['#a6bcf2', '#3a58b0', '#101c4c'], star: '#ffffff' }, // 5 orbit
  { c: ['#acc2ff', '#4060c4', '#122058'], star: '#ffffff' }, // 6
  { c: ['#b8bcff', '#5462d0', '#1a1d64'], star: '#ffffff' }, // 7
  { c: ['#c8beff', '#6a5ed8', '#22186e'], star: '#fff6d6' }, // 8
  { c: ['#ffffff', '#b4c0de', '#4e5d88'], star: '#ffffff', glow: '#dfe8ff' }, // 9 moon halo
  { c: ['#ffffff', '#c0cae8', '#54638e'], star: '#ffffff', glow: '#dfe8ff' }, // 10
  { c: ['#ffffff', '#ccd5f0', '#5c6a96'], star: '#fff6d6', glow: '#e8eeff' }, // 11
  { c: ['#ffffff', '#d8e0f6', '#66749e'], star: '#fff6d6', glow: '#f2f5ff' }, // 12
  { c: ['#fff6cf', '#e9c158', '#9a6c10'], star: '#ffffff' }, // 13 constellation
  { c: ['#fff3b8', '#f2c53d', '#a8740c'], star: '#ffffff' }, // 14
  { c: ['#fff0a8', '#f0b52a', '#94600a'], star: '#ffffff' }, // 15
  { c: ['#fff6d8', '#f5bf4a', '#9c5f0e'], star: '#ffffff', glow: '#ffd76a' }, // 16
  { c: ['#e6d2ff', '#8a4ee6', '#2e1070'], star: '#fff3c4', glow: '#b06cff', rays: '#ffd76a' }, // 17 violet galaxy
  { c: ['#ffd6f0', '#d84ab0', '#521048'], star: '#ffffff', glow: '#ff6fc8', rays: '#ffe2f4' }, // 18 rose galaxy
  { c: ['#e6f0ff', '#5c86e6', '#18286e'], star: '#ffffff', glow: '#6fb0ff', rays: '#eaf3ff' }, // 19 starlight-blue galaxy
  { c: ['#fffdf0', '#ffd860', '#b57a0c'], star: '#ffffff', glow: '#a77cff', rays: '#ffc21f' }, // 20 gold and silver
];

// The constellation of tiers 13–16: two chains of stars climbing both sides of the ring from a bright star at the
// bottom, alternately outside and on the band (angle, radius). A tier draws 2 / 3 / 4 / 5 stars a side.
const CONS_FOOT: [number, number] = [180, 48.6];
const CONS_SIDE: [number, number][] = [[30, 45], [60, 49.6], [92, 45.2], [122, 49.6], [152, 45.4]];

// Star dust in the galaxy tiers' nebula (angle, radius, size).
const DUST: [number, number, number][] = [[20, 50, 0.9], [75, 51.5, 0.7], [128, 50.5, 0.8], [165, 52, 0.6], [200, 50.8, 0.9], [255, 51.8, 0.7], [292, 50.2, 0.8], [335, 52, 0.6]];

/** The crowning crest of tier 20: a full moon on the top of the band between a gold and a silver star. */
function Crest({ motion }: { motion: boolean }) {
  return (
    <g>
      <circle cx={C} cy="2" r="12.5" fill="#fff6c2" opacity=".4">
        {motion && <animate attributeName="r" values="11;15;11" dur="3s" repeatCount="indefinite" />}
        {motion && <animate attributeName="opacity" values=".5;.15;.5" dur="3s" repeatCount="indefinite" />}
      </circle>
      <circle cx={C} cy="2" r="8.6" fill="#fffbe8" stroke="#b8901f" strokeWidth="1.1" />
      <g fill="#c9a24a" opacity=".35"><circle cx="53" cy="0" r="1.9" /><circle cx="46.8" cy="4.8" r="1.4" /><circle cx="53.6" cy="5.8" r="1" /></g>
      <path d={spark(34.5, 1, 6)} fill="#ffd64a" stroke="#a8740c" strokeWidth=".7" />
      <path d={spark(65.5, 1, 6)} fill="#f4f7ff" stroke="#6f7ea8" strokeWidth=".7" />
      <path d={spark(C, -11.5, 3.6)} fill="#ffffff" stroke="#b8901f" strokeWidth=".5" />
    </g>
  );
}

/**
 * The tower border, drawn over a box of `size` (the icon sits inside at TOWER_INNER), for a tier of 1–20.
 * The crest, rays and orbit reach a little past the box.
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
  const bw = top ? 5.6 : [2.8, 3.2, 3.8, 4.4, 5][look - 1];
  // Stars sitting on the band: their angles, by look.
  const stars = look === 1 ? spread(step, 45)
    : look === 2 ? (step >= 2 ? spread(step >= 4 ? 4 : 2, 150) : [])
    : look === 3 ? [200, 250, 300, 150].slice(0, step + 1)
    : look === 5 && !top ? spread(4, 0) : [];
  // two chains from the foot star: one up the right side, one (mirrored) up the left
  const cons = look === 4 ? [1, -1].map((side) => [CONS_FOOT, ...CONS_SIDE.slice(0, step + 1).map(([a, r]) => [180 - side * a, r] as [number, number])].map(([a, r]) => pt(a, r))) : [];
  return svg(
    <>
      <defs>
        <linearGradient id={`tbm${id}`} x1="0" y1="0" x2="1" y2="1">
          {top
            ? <><stop offset="0%" stopColor="#fff0a0" /><stop offset="28%" stopColor="#f2b51d" /><stop offset="52%" stopColor="#ffffff" /><stop offset="76%" stopColor="#97a8d2" /><stop offset="100%" stopColor="#d99a14" /></>
            : <><stop offset="0%" stopColor={hi} /><stop offset="40%" stopColor={mid} /><stop offset="100%" stopColor={lo} /></>}
        </linearGradient>
        <radialGradient id={`tbg${id}`}>
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".85" /><stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* glow, nebula and rays behind the band */}
      {tone.glow && <circle cx={C} cy={C} r={RB} fill="none" stroke={tone.glow} strokeWidth={look === 5 ? 13 : 9} strokeOpacity={look === 5 ? 0.32 : 0.28} />}
      {top && <circle cx={C} cy={C} r={RB + 3} fill="none" stroke="#ffd76a" strokeWidth="5" strokeOpacity=".35" />}
      {tone.rays && <path d={rays(top ? 24 : 16, RB + 3, RB + (top ? 12 : 10), top ? 1.8 : 1.4)} fill={tone.rays} opacity={top ? 0.75 : 0.6} />}
      {look === 5 && DUST.map(([a, r, z]) => { const [x, y] = pt(a, r); return <circle key={a} cx={x} cy={y} r={z} fill="#ffffff" opacity=".9" />; })}

      {/* the orbit (5–8): an outer ring with a planet on it */}
      {look === 2 && (
        <g fill="none" transform={`rotate(-35 ${C} ${C})`}>
          <ellipse cx={C} cy={C} rx="51.5" ry="46.5" stroke={lo} strokeOpacity=".75" strokeWidth="1.4" />
          <ellipse cx={C} cy={C} rx="51.5" ry="46.5" stroke={hi} strokeOpacity=".8" strokeWidth=".6" />
          {step >= 3 && <ellipse cx={C} cy={C} rx="46.5" ry="51.5" stroke={hi} strokeOpacity=".5" strokeWidth=".6" />}
        </g>
      )}

      <circle cx={C} cy={C} r={RB} fill="none" stroke={band} strokeWidth={bw} />
      {look >= 2 && <circle cx={C} cy={C} r={f1(RB + bw / 2)} fill="none" stroke={top ? '#8a5a08' : lo} strokeWidth=".7" />}
      {look >= 2 && <circle cx={C} cy={C} r={f1(RB - bw / 2)} fill="none" stroke={top ? '#fffbe6' : hi} strokeOpacity=".8" strokeWidth=".6" />}

      {look === 2 && (() => {
        // the planet sits where the tilted orbit is widest (top right), a second moon opposite it from step 3
        const [px, py] = pt(55, 51.5), [qx, qy] = pt(235, 51.5);
        return (
          <>
            {step === 4 && <ellipse cx={px} cy={py} rx="8" ry="2.2" fill="none" stroke="#ffe08a" strokeWidth="1.3" transform={`rotate(-25 ${px} ${py})`} />}
            <circle cx={px} cy={py} r="4.6" fill="#8fd3ff" stroke={lo} strokeWidth="1" />
            <path d={`M${f1(px - 2.4)} ${f1(py - 1.2)}a2.8 2.8 0 0 1 3.2 -2`} fill="none" stroke="#ffffff" strokeOpacity=".85" strokeWidth=".9" strokeLinecap="round" />
            {step >= 3 && <circle cx={qx} cy={qy} r="3" fill="#f1ecff" stroke={lo} strokeWidth=".9" />}
          </>
        );
      })()}

      {/* the moon (9–12): a crescent on the band at the top right */}
      {look === 3 && (() => {
        const [x, y] = pt(42, RB + 1), r = 8 + step * 0.6, gold = step >= 3;
        return (
          <>
            <circle cx={x} cy={y} r={r + 5} fill={`url(#tbg${id})`} />
            <path d={crescent(x, y, r)} fill={gold ? '#ffe486' : '#eef2ff'} stroke={gold ? '#a8740c' : '#4e5d88'} strokeWidth=".9" strokeLinejoin="round" />
          </>
        );
      })()}

      {/* the constellation (13–16) */}
      {cons.length > 0 && (
        <>
          {cons.map((pts, j) => {
            const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
            return <g key={j} fill="none" strokeLinejoin="round"><path d={d} stroke={lo} strokeOpacity=".55" strokeWidth="1.8" /><path d={d} stroke="#fff6d0" strokeWidth=".8" /></g>;
          })}
          {cons.flatMap((pts, j) => pts.slice(j)).map(([x, y], i) => <path key={i} d={spark(x, y, i === 0 ? 5.2 : step === 4 ? 4 : 3.4)} fill={tone.star} stroke={lo} strokeWidth=".6" />)}
        </>
      )}

      {stars.map((a) => { const [x, y] = pt(a, RB); return <g key={a}><circle cx={x} cy={y} r="4.6" fill={`url(#tbg${id})`} /><path d={spark(x, y, look === 1 ? 4.2 + step * 0.2 : 4)} fill={tone.star} stroke={lo} strokeWidth=".6" /></g>; })}

      {top && <Crest motion />}

      {look === 5 && (
        <g>
          {spread(3, 60).map((a) => { const [x, y] = pt(a, RB + 5); return <path key={a} d={spark(x, y, top ? 4 : 3.4)} fill="#ffffff" stroke={lo} strokeWidth=".5" />; })}
          <animateTransform attributeName="transform" type="rotate" from={`0 ${C} ${C}`} to={`360 ${C} ${C}`} dur="16s" repeatCount="indefinite" />
        </g>
      )}
    </>,
  );
}
