"use client";

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Eraser, Lightbulb, PencilLine, Volume2, VolumeX } from 'lucide-react';
import type { AnswerCheck } from '@/lib/answerCheck';
import { combosFor, feedback, isSolved, runIndex, runs, type KakuroPuzzle } from '@/lib/kakuro';
import { logicSoundOn, playLogicChime, playLogicTok, setLogicSound } from '@/lib/gameAudio';
import { LEFT_OPACITY, LeftRing, WrongCell } from '@/components/logic/AnswerMarks';
import { StoneDefs } from '@/components/logic/StoneFace';
import { NumberStone } from '@/components/logic/NuriStone';
import { KAKURO_ACCENT, KAKURO_INK } from './KakuroArt';

const TILE = '#26222a';
const TILE_ALT = '#231f27';
const CLUE = '#0f0d12';
const EDGE = '#0a090c';
const HINT_KEY = 'puzzlthink_kakuro_hint';

/** Pencil marks: per white cell, a bit mask of digits 1…9 (bit d). Kept by the game so a new board clears them. */
export type KakuroNotes = Record<number, number>;

/**
 * The 카쿠로 board: black clue cells split by a diagonal (the across sum above it, the down sum below), white cells that
 * take a white number stone. Tap a white cell, then a digit on the pad (or type it; arrows move, Backspace clears,
 * M toggles notes). 메모 keeps small candidate digits in the cell (not moves; placing a digit clears it from the notes
 * of its runs). A digit repeated in a run frowns in red; a clue whose run can no longer make its sum turns red, and
 * one whose run is full and right lights up. 조합 shows the digit sets that still make the selected cell's two sums.
 * `check`: a room match is over: the answer over my marks, with the wrong ones and the ones left (looks only).
 */
export default function KakuroBoard({ puzzle, marks, answer, notes, onNotes, onMarks, readOnly = false, solved = false, showAnswer = false, check = null }: {
  puzzle: KakuroPuzzle; marks: number[]; answer: number[]; notes: KakuroNotes; onNotes: (next: KakuroNotes) => void;
  onMarks?: (cell: number, value: number) => void; readOnly?: boolean; solved?: boolean; showAnswer?: boolean; check?: AnswerCheck | null;
}) {
  const t = useTranslations('Kakuro');
  const n = puzzle.size;
  const prefix = `kk${useId().replace(/[:«»]/g, '')}`;
  const svgRef = useRef<SVGSVGElement>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [memo, setMemo] = useState(false);
  const [hint, setHint] = useState(false);
  const [sound, setSound] = useState(true);
  useEffect(() => {
    setSound(logicSoundOn()); // eslint-disable-line react-hooks/set-state-in-effect -- read the saved choices once
    try { setHint(localStorage.getItem(HINT_KEY) === '1'); } catch { /* optional */ }
  }, []);
  useEffect(() => { setSel(null); }, [puzzle]); // eslint-disable-line react-hooks/set-state-in-effect -- reset per board

  const rs = runs(puzzle);
  const of = useMemo(() => runIndex(puzzle), [puzzle]);
  const shown = showAnswer ? answer : marks;
  const { dup, badRun, doneRun } = useMemo(() => feedback(puzzle, shown), [puzzle, shown]);
  const allDone = solved || (!readOnly && !showAnswer && isSolved(puzzle, marks));

  // A chime when a run is made, a bigger one when the board is solved (only for the player's own moves).
  const doneCount = useRef(doneRun.size);
  useEffect(() => {
    if (!readOnly && doneRun.size > doneCount.current) playLogicChime('ding');
    doneCount.current = doneRun.size;
  }, [doneRun, readOnly]);
  const wasSolved = useRef(solved);
  useEffect(() => { if (solved && !wasSolved.current && !showAnswer) playLogicChime('cheer'); wasSolved.current = solved; }, [solved, showAnswer]);

  const put = (value: number) => {
    if (readOnly || sel === null || puzzle.black[sel]) return;
    if (memo && value > 0) {
      onNotes({ ...notes, [sel]: (notes[sel] ?? 0) ^ (1 << value) });
      playLogicTok(2, false);
      return;
    }
    if (value === 0 && !marks[sel] && notes[sel]) { onNotes({ ...notes, [sel]: 0 }); return; }
    if (marks[sel] === value) return;
    playLogicTok(value ? 0 : 1, value === 0);
    if (value) {
      // The digit is now taken in both runs: drop it from their notes.
      const mates = of[sel].flatMap((k) => (k >= 0 ? rs[k].cells : []));
      if (mates.some((c) => (notes[c] ?? 0) & (1 << value))) {
        const next = { ...notes };
        for (const c of mates) if (next[c]) next[c] &= ~(1 << value);
        onNotes(next);
      }
    }
    onMarks?.(sel, value);
  };

  const onDown = (e: React.PointerEvent) => {
    if (readOnly) return;
    const box = svgRef.current!.getBoundingClientRect();
    const c = Math.floor(((e.clientX - box.left) / box.width) * n), r = Math.floor(((e.clientY - box.top) / box.height) * n);
    if (r >= 0 && r < n && c >= 0 && c < n && !puzzle.black[r * n + c]) setSel(r * n + c);
  };

  // Keyboard: digits, Backspace / Delete / 0, arrows (to the next white cell that way), M for notes.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyRef.current = (e: KeyboardEvent) => {
      if (readOnly || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (/^[1-9]$/.test(e.key)) { e.preventDefault(); put(Number(e.key)); return; }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { e.preventDefault(); put(0); return; }
      if (e.key === 'm' || e.key === 'M') { setMemo((v) => !v); return; }
      const move: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (!move[e.key]) return;
      e.preventDefault();
      setSel((s) => {
        if (s === null) return puzzle.black.findIndex((b) => !b);
        let r = Math.floor(s / n), c = s % n;
        for (;;) {
          r += move[e.key][0]; c += move[e.key][1];
          if (r < 0 || r >= n || c < 0 || c >= n) return s;
          if (!puzzle.black[r * n + c]) return r * n + c;
        }
      });
    };
  });
  useEffect(() => {
    if (readOnly) return;
    const on = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [readOnly]);

  const selRuns = sel !== null && !readOnly ? of[sel].filter((k) => k >= 0) : [];
  const inSelRun = new Set(selRuns.flatMap((k) => rs[k].cells));
  // Digits already in the selected cell's runs (other cells): dimmed on the pad.
  const taken = new Set(sel === null ? [] : [...inSelRun].filter((c) => c !== sel).map((c) => marks[c]).filter(Boolean));
  const clueSize = n >= 10 ? 0.3 : 0.32;

  return (
    <div className="relative mx-auto w-full max-w-[min(100%,calc(100svh-380px))] lg:max-w-[min(100%,calc(100svh-300px))]">
      <svg
        ref={svgRef} viewBox={`-0.06 -0.06 ${n + 0.12} ${n + 0.12}`} role="img" aria-label={t('boardLabel')} data-testid="kakuro-board" data-size={n}
        className={`block aspect-square w-full touch-none select-none rounded-[16px] shadow-[0_18px_50px_rgba(0,0,0,.45)] ${readOnly ? '' : 'cursor-pointer'}`}
        style={{ background: EDGE }}
        onPointerDown={onDown}
      >
        <StoneDefs prefix={prefix} />
        {Array.from({ length: n * n }, (_, cell) => {
          const r = Math.floor(cell / n), c = cell % n;
          if (puzzle.black[cell]) {
            const a = puzzle.across[cell], d = puzzle.down[cell];
            const ka = a ? of[cell + 1]?.[0] : -1, kd = d ? of[cell + n]?.[1] : -1;
            const tone = (k: number) => (!showAnswer && badRun.has(k) ? '#ff6b78' : doneRun.has(k) || allDone || showAnswer ? KAKURO_ACCENT : 'rgba(255,255,255,.86)');
            const lit = (k: number) => selRuns.includes(k);
            return (
              <g key={`b${cell}`} data-clue={a || d ? `${d || ''}\\${a || ''}` : undefined}>
                <rect x={c + 0.03} y={r + 0.03} width={0.94} height={0.94} rx={0.08} fill={CLUE} stroke={a || d ? 'rgba(255,255,255,.06)' : 'none'} strokeWidth={0.02} />
                {(a > 0 || d > 0) && <line x1={c + 0.1} y1={r + 0.1} x2={c + 0.9} y2={r + 0.9} stroke="rgba(255,255,255,.22)" strokeWidth={0.025} />}
                {a > 0 && lit(ka) && <path d={`M${c + 0.12} ${r + 0.06} L${c + 0.94} ${r + 0.06} L${c + 0.94} ${r + 0.88} Z`} fill={`${KAKURO_ACCENT}33`} />}
                {d > 0 && lit(kd) && <path d={`M${c + 0.06} ${r + 0.12} L${c + 0.06} ${r + 0.94} L${c + 0.88} ${r + 0.94} Z`} fill={`${KAKURO_ACCENT}33`} />}
                {a > 0 && <text x={c + 0.69} y={r + 0.4} textAnchor="middle" fontSize={clueSize} fontWeight={900} fill={tone(ka)} fontFamily="ui-rounded, system-ui, sans-serif">{a}</text>}
                {d > 0 && <text x={c + 0.31} y={r + 0.86} textAnchor="middle" fontSize={clueSize} fontWeight={900} fill={tone(kd)} fontFamily="ui-rounded, system-ui, sans-serif">{d}</text>}
              </g>
            );
          }
          const badTint = !showAnswer && of[cell].some((k) => k >= 0 && badRun.has(k));
          return (
            <g key={`w${cell}`}>
              <rect x={c} y={r} width={1} height={1} fill={(r + c) % 2 ? TILE_ALT : TILE} data-cell={cell} />
              {inSelRun.has(cell) && <rect x={c} y={r} width={1} height={1} fill={`${KAKURO_ACCENT}17`} pointerEvents="none" />}
              {badTint && <rect x={c} y={r} width={1} height={1} fill="rgba(255,77,94,.12)" pointerEvents="none" />}
              <rect x={c} y={r} width={1} height={1} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth={0.02} pointerEvents="none" />
            </g>
          );
        })}
        {sel !== null && !readOnly && (
          <rect x={(sel % n) + 0.05} y={Math.floor(sel / n) + 0.05} width={0.9} height={0.9} rx={0.12} fill={`${KAKURO_ACCENT}22`} stroke={KAKURO_ACCENT} strokeWidth={0.06} pointerEvents="none" />
        )}
        {/* Notes: a small 3×3 of candidates. */}
        {!showAnswer && Object.entries(notes).map(([key, mask]) => {
          const cell = Number(key);
          if (!mask || shown[cell] || puzzle.black[cell]) return null;
          const r0 = Math.floor(cell / n), c0 = cell % n;
          return Array.from({ length: 9 }, (_, j) => j + 1).filter((v) => mask & (1 << v)).map((v) => (
            <text key={`m${cell}-${v}`} x={c0 + 0.22 + ((v - 1) % 3) * 0.28} y={r0 + 0.3 + Math.floor((v - 1) / 3) * 0.28} textAnchor="middle"
              fontSize={0.22} fontWeight={800} fill="rgba(255,255,255,.62)" fontFamily="ui-rounded, system-ui, sans-serif" pointerEvents="none">{v}</text>
          ));
        })}
        {shown.map((v, cell) => {
          if (!v || puzzle.black[cell]) return null;
          const full = (k: number) => k >= 0 && rs[k].cells.every((c) => shown[c]);
          const wrong = !showAnswer && (dup.has(cell) || of[cell].some((k) => full(k) && badRun.has(k)));
          const left = check?.left.has(cell), missed = showAnswer && !check && marks[cell] !== v;
          const happy = allDone || of[cell].every((k) => k < 0 || doneRun.has(k));
          return (
            <g key={`v${cell}`} pointerEvents="none" opacity={left ? LEFT_OPACITY : undefined}>
              {left && <LeftRing cx={(cell % n) + 0.5} cy={Math.floor(cell / n) + 0.52} r={0.43} color={KAKURO_ACCENT} />}
              {missed && <circle cx={(cell % n) + 0.5} cy={Math.floor(cell / n) + 0.52} r={0.44} fill="none" stroke={KAKURO_ACCENT} strokeWidth={0.05} strokeDasharray="0.1 0.07" />}
              <NumberStone prefix={prefix} cx={(cell % n) + 0.5} cy={Math.floor(cell / n) + 0.52} r={0.36} value={v} ring={KAKURO_ACCENT} ink={KAKURO_INK}
                mood={wrong ? 'worried' : happy && !left ? 'happy' : 'idle'} />
            </g>
          );
        })}
        {check && [...check.wrong].map((cell) => <WrongCell key={`w${cell}`} x={cell % n} y={Math.floor(cell / n)} was={marks[cell]} />)}
      </svg>
      {!readOnly && (
        <>
          <div className="mt-3 grid grid-cols-9 gap-1" data-testid="kakuro-pad">
            {Array.from({ length: 9 }, (_, j) => j + 1).map((v) => (
              <button key={v} type="button" onClick={() => put(v)} disabled={sel === null} aria-label={String(v)}
                className={`h-12 rounded-lg text-xl font-black transition disabled:opacity-40 ${memo ? 'bg-white/5 text-(--accent) ring-1 ring-(--accent)/50' : 'bg-white/10 text-white hover:bg-white/15'} ${taken.has(v) ? 'opacity-35' : ''}`}>
                {v}
              </button>
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            <button type="button" onClick={() => put(0)} disabled={sel === null}
              className="flex h-10 items-center justify-center gap-1.5 rounded-lg bg-white/5 text-sm font-bold text-white/75 disabled:opacity-40">
              <Eraser size={15} />{t('erase')}
            </button>
            <button type="button" onClick={() => setMemo((v) => !v)} aria-pressed={memo} data-testid="kakuro-memo"
              className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-bold ${memo ? 'bg-(--accent) text-(--accent-ink)' : 'bg-white/5 text-white/75'}`}>
              <PencilLine size={15} />{t('memo')}
            </button>
            <button type="button" aria-pressed={hint} data-testid="kakuro-hint"
              onClick={() => { const next = !hint; setHint(next); try { localStorage.setItem(HINT_KEY, next ? '1' : '0'); } catch { /* optional */ } }}
              className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-bold ${hint ? 'bg-(--accent)/20 text-(--accent) ring-1 ring-(--accent)/50' : 'bg-white/5 text-white/75'}`}>
              <Lightbulb size={15} />{t('hint')}
            </button>
          </div>
          {hint && (
            <div className="mt-2 min-h-[64px] rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs" data-testid="kakuro-combos">
              {sel === null ? <p className="py-3 text-center text-white/45">{t('hintPick')}</p> : selRuns.map((k) => {
                const run = rs[k];
                const sets = combosFor(run.cells.length, run.sum, run.cells.map((c) => marks[c]));
                return (
                  <div key={k} className="flex items-start gap-2 py-1">
                    <span className="w-[88px] shrink-0 font-black text-white/80">{run.dir === 'across' ? '→' : '↓'} {t('hintRun', { sum: run.sum, len: run.cells.length })}</span>
                    <span className="flex min-w-0 flex-wrap gap-1">
                      {sets.length ? sets.slice(0, 12).map((set) => (
                        <span key={set.join('')} className="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono font-bold tracking-wider text-(--accent)">{set.join('+')}</span>
                      )) : <span className="font-bold text-[#ff8f8f]">{t('hintNone')}</span>}
                      {sets.length > 12 && <span className="px-1 py-0.5 text-white/45">{t('hintMore', { n: sets.length - 12 })}</span>}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          <button type="button" onClick={() => { setLogicSound(!sound); setSound(!sound); }} aria-label={t(sound ? 'soundOff' : 'soundOn')} aria-pressed={sound}
            className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/70 text-white/60 ring-1 ring-white/15">
            {sound ? <Volume2 size={13} /> : <VolumeX size={13} />}
          </button>
        </>
      )}
    </div>
  );
}
