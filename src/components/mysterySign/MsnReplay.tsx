"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronsLeft, ChevronsRight, Pause, Play, X } from 'lucide-react';
import { MSN_CALLS, type MsnEvent, type MsnReplay } from '@/lib/mysterySign';
import type { MarkMood } from './MysterySignMark';
import { HintList, type HintRow, LevelPips, ProblemCard, Sparks, Stamp } from './MsnParts';
import type { MsnCopy } from './copy';

const SPEEDS = [1, 2, 4] as const;
/** Real gaps between moves are kept, but long thinking pauses are cut to this (before the speed-up). */
const MAX_GAP = 2600;
const MIN_GAP = 420;
const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

type Frame = {
  no: number; hints: MsnEvent[]; wrongs: string[]; solved: number; wrong: number; used: number;
  last: MsnEvent | null; answer: string | null; answerTone: 'right' | 'plain';
};

/** What the screen shows after the first `upto` steps. */
function frameAt(events: MsnEvent[], upto: number): Frame {
  const f: Frame = { no: events[0]?.no ?? 1, hints: [], wrongs: [], solved: 0, wrong: 0, used: 0, last: null, answer: null, answerTone: 'plain' };
  for (let i = 0; i < upto; i += 1) {
    const e = events[i];
    if (e.no !== f.no) { f.no = e.no; f.hints = []; f.wrongs = []; f.answer = null; }
    if (e.t === 'call') { f.hints = [...f.hints, e]; f.used += 1; }
    else if (e.t === 'wrong') { f.wrongs = [...f.wrongs, e.guess ?? '']; f.wrong += 1; f.used += 1; }
    else if (e.t === 'right') { f.solved += 1; f.answer = e.guess; f.answerTone = 'right'; }
    else if (e.t === 'skip') { f.used += 1; f.answer = e.guess; f.answerTone = 'plain'; }
    f.last = e;
  }
  return f;
}

/** A top run played back like a sped-up recording: every call (and its side), hint, answer and skip, in order. */
export default function MsnReplayView({ replay, c, onClose }: { replay: MsnReplay; c: MsnCopy; onClose: () => void }) {
  const events = replay.events;
  const [pos, setPos] = useState(0); // steps shown
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(2);
  const timer = useRef(0);
  const frame = useMemo(() => frameAt(events, pos), [events, pos]);
  const total = events.length;
  const done = pos >= total;

  useEffect(() => {
    if (!playing || done) return;
    const prev = events[pos - 1]?.at ?? 0;
    const next = events[pos]?.at ?? prev;
    const wait = Math.max(MIN_GAP, Math.min(MAX_GAP, next - prev)) / speed;
    timer.current = window.setTimeout(() => setPos((p) => Math.min(total, p + 1)), pos === 0 ? 500 : wait);
    return () => window.clearTimeout(timer.current);
  }, [playing, pos, speed, done, events, total]);
  useEffect(() => { if (done) setPlaying(false); }, [done]); // eslint-disable-line react-hooks/set-state-in-effect -- stops at the end
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); if (e.key === ' ') { e.preventDefault(); setPlaying((p) => !p); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const problem = replay.problems[frame.no - 1] ?? null;
  const starts = useMemo(() => {
    const s: number[] = [];
    events.forEach((e, i) => { if (i === 0 || e.no !== events[i - 1].no) s.push(i); });
    return s;
  }, [events]);
  const jump = (dir: 1 | -1) => {
    const cur = starts.filter((s) => s < pos).at(-1) ?? 0;
    const target = dir > 0 ? starts.find((s) => s >= pos && s > cur) ?? total : (pos - cur <= 1 ? starts.filter((s) => s < cur).at(-1) ?? 0 : cur);
    setPos(dir > 0 ? Math.min(total, target + 1) : target);
  };
  const rows: HintRow[] = frame.hints.map((h, i) => ({ key: `${frame.no}-${i}`, x: h.x, y: h.y, c: h.c ?? '', mine: h.me })).reverse();
  const last = frame.last;
  const flash = last && pos > 0 ? last : null;
  const mood: MarkMood = flash?.t === 'right' ? 'right' : flash?.t === 'wrong' ? 'wrong' : flash?.t === 'call' ? 'zap' : 'idle';
  const at = events[Math.max(0, pos - 1)]?.at ?? 0;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={c.replayTitle}>
      <div className="flex max-h-[100svh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-[18px] border border-white/10 bg-[#100a14] shadow-2xl sm:rounded-[18px]">
        <div className="flex items-center gap-2 border-b border-white/10 px-3 py-2.5">
          <span className="rounded-md bg-(--accent)/20 px-2 py-0.5 font-mono text-[11px] font-black text-(--accent)">#{replay.rank}</span>
          <p className="min-w-0 flex-1 truncate text-sm font-black">{replay.nickname ?? c.member}<span className="ml-2 font-mono text-[11px] font-bold text-white/45">{c.rankLine(replay.score, replay.wrong)}</span></p>
          <button type="button" onClick={onClose} aria-label="close" className="rounded-md p-1.5 text-white/60 hover:bg-white/10"><X size={18} /></button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-2 pt-2.5">
          <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[11px] font-black">
            <div className="flex items-center gap-2"><span className="text-(--accent)">{c.problemN(frame.no)}</span>{problem && <LevelPips level={problem.level} />}</div>
            <div className="flex items-center gap-1.5">
              <span className="rounded bg-[#5dffa8]/12 px-1.5 py-0.5 text-[#5dffa8]">{c.solvedCount(frame.solved)}</span>
              {frame.wrong > 0 && <span className="rounded bg-[#ff5a6e]/12 px-1.5 py-0.5 text-[#ff8d9b]">{c.wrongCount(frame.wrong)}</span>}
              <span className="rounded bg-white/[.06] px-1.5 py-0.5 text-white/55">{c.callsUsed(frame.used, MSN_CALLS)}</span>
            </div>
          </div>
          {problem && (
            <div className="relative">
              <ProblemCard a={problem.a} b={problem.b} mood={mood} moodKey={pos} answer={frame.answer} answerTone={frame.answerTone} shake={flash?.t === 'wrong'} />
              {flash?.t === 'right' && <><Sparks key={`s${pos}`} /><Stamp key={`r${pos}`} tone="right">{c.right}</Stamp></>}
              {flash?.t === 'wrong' && <Stamp key={`w${pos}`} tone="wrong">{c.wrong} <span className="font-mono text-xl opacity-70">{flash.guess}</span></Stamp>}
              {flash?.t === 'skip' && <Stamp key={`k${pos}`} tone="plain">{c.skipped}</Stamp>}
              {flash?.t === 'end' && <Stamp key={`e${pos}`} tone="plain">{c.over}</Stamp>}
            </div>
          )}
          <div className="mt-2 max-h-[34svh] overflow-y-auto">
            <HintList rows={rows} empty={c.replayWaiting} freshKey={flash?.t === 'call' ? rows[0]?.key : undefined} hiddenLabel="" />
          </div>
          {frame.wrongs.length > 0 && (
            <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-white/40"><X size={12} className="text-[#ff8d9b]" />{frame.wrongs.map((w, i) => <span key={i} className="rounded bg-[#ff5a6e]/10 px-1.5 font-mono text-[#ff8d9b] line-through">{w}</span>)}</p>
          )}
        </div>

        {/* transport */}
        <div className="border-t border-white/10 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5">
          <div className="flex items-center gap-2">
            <span className="w-10 font-mono text-[10px] font-bold text-white/45">{clock(at)}</span>
            <input type="range" min={0} max={total} value={pos} onChange={(e) => { setPos(Number(e.target.value)); }} aria-label={c.replayProgress}
              className="h-1.5 flex-1 cursor-pointer accent-[#ff5bd6]" />
            <span className="w-10 text-right font-mono text-[10px] font-bold text-white/45">{pos}/{total}</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => jump(-1)} aria-label={c.prevProblem} className="rounded-md border border-white/12 p-2 text-white/75 active:scale-95"><ChevronsLeft size={18} /></button>
              <button type="button" onClick={() => { if (done) setPos(0); setPlaying((p) => (done ? true : !p)); }} aria-label={playing ? c.pause : c.play}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-(--accent) text-(--accent-ink) shadow-[0_0_16px_var(--accent-glow)] active:scale-95">
                {playing ? <Pause size={20} /> : <Play size={20} className="ml-0.5" />}
              </button>
              <button type="button" onClick={() => jump(1)} aria-label={c.nextProblem} className="rounded-md border border-white/12 p-2 text-white/75 active:scale-95"><ChevronsRight size={18} /></button>
            </div>
            <div className="flex items-center gap-1 rounded-md bg-white/[.05] p-0.5">
              {SPEEDS.map((s) => (
                <button key={s} type="button" onClick={() => setSpeed(s)} className={`rounded px-2.5 py-1.5 font-mono text-xs font-black ${speed === s ? 'bg-white/15 text-white' : 'text-white/45'}`}>{s}x</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
