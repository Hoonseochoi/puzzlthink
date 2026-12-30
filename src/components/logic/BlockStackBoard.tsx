"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Eye, RotateCcw, RotateCw, Volume2, VolumeX, X } from 'lucide-react';
import type { AnswerCheck } from '@/lib/answerCheck';
import { type BlockStackBoard as Board, partLength } from '@/lib/logicPuzzles';
import { type Face, FACES, GLASS, buildFaults, countBlocks, faceMatches, heightAt, isSolved, viewsOf } from '@/lib/blockstack';
import { FACE_THETA, VS_COLORS, VS_GLASS, cubeColor, shade } from '@/lib/blockstackIso';
import type { FaceMood } from '@/lib/blockFaces';
import { blockSoundOn, playBlockChime, playBlockTok, setBlockSound } from '@/lib/gameAudio';
import BlockFace from './BlockFace';
import BlockStackIso from './BlockStackIso';

const LONG_PRESS_MS = 420;
const HOME = { theta: 35, phi: 30 };
const GLASS_TIP_KEY = 'puzzlthink_blockglass_tip';

/** One view, small: per cell the colour seen from that side. Red corners mark a cell the build shows wrong. */
function ViewMini({ target, mine, w, h, top, hidden, happy = false }: { target: number[]; mine: number[]; w: number; h: number; top: boolean; hidden: boolean; happy?: boolean }) {
  return (
    <svg viewBox={`-0.1 -0.1 ${w + 0.2} ${h + 0.2}`} className="block w-full" aria-hidden>
      <rect x={-0.1} y={-0.1} width={w + 0.2} height={h + 0.2} rx={0.25} fill="#0d0d14" />
      {Array.from({ length: w * h }, (_, k) => {
        // Top view: k = r·n + c. Side views: k = z·n + j, drawn with z = 0 at the bottom.
        const x = k % w, y = top ? Math.floor(k / w) : h - 1 - Math.floor(k / w);
        if (hidden) return <rect key={k} x={x + 0.12} y={y + 0.12} width={0.76} height={0.76} rx={0.14} fill="#ffffff" opacity={0.05} />;
        const v = target[k];
        const wrong = mine[k] !== 0 && mine[k] !== v;
        return (
          <g key={k}>
            {v ? <><rect x={x + 0.06} y={y + 0.06} width={0.88} height={0.88} rx={0.16} fill={cubeColor(v)} />{w <= 6 && <BlockFace v={v} mood={happy ? 'happy' : 'idle'} x={x + 0.06} y={y + 0.08} size={0.88} detail={false} />}</>
              : <circle cx={x + 0.5} cy={y + 0.5} r={0.08} fill="#ffffff" opacity={0.16} />}
            {wrong && <rect x={x + 0.1} y={y + 0.1} width={0.8} height={0.8} rx={0.14} fill="none" stroke="#ff4d5e" strokeWidth={0.16} />}
          </g>
        );
      })}
      {!top && !hidden && <line x1={-0.05} y1={h + 0.05} x2={w + 0.05} y2={h + 0.05} stroke="#8b6cff" strokeWidth={0.1} strokeLinecap="round" opacity={0.7} />}
    </svg>
  );
}

/**
 * The 블록쌓기 board.
 * - Top: the five target views, always on screen (sticky), each with a live ✓ / ✗. Tap one to turn the preview to it.
 * - Middle: a live 3D preview; drag to turn it, or the 90° buttons.
 * - Bottom: the base grid seen from above. Tap a cell to put the chosen colour on top of its stack; with the eraser
 *   (or a long press) the top cube comes off. Each cell shows its stack as coloured ticks and its height.
 * Marks: index z·n² + cell → 0 empty, 1…8 colour, 9 glass. `onMarks` gets one change per tap, each its own gesture.
 */
export default function BlockStackBoard({ board, marks, onMarks, onPickColour, readOnly = false, erase = false, solved = false, showAnswer = false, check = null }: {
  board: Board; marks: number[]; onMarks?: (changes: [number, number][], gesture: number) => void;
  /** Picking a colour while erasing switches back to stacking. */
  onPickColour?: () => void;
  readOnly?: boolean; erase?: boolean; solved?: boolean; showAnswer?: boolean;
  /** A room match is over: the answer's build, with the stacks I had wrong boxed and the ones not done yet dashed, my own stack beside it. */
  check?: AnswerCheck | null;
}) {
  const t = useTranslations('Logic');
  const parts = board.parts.length;
  const len = partLength(board);
  // 기본 maps hold two boards: show the first unsolved one (tabs switch), its cubes are marks[off … off + len).
  const partSolved = useMemo(() => board.parts.map((q, k) => isSolved(q, marks.slice(k * len, (k + 1) * len))), [board, marks, len]);
  const firstOpen = partSolved.findIndex((s) => !s);
  const [partState, setPart] = useState(firstOpen < 0 ? parts - 1 : firstOpen);
  // A replay (read-only) follows the build; play and the answer view follow the tabs.
  const part = readOnly && !showAnswer ? (firstOpen < 0 ? parts - 1 : firstOpen) : partState;
  const [cleared, setCleared] = useState<number | null>(null); // the board just finished (banner)
  const p = board.parts[part];
  const off = part * len;
  const n = p.size, H = p.height, nn = n * n;
  const build = useMemo(() => (showAnswer ? board.answers[part] : marks.slice(off, off + len)), [showAnswer, board, part, marks, off, len]);
  const [sound, setSound] = useState(true);
  useEffect(() => { setSound(blockSoundOn()); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- read the saved choice once
  const [glassTip, setGlassTip] = useState(false);
  useEffect(() => { // first glass board: a one-line tip (until dismissed)
    if (!p.glass || readOnly) return;
    let seen = false;
    try { seen = localStorage.getItem(GLASS_TIP_KEY) === '1'; } catch { /* private mode */ }
    if (!seen) setGlassTip(true); // eslint-disable-line react-hooks/set-state-in-effect -- read once per board
  }, [p.glass, readOnly]);
  const closeGlassTip = () => { setGlassTip(false); try { localStorage.setItem(GLASS_TIP_KEY, '1'); } catch { /* private mode */ } };
  const [colour, setColour] = useState(1);
  const [cam, setCam] = useState(HOME);
  const [look, setLook] = useState<Face | null>(null);
  const [bump, setBump] = useState<{ cell: number; why: 'full' | 'glass' } | null>(null);
  const [lastCell, setLastCell] = useState<number | null>(null);
  const live = useRef(marks);
  useEffect(() => { live.current = marks; }, [marks]);
  /** This board's cubes right now (between renders too). */
  const liveBuild = () => live.current.slice(off, off + len);
  const gestures = useRef(0);
  const press = useRef<{ cell: number; id: number; timer: number; fired: boolean } | null>(null);
  const anim = useRef(0);
  const camRef = useRef(cam);
  useEffect(() => { camRef.current = cam; }, [cam]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => { cancelAnimationFrame(anim.current); timers.current.forEach((id) => window.clearTimeout(id)); }, []);

  const mine = useMemo(() => viewsOf(n, H, build), [n, H, build]);
  const match = useMemo(() => faceMatches(p, build), [p, build]);
  const counts = useMemo(() => countBlocks(build), [build]);
  const faults = useMemo(() => buildFaults(n, H, build), [n, H, build]);
  const heights = useMemo(() => Array.from({ length: nn }, (_, i) => heightAt(n, H, build, i)), [n, H, nn, build]);
  const glassOn = p.glass > 0;
  const palette = useMemo(() => [...Array.from({ length: p.colours }, (_, k) => k + 1), ...(glassOn ? [GLASS] : [])], [p.colours, glassOn]);

  /** Turn the preview smoothly to (theta, phi), the short way round. */
  const turnTo = (theta: number, phi: number, ms = 380) => {
    cancelAnimationFrame(anim.current);
    const from = camRef.current;
    const dT = ((theta - from.theta) % 360 + 540) % 360 - 180;
    if (Math.abs(dT) < 0.01 && Math.abs(phi - from.phi) < 0.01) return;
    let t0 = -1; // the first frame's time
    const step = (now: number) => {
      if (t0 < 0) t0 = now;
      const k = Math.min(1, (now - t0) / ms), e = 1 - (1 - k) ** 3;
      setCam({ theta: from.theta + dT * e, phi: from.phi + (phi - from.phi) * e });
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  };
  const spin = (dir: 1 | -1) => {
    const base = Math.round((camRef.current.theta - 45) / 90) * 90 + 45;
    turnTo(base + dir * 90, camRef.current.phi);
  };
  const lookAt = (f: Face) => {
    setLook(f);
    timers.current.push(window.setTimeout(() => setLook((cur) => (cur === f ? null : cur)), 2600));
    if (f === 'top') turnTo(camRef.current.theta, 84); else turnTo(FACE_THETA[f], 12);
  };
  // A solved build takes a slow victory lap.
  useEffect(() => {
    if (!solved) return;
    cancelAnimationFrame(anim.current);
    const from = camRef.current, t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / 2600), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      setCam({ theta: from.theta + 360 * e, phi: from.phi + (HOME.phi - from.phi) * e });
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }, [solved]);

  const flash = (cell: number, why: 'full' | 'glass') => {
    setBump({ cell, why });
    timers.current.push(window.setTimeout(() => setBump((b) => (b?.cell === cell ? null : b)), 900));
  };
  const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

  const put = (cell: number) => {
    if (readOnly || !onMarks) return;
    const now = liveBuild(), h = heightAt(n, H, now, cell);
    if (h >= H) { flash(cell, 'full'); return; }
    if (colour === GLASS && countBlocks(now).glass >= p.glass) { flash(cell, 'glass'); return; }
    if (colour === GLASS && glassTip) closeGlassTip();
    setLastCell(cell);
    playBlockTok(h);
    onMarks([[off + h * nn + cell, colour]], ++gestures.current);
  };
  const takeTop = (cell: number) => {
    if (readOnly || !onMarks) return;
    const h = heightAt(n, H, liveBuild(), cell);
    if (!h) return;
    setLastCell(cell);
    playBlockTok(h - 1, true);
    onMarks([[off + (h - 1) * nn + cell, 0]], ++gestures.current);
  };

  const onDown = (cell: number) => (e: React.PointerEvent) => {
    if (readOnly) return;
    e.preventDefault();
    const timer = window.setTimeout(() => {
      const pr = press.current;
      if (!pr || pr.cell !== cell) return;
      pr.fired = true;
      buzz(12);
      takeTop(cell);
    }, LONG_PRESS_MS);
    press.current = { cell, id: e.pointerId, timer, fired: false };
  };
  const onUp = (cell: number) => (e: React.PointerEvent) => {
    const pr = press.current;
    press.current = null;
    if (!pr || pr.id !== e.pointerId) return;
    window.clearTimeout(pr.timer);
    if (pr.fired || pr.cell !== cell) return;
    if (erase) takeTop(cell); else put(cell);
  };
  const onCancel = () => { const pr = press.current; if (pr) window.clearTimeout(pr.timer); press.current = null; };

  const labels = { front: t('vs_face_front'), right: t('vs_face_right'), back: t('vs_face_back'), left: t('vs_face_left') };
  const allMatch = FACES.every((f) => match[f]);
  const countsOk = counts.blocks === p.blocks && counts.glass === p.glass;
  const edgeGlow = (f: Face) => (look === f ? 'opacity-100' : 'opacity-0');
  const partDone = partSolved[part];
  // The characters: cheering when everything is done, happy when this board is, otherwise themselves.
  const mood: FaceMood = solved ? 'cheer' : partDone || (allMatch && countsOk) ? 'happy' : 'idle';

  // A view that turns ✓ dings; a finished board cheers and, with another board to go, moves on to it.
  const okCount = FACES.filter((f) => match[f] && f !== p.hidden).length;
  const lastOk = useRef(okCount);
  useEffect(() => {
    if (!readOnly && !showAnswer && okCount > lastOk.current && !partDone) playBlockChime('ding');
    lastOk.current = okCount;
  }, [okCount, readOnly, showAnswer, partDone]);
  const wasDone = useRef(partDone);
  useEffect(() => {
    const was = wasDone.current;
    wasDone.current = partDone;
    if (!partDone || was || readOnly || showAnswer) return;
    playBlockChime('cheer');
    if (part >= parts - 1) return;
    setCleared(part); // eslint-disable-line react-hooks/set-state-in-effect -- the banner for the board just finished
    const next = part + 1;
    timers.current.push(window.setTimeout(() => { setCleared(null); setPart(next); setLastCell(null); turnTo(HOME.theta, HOME.phi); }, 1300));
  }, [partDone]); // eslint-disable-line react-hooks/exhaustive-deps -- only when this board's state flips

  return (
    <div className="mx-auto w-full max-w-[720px] select-none">
      {/* The target views: always in sight while building (sticky under the page header). */}
      <div className="sticky top-0 z-20 -mx-1 mb-2 rounded-b-[14px] bg-[#121217]/95 px-1 pb-1.5 pt-1 backdrop-blur">
        <div className="grid grid-cols-5 items-end gap-1.5">
          {FACES.map((f) => {
            const hidden = p.hidden === f;
            const ok = !hidden && match[f];
            return (
              <button
                key={f} type="button" onClick={() => lookAt(f)} aria-label={t('vs_lookAt', { face: t(`vs_face_${f}`) })}
                className={`group rounded-[10px] border p-1 text-left transition ${ok ? 'animate-[vs-hop_.45s_ease]' : ''} ${look === f ? 'border-(--accent) bg-(--accent)/15' : ok ? 'border-[#3fd47e]/55 bg-[#3fd47e]/[0.07]' : 'border-white/10 bg-white/[0.03]'}`}
              >
                <span className="mb-1 flex items-center gap-0.5 px-0.5">
                  {hidden ? <span className="w-[11px] shrink-0 text-center text-[10px] font-black leading-none text-white/40">?</span>
                    : ok ? <Check size={11} strokeWidth={3.5} className="shrink-0 text-[#3fd47e]" aria-label="✓" />
                      : <X size={11} strokeWidth={3} className="shrink-0 text-[#ff8f9b]/60" aria-label="✗" />}
                  <span className="truncate text-[10px] font-black leading-none text-white/75">{t(`vs_face_${f}`)}</span>
                </span>
                {hidden ? (
                  <span className="flex flex-col items-center justify-center rounded-md border border-dashed border-white/20 bg-black/40 text-center" style={{ aspectRatio: `${n} / ${H}` }}>
                    <span className="text-lg font-black leading-none text-white/45">?</span>
                    <span className="mt-0.5 text-[8px] font-bold leading-none text-white/35">{t('vs_hidden')}</span>
                  </span>
                ) : <ViewMini target={p.views[f]} mine={mine[f]} w={n} h={f === 'top' ? n : H} top={f === 'top'} hidden={false} happy={ok} />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-start sm:gap-3">
        {/* The live preview. */}
        <div className={`relative overflow-hidden rounded-[14px] border bg-[radial-gradient(ellipse_at_50%_30%,#22203a,#0e0e15_70%)] ${solved ? 'border-[#3fd47e]/60 shadow-[0_0_40px_rgba(63,212,126,.25)]' : 'border-white/10'}`}>
          <BlockStackIso
            n={n} height={H} build={build} theta={cam.theta} phi={cam.phi} highlight={lastCell} labels={labels} mood={mood}
            onGrab={() => cancelAnimationFrame(anim.current)}
            onTurn={(dx, dy) => setCam((c) => ({ theta: c.theta - dx * 0.55, phi: Math.max(6, Math.min(86, c.phi + dy * 0.4)) }))}
            className="h-[min(42vw,164px,20svh)] min-h-[128px] w-full sm:h-[300px]"
          />
          {/* Counts: the board says how many cubes (and glass) the build has. */}
          <div className="pointer-events-none absolute left-1.5 right-[50px] top-1.5 flex flex-wrap items-center gap-1 text-[11px] font-black">
            {parts > 1 && (
              <span className="pointer-events-auto flex overflow-hidden rounded-full ring-1 ring-white/15">
                {board.parts.map((_, k) => (
                  <button key={k} type="button" onClick={() => { setPart(k); setLastCell(null); }} aria-pressed={k === part} aria-label={t('vs_partN', { n: k + 1, total: parts })}
                    className={`flex items-center gap-0.5 px-2 py-0.5 ${k === part ? 'bg-(--accent) text-(--accent-ink)' : 'bg-black/55 text-white/70'}`}>
                    {partSolved[k] && <Check size={10} strokeWidth={4} />}{check && [...check.wrong].some((at) => Math.floor(at / nn) === k) && <X size={10} strokeWidth={4} className="text-[#ff6b72]" aria-hidden />}{k + 1}/{parts}
                  </button>
                ))}
              </span>
            )}
            <span className={`rounded-full px-2 py-0.5 ring-1 ${counts.blocks === p.blocks ? 'bg-[#3fd47e]/20 text-[#8ff0b6] ring-[#3fd47e]/40' : counts.blocks > p.blocks ? 'bg-[#ff4d5e]/20 text-[#ff9aa5] ring-[#ff4d5e]/40' : 'bg-black/55 text-white/80 ring-white/10'}`}>{t('vs_blocks', { n: counts.blocks, total: p.blocks })}</span>
            {glassOn && <span className={`rounded-full px-2 py-0.5 ring-1 ${counts.glass === p.glass ? 'bg-[#cdefff]/20 text-[#dff6ff] ring-[#cdefff]/40' : 'bg-black/55 text-white/80 ring-white/10'}`}>{t('vs_glass', { n: counts.glass, total: p.glass })}</span>}
            <span className="rounded-full bg-black/55 px-2 py-0.5 text-white/55 ring-1 ring-white/10">{t('vs_maxHeight', { h: H })}</span>
            {!readOnly && <button type="button" onClick={() => { setBlockSound(!sound); setSound(!sound); }} aria-label={t(sound ? 'vs_soundOff' : 'vs_soundOn')} aria-pressed={sound} className="pointer-events-auto -my-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white/60 ring-1 ring-white/10">{sound ? <Volume2 size={13} /> : <VolumeX size={13} />}</button>}
          </div>
          {/* Why a build with every view right is not done yet (over the preview, so the grid never moves). */}
          {cleared !== null && (
            <div role="status" className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
              <p className="animate-[logic-pop_.5s_ease] rounded-full bg-[#3fd47e] px-4 py-2 text-sm font-black text-[#062012] shadow-[0_0_30px_rgba(63,212,126,.6)]">{t('vs_partDone', { n: cleared + 1, next: cleared + 2 })}</p>
            </div>
          )}
          {glassTip && !showAnswer && !((allMatch && !countsOk) || faults.glassTop.length > 0)
            ? <p role="note" className="absolute bottom-1.5 left-1.5 right-[50px] flex items-start gap-1.5 rounded-lg bg-[#0c2a3a]/90 px-2 py-1 text-[11px] font-bold leading-4 text-[#cdefff] ring-1 ring-[#5fd0ff]/40">
              <span className="min-w-0 flex-1">💎 {t('vs_glassTip')}</span>
              <button type="button" onClick={closeGlassTip} aria-label={t('tipClose')} className="-m-1 shrink-0 p-1 text-white/60"><X size={12} /></button>
            </p>
            : ((allMatch && !countsOk && !solved) || faults.glassTop.length > 0) && !showAnswer
            ? <p role="status" className={`pointer-events-none absolute bottom-1.5 left-1.5 right-[50px] rounded-lg bg-black/70 px-2 py-1 text-[11px] font-bold leading-4 ${faults.glassTop.length ? 'text-[#ff9aa5]' : 'text-[#ffb36b]'}`}>{faults.glassTop.length ? t('vs_glassTop') : t('vs_countsLeft')}</p>
            : <p className="pointer-events-none absolute bottom-2 left-2 text-[10px] font-bold text-white/30">{t('vs_preview')}</p>}
          <div className="absolute bottom-1 right-1 flex flex-col gap-1">
            <button type="button" onClick={() => spin(-1)} aria-label={t('vs_turnLeft')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white/80 ring-1 ring-white/15 active:scale-95"><RotateCcw size={16} /></button>
            <button type="button" onClick={() => turnTo(HOME.theta, HOME.phi)} aria-label={t('vs_turnHome')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white/80 ring-1 ring-white/15 active:scale-95"><Eye size={16} /></button>
            <button type="button" onClick={() => spin(1)} aria-label={t('vs_turnRight')} className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white/80 ring-1 ring-white/15 active:scale-95"><RotateCw size={16} /></button>
          </div>
        </div>

        <div>

          {/* The base grid, seen from above: 뒤 at the top, 앞 at the bottom. */}
          <div className="relative mx-auto px-4 py-3.5" style={{ maxWidth: `${n * (n >= 5 ? 47 : 56) + 36}px` }}>
            <span className="pointer-events-none absolute inset-x-0 top-0 text-center text-[10px] font-black leading-[14px] text-white/60">{t('vs_face_back')}</span>
            <span className="pointer-events-none absolute inset-x-0 bottom-0 text-center text-[10px] font-black leading-[14px] text-(--accent)">{t('vs_face_front')}</span>
            <span className="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-4 items-center justify-center"><span className="text-[10px] font-black leading-none tracking-[0.1em] text-white/60 [writing-mode:vertical-rl]">{t('vs_face_left')}</span></span>
            <span className="pointer-events-none absolute inset-y-0 right-0 z-10 flex w-4 items-center justify-center"><span className="text-[10px] font-black leading-none tracking-[0.1em] text-white/60 [writing-mode:vertical-rl]">{t('vs_face_right')}</span></span>
            {/* The edge a tapped view looks from glows. */}
            <span className={`pointer-events-none absolute inset-x-4 top-2.5 h-1 rounded-full bg-(--accent) transition ${edgeGlow('back')}`} />
            <span className={`pointer-events-none absolute inset-x-4 bottom-2.5 h-1 rounded-full bg-(--accent) transition ${edgeGlow('front')}`} />
            <span className={`pointer-events-none absolute inset-y-3.5 left-3 w-1 rounded-full bg-(--accent) transition ${edgeGlow('left')}`} />
            <span className={`pointer-events-none absolute inset-y-3.5 right-3 w-1 rounded-full bg-(--accent) transition ${edgeGlow('right')}`} />
            <div
              className={`grid touch-none gap-1 rounded-[12px] p-1 ${look === 'top' ? 'ring-2 ring-(--accent)' : ''} ${solved ? 'bg-[#3fd47e]/10' : 'bg-black/35'}`}
              style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`, WebkitTouchCallout: 'none' } as React.CSSProperties}
              onContextMenu={(e) => e.preventDefault()}
            >
              {Array.from({ length: nn }, (_, cell) => {
                const h = heights[cell];
                const topV = h ? build[(h - 1) * nn + cell] : 0;
                const glassTop = topV === GLASS;
                const shaking = bump?.cell === cell;
                const wrong = check?.wrong.has(part * nn + cell), left = check?.left.has(part * nn + cell);
                const own = wrong || left ? Array.from({ length: heightAt(n, H, marks.slice(off, off + len), cell) }, (_, z) => marks[off + z * nn + cell]) : [];
                return (
                  <button
                    key={cell} type="button" disabled={readOnly} data-cell={cell}
                    aria-label={t('vs_cellLabel', { r: Math.floor(cell / n) + 1, c: (cell % n) + 1, h })}
                    onPointerDown={onDown(cell)} onPointerUp={onUp(cell)} onPointerCancel={onCancel} onPointerLeave={onCancel}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (erase) takeTop(cell); else put(cell); } else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); takeTop(cell); } }}
                    className={`relative aspect-square min-h-10 overflow-hidden rounded-[9px] outline-none transition-transform focus-visible:ring-2 focus-visible:ring-white/70 active:scale-[0.96] disabled:cursor-default ${shaking ? 'animate-[vs-shake_.3s_ease]' : ''}`}
                    style={{
                      background: topV ? (glassTop
                        ? `repeating-linear-gradient(135deg, ${VS_GLASS}55 0 4px, ${VS_GLASS}22 4px 8px)`
                        : `linear-gradient(145deg, ${shade(cubeColor(topV), 0.22)}, ${cubeColor(topV)} 55%, ${shade(cubeColor(topV), -0.18)})`) : '#1a1a24',
                      boxShadow: topV ? `inset 0 -${Math.min(h, 4) * 2}px 0 rgba(0,0,0,.28), 0 ${h * 1.5}px ${h * 3}px rgba(0,0,0,.35)` : 'inset 0 0 0 1px rgba(255,255,255,.06)',
                    }}
                  >
                    {/* The stack, bottom to top, as ticks. */}
                    {h > 0 && (
                      <span className="pointer-events-none absolute bottom-1 left-1 flex flex-col-reverse gap-[2px] rounded-[3px] bg-black/35 p-[2px]">
                        {Array.from({ length: h }, (_, z) => {
                          const v = build[z * nn + cell];
                          return <span key={z} className="block h-[4px] w-[9px] rounded-[1.5px]" style={{ background: v === GLASS ? '#e9f8ff' : cubeColor(v), opacity: v === GLASS ? 0.6 : 1 }} />;
                        })}
                      </span>
                    )}
                    {h > 0 && <span className="pointer-events-none absolute right-1 top-0.5 font-mono text-[13px] font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,.7)]">{h}</span>}
                    {/* The top cube's character: blinks now and then, pops when it lands, cheers when solved. */}
                    {topV > 0 && !glassTop && (
                      <svg key={`${h}-${topV}`} viewBox="0 0 1 1" aria-hidden
                        className={`pointer-events-none absolute bottom-[12%] left-[26%] right-[8%] top-[16%] ${lastCell === cell ? 'animate-[vs-squish_.35s_ease]' : ''} ${solved ? 'animate-[vs-cheer_.6s_ease_infinite]' : ''}`}
                        style={solved ? { animationDelay: `${(cell % n) * 70 + Math.floor(cell / n) * 40}ms` } : undefined}>
                        {mood === 'idle' ? <>
                          <g className="vs-eyes-open" style={{ animationDelay: `${(cell * 937) % 4500}ms` }}><BlockFace v={topV} /></g>
                          <g className="vs-eyes-shut" style={{ animationDelay: `${(cell * 937) % 4500}ms` }}><BlockFace v={topV} mood="blink" /></g>
                        </> : <BlockFace v={topV} mood={mood} />}
                      </svg>
                    )}
                    {glassTop && !check && <span className="pointer-events-none absolute inset-0 rounded-[9px] ring-2 ring-inset ring-[#ff4d5e]" />}
                    {wrong && <span data-answer="wrong" className="pointer-events-none absolute inset-0 rounded-[9px] border-[3px] border-[#e5484d] ring-1 ring-inset ring-white/70" />}
                    {left && <span data-answer="left" className="pointer-events-none absolute inset-0 rounded-[9px] border-2 border-dashed border-white/80" />}
                    {/* My own stack, beside the answer's. */}
                    {own.length > 0 && (
                      <span className={`pointer-events-none absolute bottom-1 right-1 flex flex-col-reverse gap-[2px] rounded-[3px] p-[2px] ${wrong ? 'bg-[#e5484d]' : 'bg-black/55'}`}>
                        {own.map((v, z) => <span key={z} className="block h-[4px] w-[9px] rounded-[1.5px]" style={{ background: v === GLASS ? '#e9f8ff' : cubeColor(v), opacity: v === GLASS ? 0.6 : 1 }} />)}
                      </span>
                    )}
                    {shaking && <span className="pointer-events-none absolute inset-x-0 bottom-0.5 text-center text-[9px] font-black text-white drop-shadow">{bump?.why === 'full' ? 'MAX' : t('vs_noGlass')}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* The palette: colours, then glass. */}
          {!readOnly && (
            <div className="mt-1 flex justify-center gap-1.5" role="radiogroup" aria-label={t('vs_palette')}>
              {palette.map((v) => {
                const on = colour === v && !erase;
                const left = v === GLASS ? p.glass - counts.glass : null;
                return (
                  <button
                    key={v} type="button" role="radio" aria-checked={on} aria-label={v === GLASS ? t('vs_glassName') : t('vs_colourN', { n: v })}
                    onClick={() => { setColour(v); onPickColour?.(); }}
                    className={`relative h-11 min-w-10 flex-1 basis-0 rounded-[10px] transition ${on ? 'scale-105 ring-2 ring-white shadow-[0_0_16px_rgba(255,255,255,.25)]' : 'opacity-80 ring-1 ring-white/10'} ${erase ? 'opacity-45' : ''}`}
                    style={{ maxWidth: 52, background: v === GLASS ? `repeating-linear-gradient(135deg, ${VS_GLASS}66 0 5px, ${VS_GLASS}22 5px 10px)` : `linear-gradient(150deg, ${shade(VS_COLORS[v - 1], 0.25)}, ${VS_COLORS[v - 1]} 60%, ${shade(VS_COLORS[v - 1], -0.2)})` }}
                  >
                    {left !== null && <span className="absolute inset-0 flex flex-col items-center justify-center text-[10px] font-black leading-tight text-white drop-shadow-[0_1px_1px_rgba(0,0,0,.8)]">{t('vs_glassShort')}<span className="font-mono">{left}</span></span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
