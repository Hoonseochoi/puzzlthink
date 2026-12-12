"use client";

// 1막's hand puzzles. LogicLock puts one of the site's logic boards (슬리더링크, 한붓길, 히토리) on a lock: the board is
// checked by its rules in the browser, and once it is filled by them it sends itself (the filled board is the code;
// every board here has one answer, so the rules are enough). KnifeSlotsLock is the kitchen's knife block: put the
// knives still in the house back into the slots their blades fit. Neither shows an answer: the server compares.
import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { LockSpec } from '@/lib/missingStudy/types';
import { KNIFE_SLOTS, KNIVES, type KnifeShape, type Logic2Board } from '@/lib/missingStudy/puzzles2';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { isSolved as strokeSolved, encodeEdges, geometry as strokeGeometry } from '@/lib/onestroke';
import { isSolved as hitoriSolved, encodeCells } from '@/lib/hitori';
import type { LockFeedback } from '../missingStudy/Locks';
import { SlitherLock } from '../missingStudy/Puzzles';
import OneStrokeBoard from '../logic/OneStrokeBoard';
import HitoriBoard from '../logic/HitoriBoard';
import { Note, RulesButton } from './Locks2';

const GOLD = '#d4b06a';

/** How to play, one line under each board. */
const HOW: Record<Logic2Board['type'], string> = {
  loop: '점에서 점으로 끌어 선을 긋고, 선을 누르면 ✕ 표시',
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
  const retry = sent && state === 'idle' ? <button type="button" onClick={() => void send(sent)} className="ms-press rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f]" style={{ background: GOLD }}>다시 보내기</button> : null;
  return (
    <div className="flex flex-col items-center gap-2.5">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      {board.type === 'loop'
        ? <div className="w-full"><SlitherLock board={board} label={spec.title} solved={state === 'open'} onSolved={(code) => void send(code)} /></div>
        : board.type === 'onestroke' ? <StrokeBoard board={board} done={state === 'open' || state === 'busy'} onFilled={(code) => void send(code)} />
          : <HitoriPad board={board} done={state === 'open' || state === 'busy'} onFilled={(code) => void send(code)} />}
      {board.type !== 'loop' && <p className="text-center text-[11px] font-bold text-white/55">{HOW[board.type]}</p>}
      <div className="flex items-center gap-2"><RulesButton onRules={onRules} />{retry}</div>
      <Note state={state} wrong="규칙은 맞는데 열리지 않는다. 다시 살펴보자" />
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

function ClearButton({ onClear }: { onClear: () => void }) {
  return <button type="button" onClick={() => { play('whoosh'); onClear(); }} className="ms-press inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-1 text-[11px] font-bold text-white/75"><RotateCcw size={11} />지우기</button>;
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
  const tray = KNIVES.filter((k) => !inSlot.includes(k.id));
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
    if (KNIVES.every((k) => next.includes(k.id))) void send(next);
  };
  const W = 300, H = 476, trayTop = 246;
  return (
    <div className="flex flex-col items-center gap-2.5">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className={`w-full max-w-[320px] select-none ${state === 'wrong' ? 'ms-shake' : ''}`} role="application" aria-label={spec.title}>
        <defs>
          <linearGradient id="kb-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5a32" /><stop offset="1" stopColor="#5a3418" /></linearGradient>
          <linearGradient id="kb-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#f2f4f7" /><stop offset=".55" stopColor="#c3c8cf" /><stop offset="1" stopColor="#8d949c" /></linearGradient>
        </defs>
        <rect x={10} y={TOP - 8} width={W - 20} height={DEPTH + 22} rx={10} fill="url(#kb-wood)" stroke="#3b1f0c" strokeWidth={2} />
        {KNIFE_SLOTS.map((slot, i) => {
          const knife = KNIVES.find((k) => k.id === inSlot[i]);
          return <g key={i} onClick={() => tapSlot(i)} className={busy ? '' : 'cursor-pointer'} role="button" aria-label={`${i + 1}번 칸${knife ? ` · ${knife.label}` : ''}`}>
            <rect x={SLOT_X(i) - 26} y={TOP - 56} width={52} height={DEPTH + 66} fill="transparent" />
            <path d={bladePath(SLOT_X(i), TOP, slot)} fill="#1a0f07" stroke={held && !knife ? '#ffe29a' : '#2c1708'} strokeWidth={held && !knife ? 1.6 : 1} strokeDasharray={held && !knife ? '4 3' : undefined} />
            {knife && <><path d={bladePath(SLOT_X(i), TOP, knife)} fill="url(#kb-steel)" opacity={0.92} /><Handle cx={SLOT_X(i)} bottom={TOP - 6} /></>}
            <text x={SLOT_X(i)} y={TOP + DEPTH + 10} textAnchor="middle" fontSize={10} fontWeight={800} fill="#f3d9a8" opacity={0.8}>{i + 1}</text>
          </g>;
        })}
        <text x={W / 2} y={trayTop - 8} textAnchor="middle" fontSize={11} fontWeight={800} fill="#ffffff" opacity={0.55}>뽑아 둔 칼</text>
        {tray.map((k, j) => {
          const cx = 75 + j * 75, on = held === k.id;
          return <g key={k.id} onClick={() => { if (busy) return; play('tap'); setHeld(on ? null : k.id); }} className={busy ? '' : 'cursor-pointer'} role="button" aria-label={`${k.label}${on ? ' · 고름' : ''}`}>
            <rect x={cx - 32} y={trayTop} width={64} height={H - trayTop - 4} rx={12} fill={on ? 'rgba(212,176,106,.22)' : 'rgba(255,255,255,.05)'} stroke={on ? GOLD : 'rgba(255,255,255,.12)'} strokeWidth={on ? 2 : 1} />
            <Handle cx={cx} bottom={trayTop + 54} lift={on} />
            <path d={bladePath(cx, trayTop + 56, k)} fill="url(#kb-steel)" />
            <text x={cx} y={H - 12} textAnchor="middle" fontSize={11} fontWeight={900} fill={on ? '#ffe29a' : '#ffffff'} opacity={on ? 1 : 0.75}>{k.label}</text>
          </g>;
        })}
        {tray.length === 0 && <text x={W / 2} y={trayTop + 100} textAnchor="middle" fontSize={12} fontWeight={800} fill="#ffffff" opacity={0.45}>남은 칼을 다 꽂았다</text>}
      </svg>
      <p className="text-center text-[11px] font-bold text-white/55">{held ? '꽂을 칸을 누르세요' : '칼을 고른 뒤 칸을 누르면 꽂힌다 · 꽂힌 칼을 누르면 뽑힌다'}</p>
      <div className="flex items-center gap-2">
        <RulesButton onRules={onRules} />
        <button type="button" disabled={busy} onClick={() => { play('whoosh'); setInSlot(KNIFE_SLOTS.map(() => null)); setHeld(null); }} className="ms-press inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black ring-1 ring-white/15 disabled:opacity-40"><RotateCcw size={12} />다시</button>
      </div>
      <Note state={state} wrong="칼이 칸에 맞지 않는다. 날의 길이와 폭을 다시 보자" />
    </div>
  );
}
