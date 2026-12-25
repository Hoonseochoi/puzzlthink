"use client";

// EP.3: the hand puzzles — the four plates of the cabinet and the one sheet that has to be worked through again. Each
// is one of the site's own logic boards, which is the point: these are things a puzzle contest would really have. The
// board is checked by its own rules in the browser and sends itself the moment it keeps them; every board here has one
// answer, so the rules are enough and no answer is ever shipped. The server compares what arrives.
import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { LockSpec, Plate3Board } from '@/lib/missingStudy/types';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { setLogicSoundHost } from '@/lib/gameAudio';
import { playContestSfx } from './contestAudio';
import { isSolved as hitoriSolved, encodeCells as hitoriCode } from '@/lib/hitori';
import { isSolved as lightSolved, encodeCells as lightCode } from '@/lib/lightup';
import { isSolved as kenSolved, encodeCells as kenCode } from '@/lib/kenken';
import type { LockFeedback } from '../missingStudy/Locks';
import HitoriBoard from '../logic/HitoriBoard';
import LightUpBoard from '../logic/LightUpBoard';
import KenKenBoard from '../logic/KenKenBoard';

const GOLD = '#d4b06a';

/** How to play, one line under each board. */
const HOW: Record<Plate3Board['type'], string> = {
  sudoku4: '빈 칸을 눌러 1~4를 넣기 · 가로·세로·작은 네모에 같은 수가 두 번 오면 안 된다',
  lightup: '칸을 누를 때마다 등 → 점(등 없음) → 빈칸 · 모든 흰 칸이 밝아야 하고 등끼리 마주 보면 안 된다',
  kenken: '칸을 눌러 수를 넣기 · 굵은 테두리 안의 수들이 왼쪽 위에 적힌 셈이 되어야 한다',
  hitori: '칸을 누를 때마다 검은 돌 → 동그라미(남김) → 빈칸 · 같은 줄에 같은 수가 둘이면 하나는 칠한다',
};

/** Marks for a board, with the site's [index, value] change lists. Once the marks keep the rules (`filled` gives a
 *  code), it goes once; edited away from a filled board, it may go again. */
function useMarks(count: number, filled: (marks: number[]) => string | null, onFilled: (code: string) => void, done: boolean) {
  const [marks, setMarks] = useState<number[]>(() => new Array(count).fill(0));
  const sent = useRef(false);
  const apply = (changes: [number, number][]) => setMarks((prev) => {
    if (changes.every(([i, v]) => prev[i] === v)) return prev;
    const next = [...prev];
    for (const [i, v] of changes) next[i] = v;
    // the boards' own sound is handed over while a plate is open, so the mark is heard through the episode's switch
    playContestSfx(changes.some(([i, v]) => v !== 0 && prev[i] === 0) ? 'cell-o' : 'cell-x');
    return next;
  });
  const code = filled(marks);
  useEffect(() => {
    if (!code || done || sent.current) return;
    sent.current = true;
    play('unlock'); playContestSfx('board-done'); buzz([20, 40, 60]);
    const t = window.setTimeout(() => onFilled(code), 500);
    return () => window.clearTimeout(t);
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!code) sent.current = false; }, [code]);
  return { marks, apply, clear: () => setMarks(new Array(count).fill(0)) };
}

export default function PlateLock3({ spec, plate, onSubmit, onRules }: {
  spec: LockSpec; plate: Plate3Board;
  onSubmit: (code: string) => Promise<LockFeedback>;
  onRules?: () => void;
}) {
  const [state, setState] = useState<LockFeedback>('idle');
  const [sent, setSent] = useState<string | null>(null);
  // one switch rules here: the boards stop making their own sound and stop drawing their own button
  useEffect(() => { setLogicSoundHost(true); return () => setLogicSoundHost(false); }, []);
  const done = state === 'open' || state === 'busy';
  const send = async (code: string) => {
    setSent(code); setState('busy');
    const r = await onSubmit(code);
    setState(r);
    if (r === 'open') { play('unlock'); buzz([20, 40, 80]); }
    if (r === 'wrong') { play('wrong'); window.setTimeout(() => setState('idle'), 1200); }
    // asked too quickly: say so and let the 다시 보내기 button come back
    if (r === 'slow') window.setTimeout(() => setState('idle'), 1200);
  };
  const onFilled = (code: string) => void send(code);

  return (
    <div className="flex flex-col items-center gap-2.5">
      {spec.prompt && <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>}
      {plate.type === 'sudoku4' ? <Sudoku4Pad plate={plate} done={done} onFilled={onFilled} />
        : plate.type === 'hitori' ? <HitoriPad plate={plate} done={done} onFilled={onFilled} />
          : plate.type === 'lightup' ? <LightUpPad plate={plate} done={done} onFilled={onFilled} />
            : <KenKenPad plate={plate} done={done} onFilled={onFilled} />}
      <p className="max-w-[330px] break-keep text-center text-[11px] font-bold leading-4 text-white/55">{HOW[plate.type]}</p>
      <div className="flex items-center gap-2">
        {onRules && <button type="button" onClick={onRules} className="ms-press rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black text-white/70">규칙 보기</button>}
        {sent && state === 'idle' && <button type="button" onClick={() => void send(sent)} className="ms-press rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f]" style={{ background: GOLD }}>다시 보내기</button>}
      </div>
      {state === 'wrong' && <p className="text-center text-[12px] font-black text-[#ff9a9a]">규칙은 맞는데 걸쇠가 안 풀려요. 다시 살펴봐요.</p>}
      {state === 'slow' && <p className="text-center text-[12px] font-bold text-white/60">잠깐만요, 한 번에 하나씩 확인해요.</p>}
    </div>
  );
}

function ClearButton({ onClear }: { onClear: () => void }) {
  return <button type="button" onClick={() => { play('tap'); onClear(); }} className="ms-press flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black text-white/70"><RotateCcw size={13} />지우기</button>;
}

function HitoriPad({ plate, done, onFilled }: { plate: Extract<Plate3Board, { type: 'hitori' }>; done: boolean; onFilled: (code: string) => void }) {
  const p = { size: plate.size, grid: plate.grid };
  const { marks, apply, clear } = useMarks(plate.size * plate.size, (m) => (hitoriSolved(p, m) ? hitoriCode(m) : null), onFilled, done);
  return <div className="flex w-full max-w-[320px] flex-col items-center gap-2">
    <HitoriBoard board={{ kind: 'hitori', size: plate.size, seed: 0, grid: plate.grid, answer: [] }} marks={marks} readOnly={done} solved={done} onMarks={apply} embedded />
    {!done && <ClearButton onClear={clear} />}
  </div>;
}

function LightUpPad({ plate, done, onFilled }: { plate: Extract<Plate3Board, { type: 'lightup' }>; done: boolean; onFilled: (code: string) => void }) {
  const p = { size: plate.size, cells: plate.cells };
  const { marks, apply, clear } = useMarks(plate.size * plate.size, (m) => (lightSolved(p, m) ? lightCode(m) : null), onFilled, done);
  return <div className="flex w-full max-w-[320px] flex-col items-center gap-2">
    <LightUpBoard board={{ kind: 'lightup', size: plate.size, seed: 0, cells: plate.cells, answer: [] }} marks={marks} readOnly={done} solved={done} onMarks={apply} embedded />
    {!done && <ClearButton onClear={clear} />}
  </div>;
}

function KenKenPad({ plate, done, onFilled }: { plate: Extract<Plate3Board, { type: 'kenken' }>; done: boolean; onFilled: (code: string) => void }) {
  const p = { size: plate.size, cages: plate.cages };
  const { marks, apply, clear } = useMarks(plate.size * plate.size, (m) => (kenSolved(p, m) ? kenCode(m) : null), onFilled, done);
  return <div className="flex w-full max-w-[320px] flex-col items-center gap-2">
    <KenKenBoard board={{ kind: 'kenken', size: plate.size, seed: 0, cages: plate.cages, answer: [] }} marks={marks} readOnly={done} solved={done} onMarks={apply} embedded />
    {!done && <ClearButton onClear={clear} />}
  </div>;
}

/** The 4×4 number plate. Small enough to draw here, as EP.2 draws the chairman's safe: the rules are checked by
 *  counting the ways the board can still be filled, so a board that keeps them has the one answer. */
function Sudoku4Pad({ plate, done, onFilled }: { plate: Extract<Plate3Board, { type: 'sudoku4' }>; done: boolean; onFilled: (code: string) => void }) {
  const givens = plate.givens;
  const filled = (m: number[]) => {
    const g = givens.map((v, i) => v || m[i]);
    if (g.some((v) => !v)) return null;
    // the board's own rules: 1…4 once in every row, column and 2×2 box
    for (let k = 0; k < 4; k++) {
      const row = new Set<number>(), col = new Set<number>(), box = new Set<number>();
      const br = (k >> 1) * 2, bc = (k & 1) * 2;
      for (let i = 0; i < 4; i++) {
        row.add(g[k * 4 + i]); col.add(g[i * 4 + k]);
        box.add(g[(br + (i >> 1)) * 4 + bc + (i & 1)]);
      }
      if (row.size !== 4 || col.size !== 4 || box.size !== 4) return null;
    }
    return g.join('');
  };
  const { marks, apply, clear } = useMarks(16, filled, onFilled, done);
  const [at, setAt] = useState<number | null>(null);
  const put = (v: number) => { if (at === null) return; play('tap'); apply([[at, marks[at] === v ? 0 : v]]); };
  return (
    <div className="flex w-full max-w-[280px] flex-col items-center gap-2">
      <div className="grid grid-cols-4 rounded-lg bg-[#1d160f] p-1">
        {Array.from({ length: 16 }, (_, i) => {
          const g = givens[i];
          const v = g || marks[i];
          const r = Math.floor(i / 4), c = i % 4;
          return <button key={i} type="button" data-cell={i} disabled={!!g || done} aria-label={`${r + 1}행 ${c + 1}열`}
            onClick={() => { play('tap'); setAt(i); }}
            className="grid h-[52px] w-[52px] place-items-center text-[22px] font-black tabular-nums disabled:cursor-default"
            style={{ background: at === i ? GOLD : g ? '#e4d6b4' : '#f3ead6', color: g ? '#1d160f' : '#2a6a8a',
              borderLeft: `${c === 2 ? 2 : 0.5}px solid #1d160f`, borderTop: `${r === 2 ? 2 : 0.5}px solid #1d160f` }}>{v || ''}</button>;
        })}
      </div>
      {!done && <>
        <div className="flex gap-1.5">
          {[1, 2, 3, 4].map((v) => <button key={v} type="button" data-num={v} disabled={at === null} onClick={() => put(v)}
            className="ms-press grid h-11 w-11 place-items-center rounded-xl text-[18px] font-black disabled:opacity-35"
            style={{ background: '#2a2010', color: GOLD }}>{v}</button>)}
        </div>
        <ClearButton onClear={() => { clear(); setAt(null); }} />
      </>}
    </div>
  );
}
