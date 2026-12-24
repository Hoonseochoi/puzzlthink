"use client";

// 산타의 빙판 배달 챌린지: the day's 33 maps as Santa's delivery route. One winding road climbs through a snowy village
// (stops 1–30, 어려움) and leaves the ground for the Milky Way at its end (stops 31–33, 우주산타). A stop is a house:
// dark until someone delivers there, lit with its owner (the best score) and their icon in a Santa hat once someone has.
// Santa and Rudolph wait at my next house I have not delivered; the road behind them is lit. Every stop can be opened
// in any order: the road is a guide, not a lock. It opens on a stretch of the road, five houses either side of Santa (as
// 퍼즐의 탑 opens around my floor); more of it unfolds at either end, or all 33 at once. The scene is one SVG (scenery as <use> of a few symbols) with the stops
// as buttons over it, so 33 icons and the falling snow scroll smoothly on a phone.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, ChevronsDown, ChevronsUp, Crown, Maximize2, Minimize2, Rocket, Timer, Trophy, Users } from 'lucide-react';
import { Stone } from '@/components/StoneAvatar';
import { ROUTE_KEY, fmtMs, type IceMap } from '@/lib/iceApi';
import { toDataUrl } from './art';
import { THEME } from './theme';

type T = ReturnType<typeof useTranslations<'IceDelivery'>>;
const VW = 400;
const BOTTOM = 150, STEP = 86, SKY_GAP = 200, SPACE_STEP = 128, TOP = 190;
const LX = 96, RX = 304;
/** Houses shown on each side of Santa's, and the room (viewBox units) kept below and above them (the
 *  buttons lie over the top). */
const NEAR = 5, EDGE = 74, EDGE_TOP = 142;

/** Where each stop sits in the scene (viewBox units), bottom (1) to top (33). */
function layout(n: number, nHard: number) {
  const pts: { x: number; y: number; side: 1 | -1 }[] = [];
  const spaceN = n - nHard;
  const H = BOTTOM + Math.max(0, nHard - 1) * STEP + (spaceN ? SKY_GAP + (spaceN - 1) * SPACE_STEP : 0) + TOP;
  for (let i = 0; i < n; i++) {
    const space = i >= nHard;
    const y = space ? H - BOTTOM - (nHard - 1) * STEP - SKY_GAP - (i - nHard) * SPACE_STEP : H - BOTTOM - i * STEP;
    const left = i % 2 === 0;
    const x = space ? [200, 110, 290][(i - nHard) % 3] : left ? LX : RX;
    pts.push({ x, y, side: x < 200 ? 1 : -1 });
  }
  return { pts, H };
}

/** A smooth road through the stops (Catmull-Rom), sampled for lighting and for Santa's walk. */
function roadSamples(pts: { x: number; y: number }[], start: { x: number; y: number }) {
  const P = [start, ...pts];
  const out: { x: number; y: number; stop: number }[] = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const steps = 22;
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      out.push({ x, y, stop: s === 0 ? i - 1 : -2 });
    }
  }
  const last = P[P.length - 1];
  out.push({ x: last.x, y: last.y, stop: P.length - 2 });
  return out;
}
const pathOf = (s: { x: number; y: number }[]) => s.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');

/** How a stop stands for me. */
export function stopState(m: IceMap): 'mine' | 'done' | 'open' | 'new' {
  if (m.mine) return 'mine';
  if (m.my?.state === 'done') return 'done';
  if (m.my?.state === 'open') return 'open';
  return 'new';
}

let sprites: { house: string[][]; planet: string[][]; santa: string; rudolph: string; hat: string } | null = null;
function art() {
  if (sprites) return sprites;
  sprites = {
    house: [0, 1, 2].map((n) => [toDataUrl(THEME.house('snow', false, n, `rh${n}a`)), toDataUrl(THEME.house('snow', true, n, `rh${n}b`))]),
    planet: [0, 1, 2].map((n) => [toDataUrl(THEME.house('space', false, n, `rp${n}a`)), toDataUrl(THEME.house('space', true, n, `rp${n}b`))]),
    santa: toDataUrl(THEME.courier('front', 'down', 'happy', 'snow', 'rsan')),
    rudolph: toDataUrl(THEME.helper('idle', 'rrud')),
    hat: toDataUrl(THEME.hat('rhat')),
  };
  return sprites;
}

/** A profile icon wearing a small Santa hat (only inside this game). */
export function HatStone({ name, stone, size }: { name: string; stone: string | null; size: number }) {
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      <Stone name={name} size={size} stone={stone} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={art().hat} alt="" aria-hidden className="pointer-events-none absolute max-w-none" style={{ width: size * 0.78, height: size * 0.78, left: size * 0.2, top: -size * 0.5, transform: 'rotate(14deg)' }} />
    </span>
  );
}

export default function IceRoute({ t, maps, preview, show = null, onPick, busy, onRanking }: {
  /** a map to open the road at instead of at Santa (from a notification) */
  show?: number | null;
  t: T; maps: IceMap[]; preview?: boolean; onPick: (m: IceMap) => void; busy: boolean; onRanking: () => void;
}) {
  const nHard = maps.filter((m) => m.level === 'hard').length || 30;
  const n = maps.length || 33;
  const { pts, H } = useMemo(() => layout(n, nHard), [n, nHard]);
  const start = useMemo(() => ({ x: 200, y: H - 40 }), [H]);
  const samples = useMemo(() => roadSamples(pts, start), [pts, start]);
  const stopAt = useMemo(() => { const a: number[] = []; samples.forEach((s, i) => { if (s.stop >= 0) a[s.stop] = i; }); return a; }, [samples]);
  const hardEnd = stopAt[nHard - 1] ?? samples.length - 1;
  // where Santa waits: the first stop I have not delivered to
  const next = maps.length ? (() => { const i = maps.findIndex((m) => stopState(m) === 'new' || stopState(m) === 'open'); return i < 0 ? maps.length - 1 : i; })() : 0;
  const allMine = maps.length > 0 && maps.every((m) => stopState(m) === 'done' || stopState(m) === 'mine');
  const [walk, setWalk] = useState<number | null>(null);   // sample index while walking
  const box = useRef<HTMLDivElement>(null);
  const dayKey = maps[0]?.day ?? '';

  // Santa walks from where he stood last time to the next stop
  useEffect(() => {
    if (!maps.length || preview) return;
    let from = -1;
    try { const r = JSON.parse(localStorage.getItem(ROUTE_KEY) ?? '{}') as { day?: string; at?: number }; if (r.day === dayKey && typeof r.at === 'number') from = r.at; } catch { /* none */ }
    try { localStorage.setItem(ROUTE_KEY, JSON.stringify({ day: dayKey, at: next })); } catch { /* optional */ }
    if (from < 0 || from >= next || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = stopAt[from], b = stopAt[next];
    if (a === undefined || b === undefined) return;
    const t0 = performance.now(), dur = Math.min(2600, 700 + (b - a) * 18);
    let raf = 0;
    const tick = (now: number) => {
      const u = Math.min(1, (now - t0 - 450) / dur);
      const e = u <= 0 ? 0 : u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
      setWalk(Math.round(a + (b - a) * e));
      if (u < 1) raf = requestAnimationFrame(tick); else setWalk(null);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dayKey, next, maps.length, preview, stopAt]);

  // the stretch of road shown: five houses either side of Santa (or of the 우주산타 stops), more on request, or all
  const [linked] = useState(() => maps.findIndex((m) => m.id === show));
  const [view, setView] = useState<{ at: 'santa' | 'space' | 'link'; up: number; down: number; all: boolean }>({ at: linked < 0 ? 'santa' : 'link', up: 0, down: 0, all: false });
  const mid = view.at === 'link' ? linked : view.at === 'space' ? Math.min(n - 1, nHard) : next;
  const lo = view.all ? 0 : Math.max(0, mid - NEAR - view.down), hi = view.all ? n - 1 : Math.min(n - 1, mid + NEAR + view.up);
  const yTop = hi >= n - 1 ? 0 : Math.max(0, pts[hi].y - EDGE_TOP), yEnd = lo <= 0 ? H : pts[lo].y + EDGE;

  // bring a place into view once the stretch it is on is drawn (on entering: Santa, moving the page as little as possible)
  const [goal, setGoal] = useState<{ sel: string; block: ScrollLogicalPosition } | null>(preview ? null : linked >= 0 ? { sel: `[data-stop="${linked + 1}"]`, block: 'center' } : { sel: '[data-santa]', block: 'nearest' });
  useEffect(() => {
    if (!goal) return;
    const id = window.setTimeout(() => box.current?.querySelector<HTMLElement>(goal.sel)?.scrollIntoView({ block: goal.block, behavior: 'smooth' }), 120);
    return () => window.clearTimeout(id);
  }, [goal]);
  const jump = (at: 'santa' | 'space') => {
    if (!view.all) setView({ at, up: 0, down: 0, all: false });
    setGoal({ sel: at === 'santa' ? '[data-santa]' : '[data-space]', block: 'center' });
  };
  const toggleAll = () => { setView({ at: 'santa', up: 0, down: 0, all: !view.all }); setGoal({ sel: '[data-santa]', block: 'center' }); };

  // he waits on the road just short of the house (the house and its labels stay readable)
  const santaIx = walk ?? (allMine ? samples.length - 1 : Math.max(0, (stopAt[next] ?? 0) - (next ? 13 : 17)));
  const santa = samples[Math.min(samples.length - 1, Math.max(0, santaIx))];
  const lit = samples.slice(0, santaIx + 1);
  const A = art();
  const pct = (x: number, y: number) => ({ left: `${(x / VW) * 100}%`, top: `${(y / H) * 100}%` });
  const skyY = pts[nHard - 1] ? pts[nHard - 1].y - 40 : 0;

  // scenery, fixed per scene: trees away from the road, lamps by the stops, stars in the sky
  const scene = useMemo(() => {
    const seed = { s: 9 };
    const rnd = () => { seed.s = (seed.s * 16807) % 2147483647; return seed.s / 2147483647; };
    const trees: { x: number; y: number; k: number }[] = [];
    for (let y = skyY + 60; y < H - 10; y += 26) {
      for (let k = 0; k < 2; k++) {
        const x = rnd() * VW, yy = y + rnd() * 20;
        const near = samples.some((p) => Math.abs(p.x - x) < 46 && Math.abs(p.y - yy) < 40) || pts.some((p) => Math.abs(p.x - x) < 70 && Math.abs(p.y - yy) < 56) || (x > 130 && x < 270 && rnd() < 0.6);
        if (!near) trees.push({ x, y: yy, k: Math.floor(rnd() * 3) });
      }
    }
    const stars: { x: number; y: number; r: number; tw: boolean }[] = [];
    for (let i = 0; i < 90; i++) { const y = rnd() * (skyY + 80); stars.push({ x: rnd() * VW, y, r: rnd() < 0.12 ? 1.6 : 0.8, tw: rnd() < 0.2 }); }
    return { trees, stars };
  }, [H, samples, pts, skyY]);

  return (
    <div ref={box} className={`ice-route relative overflow-clip rounded-[28px] border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.35)] ${hi >= nHard - 1 ? 'bg-[#070a28]' : 'bg-[#e4eff9]'}`}>
      {!preview && maps.length > 0 && (
        <div className="pointer-events-none sticky top-0 z-20 flex flex-wrap justify-center gap-1 px-1.5 py-2 [&>button]:!px-2 [&>button]:!text-[11.5px] sm:gap-1.5">
          <button type="button" onClick={() => jump('santa')} className="ice-chip">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={A.santa} alt="" className="-my-1 h-[18px] w-[18px]" />{t('jumpSanta')}
          </button>
          <button type="button" onClick={() => jump('space')} className="ice-chip"><Rocket size={13} />{t('jumpSpace')}</button>
          <button type="button" onClick={onRanking} className="ice-chip"><Trophy size={13} />{t('jumpRanking')}</button>
          <button type="button" onClick={toggleAll} aria-pressed={view.all} className="ice-chip">{view.all ? <Minimize2 size={13} /> : <Maximize2 size={13} />}{t(view.all ? 'showNear' : 'showAll')}</button>
        </div>
      )}
      <div className="relative overflow-hidden" style={{ aspectRatio: `${VW} / ${yEnd - yTop}` }}>
      <div className="absolute inset-x-0" style={{ aspectRatio: `${VW} / ${H}`, top: `${(-yTop / (yEnd - yTop)) * 100}%` }}>
        <svg viewBox={`0 0 ${VW} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden preserveAspectRatio="none">
          <defs>
            <linearGradient id="irSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#04061a" />
              <stop offset={Math.max(0.01, (skyY - 120) / H)} stopColor="#0b1140" />
              <stop offset={Math.max(0.02, (skyY + 60) / H)} stopColor="#26305f" />
              <stop offset={Math.max(0.03, (skyY + 200) / H)} stopColor="#cfe4f6" />
              <stop offset="1" stopColor="#eef6fd" />
            </linearGradient>
            <linearGradient id="irMilky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#8a7dff" stopOpacity="0" /><stop offset=".3" stopColor="#8a7dff" stopOpacity=".2" /><stop offset=".47" stopColor="#ffd6f0" stopOpacity=".34" />
              <stop offset=".56" stopColor="#cfc4ff" stopOpacity=".3" /><stop offset=".75" stopColor="#7fb0ff" stopOpacity=".14" /><stop offset="1" stopColor="#7fd8ff" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="irMoon" cx="38%" cy="34%" r="70%"><stop offset="0" stopColor="#fffdf2" /><stop offset=".7" stopColor="#fbefc4" /><stop offset="1" stopColor="#e6d49a" /></radialGradient>
            <radialGradient id="irMoonGlow"><stop offset=".45" stopColor="#fff3c4" stopOpacity=".28" /><stop offset="1" stopColor="#fff3c4" stopOpacity="0" /></radialGradient>
            <radialGradient id="irLamp"><stop offset="0" stopColor="#ffd77a" stopOpacity=".9" /><stop offset="1" stopColor="#ffb43d" stopOpacity="0" /></radialGradient>
            <symbol id="irTree" viewBox="0 0 40 50">
              <path d="M20 4 L34 30 H6z" fill="#2c8a5a" /><path d="M20 14 L38 42 H2z" fill="#1f7a4c" />
              <path d="M20 4 L25 13 Q20 16 15 13z M6 30 Q20 34 34 30 L31 27 Q20 30 9 27z M2 42 Q20 47 38 42 L35 39 Q20 43 5 39z" fill="#fff" />
              <rect x="17.5" y="42" width="5" height="7" rx="1.5" fill="#7a5138" />
            </symbol>
            <symbol id="irMound" viewBox="0 0 60 20"><path d="M2 18 Q14 2 30 8 Q44 0 58 18z" fill="#fff" /><path d="M2 18 Q30 12 58 18" stroke="#c9dcef" strokeWidth="2" fill="none" /></symbol>
          </defs>
          <rect width={VW} height={H} fill="url(#irSky)" />
          {/* the Milky Way over the top of the road */}
          <rect x={-440} y={skyY - 445} width="1300" height="220" fill="url(#irMilky)" transform={`rotate(-50.7 210 ${skyY - 335})`} />
          {scene.stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" className={s.tw ? 'ice-twinkle' : undefined} style={s.tw ? { animationDelay: `${(i % 7) * 0.4}s` } : undefined} opacity={s.tw ? 0.9 : 0.7} />)}
          <circle cx="318" cy={Math.max(60, skyY - 520)} r="58" fill="url(#irMoonGlow)" />
          <circle cx="318" cy={Math.max(60, skyY - 520)} r="30" fill="url(#irMoon)" />
          <g fill="#e8d9a8" opacity=".55"><circle cx="308" cy={Math.max(60, skyY - 520) - 8} r="5" /><circle cx="327" cy={Math.max(60, skyY - 520) + 7} r="3.6" /><circle cx="314" cy={Math.max(60, skyY - 520) + 12} r="2.4" /></g>
          {/* far hills where the village begins */}
          <path d={`M0 ${skyY + 230} Q80 ${skyY + 170} 160 ${skyY + 215} T320 ${skyY + 195} T400 ${skyY + 210} V${H} H0z`} fill="#dbeaf7" />
          <path d={`M0 ${skyY + 300} Q100 ${skyY + 250} 210 ${skyY + 290} T400 ${skyY + 270} V${H} H0z`} fill="#e9f3fb" />
          {scene.trees.map((tr, i) => <use key={i} href="#irTree" x={tr.x - 13} y={tr.y - 34} width={26 + tr.k * 4} height={34 + tr.k * 5} opacity={0.92} />)}
          {pts.slice(0, nHard).map((p, i) => <use key={`m${i}`} href="#irMound" x={p.x + (p.side > 0 ? -70 : 18)} y={p.y + 24} width="52" height="16" />)}
          {/* the road: a snowy lane in the village, a trail of light in the sky */}
          <path d={pathOf(samples.slice(0, hardEnd + 1))} stroke="#9fb9d4" strokeWidth="30" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".55" />
          <path d={pathOf(samples.slice(0, hardEnd + 1))} stroke="#f7fbff" strokeWidth="24" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d={pathOf(samples.slice(0, hardEnd + 1))} stroke="#d5e5f4" strokeWidth="2" strokeDasharray="2 9" fill="none" strokeLinecap="round" />
          <path d={pathOf(samples.slice(hardEnd))} stroke="#a58bff" strokeWidth="18" fill="none" strokeLinecap="round" opacity=".25" />
          <path d={pathOf(samples.slice(hardEnd))} stroke="#fff3c4" strokeWidth="3" strokeDasharray="1 10" fill="none" strokeLinecap="round" />
          {/* the part already covered, lit warm */}
          {lit.length > 1 && <path d={pathOf(lit)} stroke="#ffd36a" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" opacity=".55" />}
          {lit.length > 1 && <path d={pathOf(lit)} stroke="#fff3c4" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          {/* lamps at each village stop */}
          {pts.slice(0, nHard).map((p, i) => {
            const lx = p.x + (p.side > 0 ? -34 : 34), on = i <= next || allMine;
            return (
              <g key={`l${i}`}>
                {on && <circle cx={lx} cy={p.y - 26} r="18" fill="url(#irLamp)" />}
                <rect x={lx - 1.2} y={p.y - 24} width="2.4" height="30" rx="1" fill="#3b4566" />
                <circle cx={lx} cy={p.y - 26} r="3.6" fill={on ? '#ffe7a0' : '#6d7898'} />
              </g>
            );
          })}
          <text x="200" y={H - 14} textAnchor="middle" fontSize="13" fontWeight="900" fill="#5b7392">{t('routeStart')}</text>
        </svg>
        <div className="ice-snowfall pointer-events-none absolute inset-0" aria-hidden />
        {/* the stops */}
        {pts.map((p, i) => {
          if (i < lo || i > hi) return null;
          const m = maps[i];
          const space = i >= nHard;
          const st = m ? stopState(m) : 'new';
          const litHouse = !!m?.holder;
          const img = (space ? A.planet : A.house)[i % 3][litHouse ? 1 : 0];
          const lbl = m ? (space ? t('stopSpace', { n: i - nHard + 1 }) : t('stopN', { n: m.slot })) : '';
          return (
            <div key={i} className="absolute" style={{ ...pct(p.x, p.y), transform: 'translate(-50%, -50%)' }} data-stop={i + 1} {...(space && i === nHard ? { 'data-space': '' } : {})}>
              <button type="button" disabled={!m || busy || preview} onClick={() => m && onPick(m)}
                aria-label={m ? `${lbl} · ${t('targetN', { n: m.target })}${m.holder ? ` · ${m.holder}` : ''}` : lbl}
                className={`group relative flex h-[66px] w-[66px] items-center justify-center rounded-full transition active:scale-95 ${st === 'mine' ? 'ice-stop-mine' : st === 'open' || i === linked ? 'ice-stop-open' : ''}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img} alt="" className={`h-[62px] w-[62px] max-w-none drop-shadow-[0_6px_6px_rgba(10,30,60,0.28)] ${litHouse ? '' : 'saturate-[.8]'}`} />
                <span className={`absolute -left-1 -top-1 flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1 font-mono text-[11px] font-black shadow ${space ? 'bg-[#2a1f6b] text-[#ffe7a0] ring-1 ring-[#ffe7a0]/60' : 'bg-white text-[#1b2440]'}`}>{space ? `★${i - nHard + 1}` : m?.slot ?? i + 1}</span>
                {st === 'done' && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#2fae74] text-white shadow ring-2 ring-white"><Check size={12} strokeWidth={3} /></span>}
                {st === 'mine' && <span className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#ffc83d] text-[#5a3a00] shadow ring-2 ring-white"><Crown size={13} strokeWidth={2.6} /></span>}
                {st === 'open' && <span className="ice-pulse absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#ff5a5f] text-white shadow ring-2 ring-white"><Timer size={13} strokeWidth={2.6} /></span>}
                {m && <span className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-[1px] text-[10px] font-black shadow ${space ? 'bg-[#ffe7a0] text-[#2a1f6b]' : 'bg-[#1b2440] text-white'}`}>{t('targetN', { n: m.target })}</span>}
              </button>
              {m && (m.holder || st !== 'new') && (
                <div className={`pointer-events-none absolute top-1/2 flex w-max max-w-[150px] -translate-y-1/2 flex-col ${p.side > 0 ? 'left-[70px] items-start' : 'right-[70px] items-end'}`}>
                  {m.holder ? (
                    <span className={`flex max-w-[132px] items-center gap-1.5 rounded-full py-[3px] pl-[3px] pr-2 shadow-sm ${p.side > 0 ? '' : 'flex-row-reverse pl-2 pr-[3px]'} ${space || i >= nHard - 1 ? 'bg-[#141a44]/80 text-white' : 'bg-white/90 text-[#1b2440]'}`}>
                      <HatStone name={m.holder} stone={m.stone} size={22} />
                      <span className="min-w-0 truncate text-[11.5px] font-black tracking-[-0.02em]">{m.holder}</span>
                    </span>
                  ) : null}
                  <span className={`mt-1 flex items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-[1px] text-[10px] font-bold ${space || i >= nHard - 2 ? 'bg-[#141a44]/55 text-white/80' : 'bg-white/75 text-[#4a5d7a]'}`}>
                    {m.holderScore !== null && <span className="font-mono">{fmtMs(m.holderScore)}</span>}
                    {m.clears > 0 && <span className="flex items-center gap-0.5"><Users size={10} />{m.clears}</span>}
                    {st === 'open' && <span className="flex items-center gap-0.5 font-black text-[#ff5a5f]"><Timer size={10} strokeWidth={3} />{t('stopOpen')}</span>}
                    {st === 'done' && <span className="font-black text-[#2fae74]">{t('stopDone')}</span>}
                    {st === 'mine' && <span className="font-black text-[#c98413]">{t('stopMine')}</span>}
                  </span>
                </div>
              )}
            </div>
          );
        })}
        {/* Santa and Rudolph at my next house */}
        {!preview && santa && (
          <div data-santa className="pointer-events-none absolute z-10 scroll-mb-24 scroll-mt-24" style={{ ...pct(santa.x, santa.y), transform: 'translate(-50%, -88%)' }}>
            <div className={`relative h-[48px] w-[70px] ${walk !== null ? 'ice-walk' : 'ice-bob'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={A.rudolph} alt="" className="absolute bottom-0 left-0 h-[36px] w-[36px] max-w-none drop-shadow-[0_3px_3px_rgba(10,30,60,0.3)]" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={A.santa} alt="" className="absolute bottom-0 right-0 h-[48px] w-[48px] max-w-none drop-shadow-[0_3px_3px_rgba(10,30,60,0.3)]" />
            </div>
          </div>
        )}
        {preview && (
          <div className="absolute inset-x-6 z-10" style={{ top: `${((H - 420) / H) * 100}%` }}>
            <div className="rounded-[22px] bg-[#0d1b36]/85 p-4 text-center text-white shadow-xl backdrop-blur">{t('previewNote')}</div>
          </div>
        )}
      </div>
        {/* the road goes on past what is shown */}
        {!preview && hi < n - 1 && (
          <div className={`pointer-events-none absolute inset-x-0 top-0 z-10 flex h-16 justify-center bg-gradient-to-b ${hi >= nHard - 1 ? 'from-[#070a28]' : 'from-[#e4eff9]'} to-transparent`}>
            <button type="button" onClick={() => setView((v) => ({ ...v, up: v.up + NEAR }))} className="ice-chip h-fit"><ChevronsUp size={13} />{t('moreHouses', { n: n - 1 - hi })}</button>
          </div>
        )}
        {!preview && lo > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex h-16 items-end justify-center bg-gradient-to-t from-[#e4eff9] to-transparent pb-2">
            <button type="button" onClick={() => setView((v) => ({ ...v, down: v.down + NEAR }))} className="ice-chip h-fit"><ChevronsDown size={13} />{t('moreHouses', { n: lo })}</button>
          </div>
        )}
      </div>
    </div>
  );
}
