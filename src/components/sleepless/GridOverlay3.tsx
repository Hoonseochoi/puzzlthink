"use client";

// EP.3: two sheets of the same grid laid over each other — a checked answer sheet and the key that came sealed with
// it. The player marks the cells that differ; what the marks draw is the whole point, so this file never draws it and
// never says how many there are. The browser only knows the two sheets it was handed (the same two papers the player
// is holding), so marking every cell that differs is a rule it can check: once the marks match, the board sends
// itself as 0/1 per cell and the server compares. No answer is shipped.
import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { Grid3, LockSpec } from '@/lib/missingStudy/types';
import { buzz, play } from '@/lib/missingStudy/sfx';
import type { LockFeedback } from '../missingStudy/Locks';

const GOLD = '#d4b06a';

export default function GridOverlay3({ spec, grid, onSubmit }: {
  spec: LockSpec; grid: Grid3;
  onSubmit: (code: string) => Promise<LockFeedback>;
}) {
  const n = grid.n;
  const count = n * n;
  const [marks, setMarks] = useState<boolean[]>(() => new Array(count).fill(false));
  const [state, setState] = useState<LockFeedback>('idle');
  const [sent, setSent] = useState<string | null>(null);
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

  const tap = (i: number) => {
    if (done) return;
    play('tap');
    const next = marks.map((m, k) => (k === i ? !m : m));
    setMarks(next);
    // every cell that differs marked, and no cell that does not: the rule is kept, so the board goes
    if (next.every((m, k) => m === (grid.sheet[k] !== grid.key[k]))) {
      play('unlock'); buzz([20, 40, 60]);
      window.setTimeout(() => void send(next.map((m) => (m ? '1' : '0')).join('')), 450);
    }
  };

  const side = `min(${Math.floor(92 / n)}vw, 38px)`;
  return (
    <div className="flex flex-col items-center gap-2.5">
      <p className="text-center text-[13px] font-bold text-white/75">{spec.prompt}</p>
      {grid.note && <p className="max-w-[320px] break-keep text-center text-[11.5px] font-bold text-white/50">{grid.note}</p>}
      <div className="flex w-full max-w-[340px] items-center justify-between px-1 text-[10.5px] font-black">
        <span className="text-white/60">{grid.label ?? '문제지'} <span className="text-white/35">큰 글씨</span></span>
        <span className="text-[#7fd8ff]">{grid.keyLabel ?? '해답지'} <span className="text-white/35">작은 글씨</span></span>
      </div>
      <div data-grid-overlay className="grid rounded-lg bg-[#1d160f] p-1" style={{ gridTemplateColumns: `repeat(${n}, ${side})` }}>
        {Array.from({ length: count }, (_, i) => {
          const r = Math.floor(i / n), c = i % n;
          const thick = (x: number) => (n === 9 ? x % 3 === 0 && x !== 0 : false);
          return (
            <button key={i} type="button" data-cell={i} aria-pressed={marks[i]} aria-label={`${r + 1}행 ${c + 1}열`} onClick={() => tap(i)} disabled={done}
              className="relative grid place-items-center font-black tabular-nums"
              style={{ width: side, height: side, fontSize: `calc(${side} * 0.44)`,
                background: marks[i] ? GOLD : '#f3ead6', color: marks[i] ? '#1d160f' : '#2a2016',
                borderLeft: `${thick(c) ? 2 : 0.5}px solid #1d160f`, borderTop: `${thick(r) ? 2 : 0.5}px solid #1d160f` }}>
              {grid.sheet[i] ?? ''}
              <span className="absolute bottom-0 right-[2px] font-black leading-none" style={{ fontSize: `calc(${side} * 0.27)`, color: marks[i] ? '#1d160f99' : '#2a6a8a' }}>{grid.key[i] ?? ''}</span>
            </button>
          );
        })}
      </div>
      <p className="text-center text-[11px] font-bold text-white/55">두 글씨가 다른 칸을 눌러 칠하기 · 다시 누르면 지워진다</p>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => { play('tap'); setMarks(new Array(count).fill(false)); }} disabled={done}
          className="ms-press flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-[12px] font-black text-white/70 disabled:opacity-40"><RotateCcw size={13} />지우기</button>
        {sent && state === 'idle' && <button type="button" onClick={() => void send(sent)} className="ms-press rounded-full px-4 py-2 text-[13px] font-black text-[#1d160f]" style={{ background: GOLD }}>다시 보내기</button>}
      </div>
      {state === 'wrong' && <p className="text-center text-[12px] font-black text-[#ff9a9a]">칠한 칸이 맞는데 아무 일도 없어요. 다시 세어 봐요.</p>}
      {state === 'slow' && <p className="text-center text-[12px] font-bold text-white/60">잠깐만요, 한 번에 하나씩 확인해요.</p>}
    </div>
  );
}
