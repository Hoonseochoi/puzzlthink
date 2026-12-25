"use client";

// 1막's hand puzzles, each one a thing in the house that works the way its puzzle does: the footprints in the snow
// (a trail traced from the porch steps), the chairman's hand-built garage panel (his one-stroke circuit lock), the
// son's prototype game (a hitori level) and the kitchen's knife block (the washed knives back in their slots shows
// which slots were empty). A board is checked by its rules in the browser and sends itself once it keeps them (each
// board has one answer, so the rules are enough). Neither shows an answer: the server compares.
import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { LockSpec } from '@/lib/missingStudy/types';
import { KNIFE_PIC, KNIFE_SLOTS, KNIVES, type KnifeShape, type Logic2Board } from '@/lib/missingStudy/puzzles2';
import { trailCode, walkable } from '@/lib/missingStudy/trail';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { isSolved as strokeSolved, encodeEdges, geometry as strokeGeometry } from '@/lib/onestroke';
import { isSolved as hitoriSolved, encodeCells } from '@/lib/hitori';
import type { LockFeedback } from '../missingStudy/Locks';
import OneStrokeBoard from '../logic/OneStrokeBoard';
import HitoriBoard from '../logic/HitoriBoard';
import { Note, RulesButton } from './Locks2';
import { say, sayAll } from '@/lib/missingStudy/say';

const GOLD = '#d4b06a';

/** How to play, one line under each board. */
const HOW: Record<Logic2Board['type'], string> = {
  trail: '눈에 덮인 칸을 눌러 발자국을 잇기 · 다시 누르면 지워진다',
  onestroke: '1에서 시작해 칸에서 칸으로 끌어 잇기 · 선 위에서 끌면 지워진다',
  hitori: '칸을 누를 때마다 검은 돌 → 동그라미(남김) → 빈칸',
};

export function LogicLock({ spec, board, onSubmit, onRules }: { spec: LockSpec; board: Logic2Board; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [state, setState] = useState<LockFeedback>('idle');
  // the code last sent, kept so a dropped connection can send it again without redoing the board
  const [sent, setSent] = useState<string | null>(null);
  const send = async (code: string) => {
    setSent(code); setState('busy');
    const r = await onSubmit(code);
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); }
    if (r === 'wrong') { play('wrong'); window.setTimeout(() => setState('idle'), 1200); }
  };
  const retry = sent && state === 'idle' ? <button type="button" onClick={() => void send(sent)} className="ms-press rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f]" style={{ background: GOLD }}>{say('다시 보내기')}</button> : null;
  return (
    <div className="flex flex-col items-center gap-2.5">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      {board.type !== 'trail' && board.pic && <ArtStrip pic={board.pic} />}
      {board.type === 'trail'
        ? <TrailPad board={board} label={spec.title} done={state === 'open' || state === 'busy'} onFilled={(code) => void send(code)} />
        : board.type === 'onestroke' ? <StrokeBoard board={board} done={state === 'open' || state === 'busy'} onFilled={(code) => void send(code)} />
          : <HitoriPad board={board} done={state === 'open' || state === 'busy'} onFilled={(code) => void send(code)} />}
      <p className="text-center text-[11px] font-bold text-white/55">{sayAll(HOW)[board.type]}</p>
      <div className="flex items-center gap-2"><RulesButton onRules={onRules} />{retry}</div>
      <Note state={state} wrong={say('규칙은 맞는데 열리지 않는다. 다시 살펴보자')} />
    </div>
  );
}

/** Marks for a board, with the site's [index, value] change lists (a lock needs no undo: 지우기 starts over). Changes
 *  go through the state setter (a fast drag sends several before a render); once the marks meet the rules (`filled`),
 *  `onFilled` gets the code, once. */
function useMarks(count: number, filled: (marks: number[]) => string | null, onFilled: (code: string) => void, done: boolean) {
  const [marks, setMarks] = useState<number[]>(() => new Array(count).fill(0));
  const sent = useRef(false);
  const apply = (changes: [number, number][]) => setMarks((prev) => {
    if (changes.every(([i, v]) => prev[i] === v)) return prev;
    const next = [...prev];
    for (const [i, v] of changes) next[i] = v;
    return next;
  });
  const code = filled(marks);
  useEffect(() => {
    if (!code || done || sent.current) return;
    sent.current = true;
    play('unlock'); buzz([20, 40, 60]);
    const t = window.setTimeout(() => onFilled(code), 500);
    return () => window.clearTimeout(t);
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  // edited away from a filled board before it went: it may go again
  useEffect(() => { if (!code) sent.current = false; }, [code]);
  return { marks, apply, solved: !!code, clear: () => setMarks(new Array(count).fill(0)) };
}

/** A picture under public/puzzle-mansion/ev: 'wait' while it loads, its address once loaded, null when it is not
 *  there (art is added after the code). */
function usePic(pic: string | undefined): string | null | 'wait' {
  const [state, setState] = useState<{ pic?: string; src: string | null | 'wait' }>({ src: 'wait' });
  useEffect(() => {
    if (!pic) return;
    let alive = true;
    const src = `/puzzle-mansion/ev/${pic}.webp`, img = new Image();
    img.onload = () => { if (alive) setState({ pic, src }); };
    img.onerror = () => { if (alive) setState({ pic, src: null }); };
    img.src = src;
    return () => { alive = false; };
  }, [pic]);
  if (!pic) return null;
  return state.pic === pic ? state.src : 'wait';
}

/** The thing the puzzle is on, as a strip above it. Its room is kept while it loads, so the board under it does not
 *  jump while someone is drawing; a picture not there yet leaves no strip. */
function ArtStrip({ pic }: { pic: string }) {
  const src = usePic(pic);
  if (src === null) return null;
  if (src === 'wait') return <div className="aspect-[3/1] w-full rounded-2xl bg-white/5" />;
  // eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/
  return <img src={src} alt="" className="ms-zoom-in aspect-[3/1] w-full rounded-2xl object-cover ring-1 ring-white/10" />;
}

// ── 눈 위 발자국 ───────────────────────────────────────────────────────────────────────────────────────────────────
// The front yard from above (lib/missingStudy/trail.ts has the rules). Visible prints, the steps and the dug spot by the
// hedge are given; a tap on a snow cell puts a step there or takes it away. The painted yard (pic) lies under the cells
// once it is there; until then the snow, the house edge and the hedge are drawn here.
const TC = 40;

function Print({ x, y, deep, color }: { x: number; y: number; deep?: boolean; color: string }) {
  return <g transform={`translate(${x} ${y})`} fill={color}>
    <ellipse cx={-5} cy={3} rx={4} ry={7.5} transform="rotate(-8 -5 3)" opacity={deep ? 1 : 0.85} />
    <ellipse cx={5} cy={-4} rx={4} ry={7.5} transform="rotate(8 5 -4)" opacity={deep ? 1 : 0.85} />
  </g>;
}

function TrailPad({ board, label, done, onFilled }: { board: Extract<Logic2Board, { type: 'trail' }>; label: string; done: boolean; onFilled: (code: string) => void }) {
  const n = board.size, W = n * TC;
  const [marked, setMarked] = useState<boolean[]>(() => new Array(n * n).fill(false));
  const pic = usePic(board.pic);
  const code = trailCode(board, marked);
  const sent = useRef(false);
  useEffect(() => {
    if (!code || done || sent.current) return;
    sent.current = true;
    play('unlock'); buzz([20, 40, 60]);
    const t = window.setTimeout(() => onFilled(code), 650);
    return () => window.clearTimeout(t);
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!code) sent.current = false; }, [code]);
  const fixed = (i: number) => i === board.start || i === board.end || board.prints.includes(i);
  const xy = (i: number) => ({ x: (i % n) * TC + TC / 2, y: Math.floor(i / n) * TC + TC / 2 });
  const on = (i: number) => marked[i] || fixed(i);
  // the trail as traced so far: a line between marked neighbours (the whole walk in gold once it keeps the rules)
  const links: [number, number][] = [];
  for (let i = 0; i < n * n; i++) {
    if (!on(i)) continue;
    if (i % n < n - 1 && on(i + 1)) links.push([i, i + 1]);
    if (i + n < n * n && on(i + n)) links.push([i, i + n]);
  }
  const toggle = (i: number) => { if (done) return; play('line'); setMarked((m) => { const next = [...m]; next[i] = !next[i]; return next; }); };
  return <div className="flex w-full max-w-[340px] flex-col items-center gap-2">
    <svg viewBox={`0 0 ${W} ${W}`} className="w-full select-none rounded-2xl ring-1 ring-white/10" role="group" aria-label={label}>
      <defs>
        <linearGradient id="tr-snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6efe3" /><stop offset="1" stopColor="#b9c7dc" /></linearGradient>
      </defs>
      {/* drawn yard: house edge with the steps, hedge on the left, snow */}
      <rect width={W} height={W} fill="url(#tr-snow)" />
      <rect width={W} height={TC} fill="#5a4a3c" />
      <rect x={(board.start % n) * TC + 4} y={6} width={TC - 8} height={TC - 6} rx={3} fill="#8c7a66" />
      {[0, 1, 2].map((k) => <rect key={k} x={(board.start % n) * TC + 4} y={14 + k * 9} width={TC - 8} height={2} fill="#6b5b4a" />)}
      <rect y={TC} width={TC} height={W - TC} fill="#3f5a3a" />
      {Array.from({ length: n - 1 }, (_, k) => <ellipse key={k} cx={TC / 2} cy={TC * (k + 1.5)} rx={TC / 2 - 2} ry={TC / 2 - 4} fill="#f2f5f8" opacity={0.8} />)}
      {/* the painted yard: its hedge band is the left 1/7 already, its porch band runs to 18% of the height, so it is
          stretched 4.5% taller and lifted for the porch's edge to meet the house row (1/7) */}
      {pic && pic !== 'wait' && <image href={pic} x={0} y={-0.045 * W} width={W} height={1.045 * W} preserveAspectRatio="none" />}
      {/* cells of the yard */}
      {Array.from({ length: n * n }, (_, i) => i).filter((i) => walkable(board, i) && i !== board.start).map((i) => {
        const { x, y } = xy(i);
        return <rect key={`g${i}`} x={x - TC / 2 + 0.5} y={y - TC / 2 + 0.5} width={TC - 1} height={TC - 1} fill="none" stroke="#2c3a52" strokeOpacity={0.18} />;
      })}
      {links.map(([a, b]) => { const p = xy(a), q = xy(b); return <line key={`l${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} stroke={code ? '#d4b06a' : '#4d6f9c'} strokeOpacity={code ? 0.95 : 0.45} strokeWidth={code ? 6 : 4} strokeLinecap="round" />; })}
      {board.props.map((p) => { const { x, y } = xy(p.at);
        return p.kind === 'lamp'
          ? <g key={`p${p.at}`}><circle cx={x} cy={y} r={15} fill="#ffd27a" opacity={0.35} /><circle cx={x} cy={y} r={7} fill="#2d2a26" /><circle cx={x} cy={y} r={4} fill="#ffe7a8" /></g>
          : <g key={`p${p.at}`}><circle cx={x} cy={y} r={13} fill="#857b70" /><circle cx={x} cy={y} r={9} fill="#f4f6f8" /></g>; })}
      {board.prints.map((i) => { const { x, y } = xy(i); return <Print key={`v${i}`} x={x} y={y} deep color="#3b4d6b" />; })}
      {marked.map((m, i) => (m && !fixed(i) ? <Print key={`m${i}`} x={xy(i).x} y={xy(i).y} color="#6f8fbf" /> : null))}
      {(() => { const { x, y } = xy(board.end); return <g><ellipse cx={x} cy={y} rx={15} ry={12} fill="#c9d3e2" stroke="#6b7a92" strokeWidth={2} strokeDasharray="3 3" /><Print x={x} y={y} deep color="#3b4d6b" /></g>; })()}
      {/* taps */}
      {Array.from({ length: n * n }, (_, i) => i).filter((i) => walkable(board, i) && !fixed(i)).map((i) => {
        const { x, y } = xy(i);
        return <rect key={`t${i}`} role="button" aria-label={say('눈 {0}-{1}{2}', Math.floor(i / n), i % n, marked[i] ? say(' · 발자국') : '')} x={x - TC / 2} y={y - TC / 2} width={TC} height={TC} fill="transparent" onClick={() => toggle(i)} />;
      })}
    </svg>
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10.5px] font-bold text-white/60">
      <span className="inline-flex items-center gap-1"><svg viewBox="-13 -13 26 26" className="h-4 w-4"><Print x={0} y={0} deep color="#c9d8ef" /></svg>{say('남은 자국')}</span>
      <span className="inline-flex items-center gap-1"><svg viewBox="-13 -13 26 26" className="h-4 w-4"><ellipse rx={10} ry={8} fill="none" stroke="#c9d8ef" strokeWidth={2} strokeDasharray="3 3" /></svg>{say('헤집은 자리')}</span>
      <span className="inline-flex items-center gap-1"><svg viewBox="-13 -13 26 26" className="h-4 w-4"><circle r={6} fill="#2d2a26" /><circle r={3.5} fill="#ffe7a8" /></svg>{say('가로등')}</span>
      <span className="inline-flex items-center gap-1"><svg viewBox="-13 -13 26 26" className="h-4 w-4"><circle r={9} fill="#857b70" /><circle r={6} fill="#f4f6f8" /></svg>{say('돌 화분')}</span>
    </div>
    {!done && <ClearButton onClear={() => setMarked(new Array(n * n).fill(false))} />}
  </div>;
}

function ClearButton({ onClear }: { onClear: () => void }) {
  return <button type="button" onClick={() => { play('whoosh'); onClear(); }} className="ms-press inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 text-[11px] font-bold text-white/75"><RotateCcw size={11} />{say('지우기')}</button>;
}

function StrokeBoard({ board, done, onFilled }: { board: Extract<Logic2Board, { type: 'onestroke' }>; done: boolean; onFilled: (code: string) => void }) {
  const p = { size: board.size, numbers: board.numbers };
  const { marks, apply, solved, clear } = useMarks(strokeGeometry(board.size).edgeCount, (m) => (strokeSolved(p, m) ? encodeEdges(m) : null), onFilled, done);
  return <div className="flex w-full max-w-[320px] flex-col items-center gap-2">
    <OneStrokeBoard board={{ kind: 'onestroke', size: board.size, seed: 0, numbers: board.numbers, answer: [] }} marks={marks} readOnly={done} solved={done || solved}
      onMarks={(changes) => { apply(changes); play('line'); }} />
    {!done && <ClearButton onClear={clear} />}
  </div>;
}

function HitoriPad({ board, done, onFilled }: { board: Extract<Logic2Board, { type: 'hitori' }>; done: boolean; onFilled: (code: string) => void }) {
  const p = { size: board.size, grid: board.grid };
  const { marks, apply, solved, clear } = useMarks(board.size * board.size, (m) => (hitoriSolved(p, m) ? encodeCells(m) : null), onFilled, done);
  return <div className="flex w-full max-w-[320px] flex-col items-center gap-2">
    <HitoriBoard board={{ kind: 'hitori', size: board.size, seed: 0, grid: board.grid, answer: [] }} marks={marks} readOnly={done} solved={done || solved} onMarks={apply} />
    {!done && <ClearButton onClear={clear} />}
  </div>;
}

// ── 주방 칼꽂이 ────────────────────────────────────────────────────────────────────────────────────────────────────
// The block cut away: each slot is the shape of its blade. Pick a knife from the tray, then a slot; a knife in a slot
// goes back to the tray when tapped. With all three in, the slots are sent left to right ('empty' for a slot left open).

const DEPTH = 150, TOP = 58, SLOT_X = (i: number) => 38 + i * 56;
/** A blade pointing down from `top` (spine on the left). */
function bladePath(cx: number, top: number, k: KnifeShape) {
  const len = k.len * DEPTH, w = Math.max(7, k.width * DEPTH), x0 = cx - w / 2, x1 = cx + w / 2, end = top + len;
  if (k.edge === 'flat') return `M${x0} ${top}H${x1}V${end - 4}Q${x1} ${end} ${x1 - 4} ${end}H${x0 + 3}Q${x0} ${end} ${x0} ${end - 3}Z`;
  if (k.edge === 'point') return `M${x0} ${top}H${x1}V${top + len * 0.55}Q${x1} ${top + len * 0.85} ${cx} ${end}Q${x0} ${top + len * 0.8} ${x0} ${top + len * 0.6}Z`;
  if (k.edge === 'serrated') {
    let d = `M${x0} ${top}H${x1}`;
    const teeth = Math.floor((len - w) / 6);
    for (let t = 0; t < teeth; t++) d += `L${x1 + 2} ${top + t * 6 + 3}L${x1} ${top + t * 6 + 6}`;
    return `${d}V${end - w / 2}Q${x1} ${end} ${cx} ${end}Q${x0} ${end} ${x0} ${end - w / 2}Z`;
  }
  return `M${x0} ${top}H${x1}V${top + len * 0.6}Q${x1} ${top + len * 0.92} ${x0} ${end}Z`;
}
function Handle({ cx, bottom, lift = false }: { cx: number; bottom: number; lift?: boolean }) {
  return <g>
    <rect x={cx - 7} y={bottom - 44} width={14} height={44} rx={5} fill={lift ? '#a8642c' : '#7a4520'} stroke="#3b1f0c" strokeWidth={1.2} />
    {[12, 24, 36].map((y) => <circle key={y} cx={cx} cy={bottom - y} r={1.6} fill="#e8d6b0" />)}
    <rect x={cx - 8} y={bottom - 3} width={16} height={4} rx={1} fill="#c9ccd2" />
  </g>;
}

export function KnifeSlotsLock({ spec, onSubmit, onRules }: { spec: LockSpec; onSubmit: (code: string) => Promise<LockFeedback>; onRules?: () => void }) {
  const [inSlot, setInSlot] = useState<(string | null)[]>(() => KNIFE_SLOTS.map(() => null));
  const [held, setHeld] = useState<string | null>(null);
  const [state, setState] = useState<LockFeedback>('idle');
  const tray = sayAll(KNIVES).filter((k) => !inSlot.includes(k.id));
  const busy = state === 'busy' || state === 'open';
  const send = async (slots: (string | null)[]) => {
    setState('busy');
    const r = await onSubmit(slots.map((x) => x ?? 'empty').join(' '));
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); return; }
    if (r === 'wrong') { play('wrong'); buzz([60, 40, 60]); }
    window.setTimeout(() => setState('idle'), 1200);
  };
  const tapSlot = (i: number) => {
    if (busy) return;
    if (inSlot[i]) { play('tap'); setInSlot((s) => s.map((x, k) => (k === i ? null : x))); return; }
    if (!held) return;
    const next = inSlot.map((x, k) => (k === i ? held : x));
    play('line'); buzz(10);
    setInSlot(next); setHeld(null);
    if (sayAll(KNIVES).every((k) => next.includes(k.id))) void send(next);
  };
  const W = 300, H = 476, trayTop = 246;
  return (
    <div className="flex flex-col items-center gap-2.5">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <ArtStrip pic={KNIFE_PIC} />
      <svg viewBox={`0 0 ${W} ${H}`} className={`w-full max-w-[320px] select-none ${state === 'wrong' ? 'ms-shake' : ''}`} role="application" aria-label={spec.title}>
        <defs>
          <linearGradient id="kb-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5a32" /><stop offset="1" stopColor="#5a3418" /></linearGradient>
          <linearGradient id="kb-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f2f4f7" /><stop offset=".55" stopColor="#c3c8cf" /><stop offset="1" stopColor="#8d949c" /></linearGradient>
        </defs>
        <rect x={10} y={TOP - 8} width={W - 20} height={DEPTH + 22} rx={10} fill="url(#kb-wood)" stroke="#3b1f0c" strokeWidth={2} />
        {KNIFE_SLOTS.map((slot, i) => {
          const knife = sayAll(KNIVES).find((k) => k.id === inSlot[i]);
          return <g key={i} onClick={() => tapSlot(i)} className={busy ? '' : 'cursor-pointer'} role="button" aria-label={say('{0}번 칸{1}', i + 1, knife ? ` · ${knife.label}` : '')}>
            <rect x={SLOT_X(i) - 26} y={TOP - 56} width={52} height={DEPTH + 66} fill="transparent" />
            <path d={bladePath(SLOT_X(i), TOP, slot)} fill="#1a0f07" stroke={held && !knife ? '#ffe29a' : '#2c1708'} strokeWidth={held && !knife ? 1.6 : 1} strokeDasharray={held && !knife ? '4 3' : undefined} />
            {knife && <><path d={bladePath(SLOT_X(i), TOP, knife)} fill="url(#kb-steel)" opacity={0.92} /><Handle cx={SLOT_X(i)} bottom={TOP - 6} /></>}
            <text x={SLOT_X(i)} y={TOP + DEPTH + 10} textAnchor="middle" fontSize={10} fontWeight={800} fill="#f3d9a8" opacity={0.8}>{i + 1}</text>
          </g>;
        })}
        <text x={W / 2} y={trayTop - 8} textAnchor="middle" fontSize={11} fontWeight={800} fill="#ffffff" opacity={0.55}>{say('건조대의 칼')}</text>
        {tray.map((k, j) => {
          const cx = 75 + j * 75, on = held === k.id;
          return <g key={k.id} onClick={() => { if (busy) return; play('tap'); setHeld(on ? null : k.id); }} className={busy ? '' : 'cursor-pointer'} role="button" aria-label={`${k.label}${on ? say(' · 고름') : ''}`}>
            <rect x={cx - 32} y={trayTop} width={64} height={H - trayTop - 4} rx={12} fill={on ? 'rgba(212,176,106,.22)' : 'rgba(255,255,255,.05)'} stroke={on ? GOLD : 'rgba(255,255,255,.12)'} strokeWidth={on ? 2 : 1} />
            <Handle cx={cx} bottom={trayTop + 54} lift={on} />
            <path d={bladePath(cx, trayTop + 56, k)} fill="url(#kb-steel)" />
            <text x={cx} y={H - 12} textAnchor="middle" fontSize={11} fontWeight={900} fill={on ? '#ffe29a' : '#ffffff'} opacity={on ? 1 : 0.75}>{k.label}</text>
          </g>;
        })}
        {tray.length === 0 && <text x={W / 2} y={trayTop + 100} textAnchor="middle" fontSize={12} fontWeight={800} fill="#ffffff" opacity={0.45}>{say('남은 칼을 다 꽂았다')}</text>}
      </svg>
      <p className="text-center text-[11px] font-bold text-white/55">{held ? say('꽂을 칸을 누르세요') : say('칼을 고른 뒤 칸을 누르면 꽂힌다 · 꽂힌 칼을 누르면 뽑힌다')}</p>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" disabled={busy} onClick={() => { play('whoosh'); setInSlot(KNIFE_SLOTS.map(() => null)); setHeld(null); }} className="ms-press inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15 disabled:opacity-40"><RotateCcw size={12} />{say('다시')}</button>
      </div>
      <Note state={state} wrong={say('칼이 칸에 맞지 않는다. 날의 길이와 폭을 다시 보자')} />
    </div>
  );
}
