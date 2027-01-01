"use client";

// Paint it challenge: the day's 33 maps as a road of stars. It winds up through deep space past thirty planets (어려움) and
// ends at three small galaxies (은하). A map nobody has finished is a bare, dark planet; once somebody has, it is painted and
// carries its owner (the best score). The painter waits at my next map, and the road behind is one long stroke of paint.
// Every stop can be opened in any order: the road is a guide, not a lock. It opens on five stops either side of the painter
// (as 퍼즐의 탑 opens around my floor); more of it unfolds at either end, or all 33 at once. The scene is one SVG with the stops
// as buttons over it, so it scrolls smoothly on a phone.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, ChevronsDown, ChevronsUp, Crown, Maximize2, Minimize2, Orbit, Timer, Trophy, Users } from 'lucide-react';
import { Stone } from '@/components/StoneAvatar';
import { ROUTE_KEY, fmtMs, type PaintMap } from '@/lib/paintApi';
import { rng } from '@/lib/paint/gen';
import { stopPicture } from './art';
import { PALETTES, painterSvg, toDataUrl } from './look';

type T = ReturnType<typeof useTranslations<'PaintIt'>>;
type Pt = { x: number; y: number };
const VW = 400;
const BOTTOM = 130, STEP = 88, GAP = 150, FAR_STEP = 122, TOP = 150;
/** Stops shown on each side of the painter's, and the room (viewBox units) kept below and above them (buttons lie there). */
const NEAR = 5, EDGE = 78, EDGE_TOP = 146;
const PAINT = PALETTES.map((p) => p.paint[0]);

/** Where each stop sits in the scene (viewBox units), bottom (1) to top (33). */
function layout(n: number, nHard: number) {
  const far = n - nHard, H = BOTTOM + Math.max(0, nHard - 1) * STEP + (far ? GAP + (far - 1) * FAR_STEP : 0) + TOP;
  const pts = Array.from({ length: n }, (_, i) => {
    const g = i >= nHard, y = g ? H - BOTTOM - (nHard - 1) * STEP - GAP - (i - nHard) * FAR_STEP : H - BOTTOM - i * STEP;
    const x = g ? [200, 112, 288][(i - nHard) % 3] : (i % 2 ? 300 : 100) + [0, 12, -10, 6, -14, -4][i % 6];
    return { x, y, side: (x < 200 ? 1 : -1) as 1 | -1 };
  });
  return { pts, H };
}
/** A smooth road through the stops (Catmull-Rom), sampled for the painted part and for the painter's walk. */
function roadSamples(pts: Pt[], start: Pt) {
  const P = [start, ...pts], out: (Pt & { stop: number })[] = [];
  const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let s = 0; s < 22; s++) out.push({ x: cr(a.x, b.x, c.x, d.x, s / 22), y: cr(a.y, b.y, c.y, d.y, s / 22), stop: s === 0 ? i - 1 : -2 });
  }
  out.push({ ...P[P.length - 1], stop: P.length - 2 });
  return out;
}
const pathOf = (s: Pt[]) => s.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('');

/** How a stop stands for me. */
export function stopState(m: PaintMap): 'mine' | 'done' | 'open' | 'new' {
  return m.mine ? 'mine' : m.my ? m.my.state : 'new';
}
let painter: string | null = null;
const painterUrl = () => (painter ??= toDataUrl(painterSvg({ eyes: 'happy', color: PAINT[0], p: 'rtp' })));

export default function PaintRoute({ t, maps, preview, show = null, onPick, busy, onRanking }: {
  /** a map to open the road at instead of at the painter (from a notification) */
  show?: number | null;
  t: T; maps: PaintMap[]; preview?: boolean; onPick: (m: PaintMap) => void; busy: boolean; onRanking: () => void;
}) {
  const nHard = maps.filter((m) => m.level === 'hard').length || 30, n = maps.length || 33;
  const { pts, H } = useMemo(() => layout(n, nHard), [n, nHard]);
  const samples = useMemo(() => roadSamples(pts, { x: 200, y: H - 34 }), [pts, H]);
  const stopAt = useMemo(() => { const a: number[] = []; samples.forEach((s, i) => { if (s.stop >= 0) a[s.stop] = i; }); return a; }, [samples]);
  // the painter waits at the first stop I have not finished
  const todo = maps.findIndex((m) => m.my?.state !== 'done'), allDone = maps.length > 0 && todo < 0, next = allDone ? maps.length - 1 : Math.max(0, todo);
  const [walk, setWalk] = useState<number | null>(null);   // sample index while on the way
  const box = useRef<HTMLDivElement>(null);
  const dayKey = maps[0]?.day ?? '';

  // from where the painter stood last time to the next stop, painting the road
  useEffect(() => {
    if (!maps.length || preview) return;
    let from = -1;
    try { const r = JSON.parse(localStorage.getItem(ROUTE_KEY) ?? '{}') as { day?: string; at?: number }; if (r.day === dayKey && typeof r.at === 'number') from = r.at; } catch { /* none */ }
    try { localStorage.setItem(ROUTE_KEY, JSON.stringify({ day: dayKey, at: next })); } catch { /* optional */ }
    if (from < 0 || from >= next || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const a = stopAt[from], b = stopAt[next];
    if (a === undefined || b === undefined) return;
    const t0 = performance.now(), dur = Math.min(2400, 650 + (b - a) * 16);
    let raf = 0;
    const tick = (now: number) => {
      const u = Math.min(1, (now - t0 - 400) / dur), e = u <= 0 ? 0 : 1 - (1 - u) ** 3;
      setWalk(Math.round(a + (b - a) * e));
      if (u < 1) raf = requestAnimationFrame(tick); else setWalk(null);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dayKey, next, maps.length, preview, stopAt]);

  // the stretch of road shown: five stops either side of the painter (or of the 은하 stops), more on request, or all
  const [linked] = useState(() => maps.findIndex((m) => m.id === show));
  const [view, setView] = useState<{ at: 'me' | 'far' | 'link'; up: number; down: number; all: boolean }>({ at: linked < 0 ? 'me' : 'link', up: 0, down: 0, all: false });
  const mid = view.at === 'link' ? linked : view.at === 'far' ? Math.min(n - 1, nHard) : next;
  const lo = view.all ? 0 : Math.max(0, mid - NEAR - view.down), hi = view.all ? n - 1 : Math.min(n - 1, mid + NEAR + view.up);
  const yTop = hi >= n - 1 ? 0 : Math.max(0, pts[hi].y - EDGE_TOP), yEnd = lo <= 0 ? H : pts[lo].y + EDGE;

  // bring a place into view once the stretch it is on is drawn (on entering: the painter, moving the page as little as possible)
  const [goal, setGoal] = useState<{ sel: string; block: ScrollLogicalPosition } | null>(preview ? null : linked >= 0 ? { sel: `[data-stop="${linked + 1}"]`, block: 'center' } : { sel: '[data-painter]', block: 'nearest' });
  useEffect(() => {
    if (!goal) return;
    const id = window.setTimeout(() => box.current?.querySelector<HTMLElement>(goal.sel)?.scrollIntoView({ block: goal.block, behavior: 'smooth' }), 120);
    return () => window.clearTimeout(id);
  }, [goal]);
  const jump = (at: 'me' | 'far') => {
    if (!view.all) setView({ at, up: 0, down: 0, all: false });
    setGoal({ sel: at === 'me' ? '[data-painter]' : '[data-far]', block: 'center' });
  };
  const toggleAll = () => { setView({ at: 'me', up: 0, down: 0, all: !view.all }); setGoal({ sel: '[data-painter]', block: 'center' }); };

  // waiting on the road just short of the planet (it and its labels stay readable)
  const meIx = walk ?? (allDone ? samples.length - 1 : Math.max(0, (stopAt[next] ?? 0) - (next ? 11 : 15)));
  const me = samples[Math.min(samples.length - 1, Math.max(0, meIx))], lit = samples.slice(0, meIx + 1);
  const pct = (x: number, y: number) => ({ left: `${(x / VW) * 100}%`, top: `${(y / H) * 100}%` });

  const sky = useMemo(() => {
    const rnd = rng(9);
    const stars = Array.from({ length: Math.round(H / 14) }, () => ({ x: rnd() * VW, y: rnd() * H, r: rnd() < 0.1 ? 1.5 : 0.7, o: 0.35 + rnd() * 0.5 }));
    const clouds = Array.from({ length: Math.ceil(H / 330) }, (_, i) => ({ x: i % 2 ? 330 : 70, y: 170 + i * 330, r: 190 + rnd() * 50, c: i % 4 }));
    return { stars, clouds };
  }, [H]);

  const more = (up: boolean) => (
    <div className={`pointer-events-none absolute inset-x-0 z-10 flex justify-center from-[#080a26] to-transparent ${up ? 'top-0 h-28 bg-gradient-to-b pt-[50px]' : 'bottom-0 h-20 items-end bg-gradient-to-t pb-2'}`}>
      <button type="button" onClick={() => setView((v) => (up ? { ...v, up: v.up + NEAR } : { ...v, down: v.down + NEAR }))} className="pa-chip h-fit">{up ? <ChevronsUp size={13} /> : <ChevronsDown size={13} />}{t('moreStars', { n: up ? n - 1 - hi : lo })}</button>
    </div>
  );

  return (
    <div ref={box} className="relative overflow-clip rounded-[28px] border border-white/10 bg-[#080a26] shadow-[0_20px_60px_rgba(0,0,0,0.35)]">
      {!preview && maps.length > 0 && (
        <div className="pointer-events-none sticky top-0 z-20 flex flex-wrap justify-center gap-1 bg-gradient-to-b from-[#080a26]/90 to-transparent px-1.5 pb-4 pt-2 sm:gap-1.5">
          <button type="button" onClick={() => jump('me')} className="pa-chip">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={painterUrl()} alt="" className="-my-1.5 h-[22px] w-[17px]" />{t('jumpPainter')}
          </button>
          <button type="button" onClick={() => jump('far')} className="pa-chip"><Orbit size={13} />{t('jumpGalaxy')}</button>
          <button type="button" onClick={onRanking} className="pa-chip"><Trophy size={13} />{t('jumpRanking')}</button>
          <button type="button" onClick={toggleAll} aria-pressed={view.all} className="pa-chip">{view.all ? <Minimize2 size={13} /> : <Maximize2 size={13} />}{t(view.all ? 'showNear' : 'showAll')}</button>
        </div>
      )}
      <div className={`relative overflow-hidden ${!preview && maps.length > 0 ? '-mt-[50px]' : ''}`} style={{ aspectRatio: `${VW} / ${yEnd - yTop}` }}>
        <div className="absolute inset-x-0" style={{ aspectRatio: `${VW} / ${H}`, top: `${(-yTop / (yEnd - yTop)) * 100}%` }}>
          <svg viewBox={`0 0 ${VW} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden preserveAspectRatio="none">
            <defs>
              {['#7b4dff', '#1f7fd6', '#d0488f', '#2a9d9a'].map((c, i) => <radialGradient key={i} id={`prn${i}`}><stop offset="0" stopColor={c} stopOpacity=".3" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>)}
              <linearGradient id="prp" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="640" spreadMethod="reflect">{[PAINT[0], PAINT[2], PAINT[1], PAINT[3]].map((c, i) => <stop key={i} offset={i / 3} stopColor={c} />)}</linearGradient>
            </defs>
            {sky.clouds.map((c, i) => <ellipse key={i} cx={c.x} cy={c.y} rx={c.r} ry={c.r * 0.72} fill={`url(#prn${c.c})`} />)}
            {sky.stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />)}
            {/* the road ahead is a thin dotted line between stars, the road behind one long stroke of paint */}
            <path d={pathOf(samples)} stroke="#8e9ae0" strokeWidth="2.4" strokeDasharray="1 9" fill="none" strokeLinecap="round" opacity=".8" />
            {lit.length > 1 && <><path d={pathOf(lit)} stroke="#0b0d2c" strokeWidth="17" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d={pathOf(lit)} stroke="url(#prp)" strokeWidth="11" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d={pathOf(lit)} stroke="#fff" strokeOpacity=".55" strokeWidth="1.6" strokeDasharray="14 22" fill="none" strokeLinecap="round" /></>}
            <text x="200" y={H - 10} textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#aab4ea">{t('routeStart')}</text>
          </svg>
          {/* the stops */}
          {pts.map((p, i) => {
            if (i < lo || i > hi) return null;
            const m = maps[i], far = i >= nHard, st = m ? stopState(m) : 'new', size = far ? 84 : 66;
            const lbl = m ? (far ? t('galaxyN', { n: i - nHard + 1 }) : t('mapName', { n: m.slot })) : '';
            return (
              <div key={i} className="absolute" style={{ ...pct(p.x, p.y), transform: 'translate(-50%, -50%)' }} data-stop={i + 1} {...(far && i === nHard ? { 'data-far': '' } : {})}>
                <button type="button" disabled={!m || busy || preview} onClick={() => m && onPick(m)}
                  aria-label={m ? `${lbl} · ${t('targetN', { n: m.target })}${m.holder ? ` · ${m.holder}` : ''}` : lbl}
                  className={`relative flex items-center justify-center rounded-full outline-none transition focus-visible:ring-4 focus-visible:ring-white active:scale-95 ${st === 'mine' ? 'pa-stop-mine' : st === 'open' || i === linked ? 'pa-stop-open' : ''}`} style={{ width: size, height: size }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={stopPicture(far ? 'galaxy' : 'planet', far ? i - nHard : i, !!m?.holder)} alt="" className="h-full w-full max-w-none" />
                  <span className={`absolute left-0 top-0 flex h-[21px] min-w-[21px] items-center justify-center rounded-full px-1 font-mono text-[11px] font-black ring-2 ring-[#080a26] ${far ? 'bg-[#ffd76a] text-[#2a1a52]' : 'bg-white text-[#171a45]'}`}>{far ? i - nHard + 1 : m?.slot ?? i + 1}</span>
                  {st === 'done' && <span className="absolute right-0 top-0 flex h-[21px] w-[21px] items-center justify-center rounded-full bg-[#35d39a] text-[#06251a] ring-2 ring-[#080a26]"><Check size={13} strokeWidth={3.4} /></span>}
                  {st === 'mine' && <span className="absolute -right-0.5 -top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#ffd23e] text-[#4a3000] ring-2 ring-[#080a26]"><Crown size={13} strokeWidth={2.8} /></span>}
                  {st === 'open' && <span className="absolute -right-0.5 -top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#ff7ab8] text-[#3a0a24] ring-2 ring-[#080a26]"><Timer size={13} strokeWidth={2.8} /></span>}
                  {m && <span className={`absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-[1px] text-[10px] font-black ring-2 ring-[#080a26] ${far ? 'bg-[#ffd76a] text-[#2a1a52]' : 'bg-[#dfe4ff] text-[#171a45]'}`}>{t('targetN', { n: m.target })}</span>}
                </button>
                {m && (m.holder || st !== 'new') && (
                  <div className={`pointer-events-none absolute top-1/2 flex w-max max-w-[142px] -translate-y-1/2 flex-col gap-1 ${p.side > 0 ? 'left-full items-start pl-1.5' : 'right-full items-end pr-1.5'}`}>
                    {m.holder && (
                      <span className={`flex max-w-[136px] items-center gap-1.5 rounded-full bg-[#1b2154] py-[3px] text-white ${p.side > 0 ? 'pl-[3px] pr-2.5' : 'flex-row-reverse pl-2.5 pr-[3px]'}`}>
                        <Stone name={m.holder} size={22} stone={m.stone} />
                        <span className="min-w-0 truncate text-[11.5px] font-black tracking-[-0.02em]">{m.holder}</span>
                      </span>
                    )}
                    <span className="flex items-center gap-1 whitespace-nowrap rounded-full bg-[#0d1135] px-2 py-[2px] text-[10px] font-bold text-[#cdd4ff]">
                      {m.holderScore !== null && <span className="font-mono">{fmtMs(m.holderScore)}</span>}
                      {m.clears > 0 && <span className="flex items-center gap-0.5"><Users size={10} />{m.clears}</span>}
                      {st !== 'new' && <span className={`font-black ${st === 'mine' ? 'text-[#ffd76a]' : st === 'done' ? 'text-[#5fe8b4]' : 'text-[#ff9fcb]'}`}>{t(st === 'mine' ? 'stopMine' : st === 'done' ? 'stopDone' : 'stopOpen')}</span>}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
          {!preview && me && (
            <div data-painter className="pointer-events-none absolute z-10 scroll-mb-24 scroll-mt-24" style={{ ...pct(me.x, me.y), transform: 'translate(-50%, -78%)' }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={painterUrl()} alt="" className={`h-[56px] w-[44px] max-w-none ${walk === null ? 'pa-float' : ''}`} />
            </div>
          )}
          {preview && <div className="absolute inset-x-6 z-10" style={{ top: `${((H - 400) / H) * 100}%` }}><div className="rounded-[22px] border border-white/15 bg-[#11163f] p-4 text-center text-[13.5px] font-bold leading-6 text-white shadow-xl">{t('previewNote')}</div></div>}
        </div>
        {!preview && hi < n - 1 && more(true)}
        {!preview && lo > 0 && more(false)}
      </div>
    </div>
  );
}
