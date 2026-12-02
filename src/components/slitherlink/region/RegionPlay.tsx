"use client";

import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Check, Clock3, Crown, Eraser, Flag, Loader2, PenLine, Swords, Trash2, Undo2, X } from 'lucide-react';
import { type Mark, type Puzzle, formatClock, geometry, meetsClues } from '@/lib/slitherlink';
import { type ReplayStep, type RunBoard, finishCleared, finishRun, pauseRun, resumeRun, watchToken } from '@/lib/slitherChallenge';
import { type RegionOutcome, type RegionRun, cellLabel, gapText, teamName, teamOf } from '@/lib/regionWar';
import { useSlitherPrefs } from '@/lib/slitherTheme';
import { useFocusPlay } from '@/components/focus/focusStore';
import { checkNewIcons } from '@/components/IconUnlock';
import FlagNotice, { type FlagReason } from '@/components/FlagNotice';
import { BTN, BTN_ACCENT, KICKER, seg } from '@/components/ui/gameUi';
import SlitherBoard, { type Tool, undoOf, useUndoKey } from '../SlitherBoard';

type Step = { changes: [number, Mark][]; t?: number };
type Phase = 'play' | 'checking' | 'done' | 'gaveUp';
const toReplay = (steps: Step[]): ReplayStep[] => steps.map((st) => ({ c: st.changes, t: st.t }));
const fromReplay = (p: Puzzle, saved: ReplayStep[]): Step[] => saved.flatMap((st): Step[] => {
  if (!('c' in st)) return [];
  const changes = (st.c ?? []).filter(([e, v]) => Number.isInteger(e) && e >= 0 && e < p.solution.length && (v === 0 || v === 1 || v === 2)) as [number, Mark][];
  return changes.length ? [{ changes, t: st.t }] : [];
});
const LOCAL_KEY = 'puzzlthink_region_run';
type LocalSave = { run: string; steps: ReplayStep[] };

/**
 * One cell's board in 대항전: a challenge run like 새로운 맵 (the server times it and replays every move through the
 * slither-finish Edge Function), with no hints and no answer at the end (others still play the same board).
 * The board arrives as numbers only (`board`, fetchRunBoard): the answer never reaches the browser, so the clear is
 * spotted by the numbers and the loop (meetsClues). Leaving the page pauses the run on the server; it can be carried on from the map.
 */
export default function RegionPlay({ run, board, restore, onExit }: {
  run: RegionRun; board: RunBoard; restore?: { steps: ReplayStep[]; elapsed: number }; onExit: (changed: boolean) => void;
}) {
  const t = useTranslations('RegionWar');
  const tc = useTranslations('Common');
  const locale = useLocale();
  const { theme, motion } = useSlitherPrefs();
  // No answer here: `solution` stays empty until the loop is closed, then holds the drawn loop (for the clear effects).
  const [puzzle, setPuzzle] = useState<Puzzle>(() => {
    const n = board.dots - 1;
    return { seed: 0, dots: board.dots, rows: n, cols: n, clues: board.clues, solution: new Array<number>(geometry(n, n).edgeCount).fill(0) };
  });
  const [marks, setMarks] = useState<Mark[]>(() => new Array<Mark>(puzzle.solution.length).fill(0));
  const [tool, setTool] = useState<Tool>('pen');
  const [phase, setPhase] = useState<Phase>('play');
  const [outcome, setOutcome] = useState<{ ok: boolean; ms: number; flagged?: boolean; flag?: string | null; region?: RegionOutcome } | null>(null);
  const [confirm, setConfirm] = useState<'clear' | 'giveUp' | null>(null);
  const [undoCount, setUndoCount] = useState(0);
  const [now, setNow] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const marksRef = useRef<Mark[]>(marks);
  const stepsRef = useRef<Step[]>([]);
  const undoRef = useRef<[number, Mark][][]>([]);
  const startRef = useRef(0);
  const pausedRef = useRef<number | null>(null);
  const phaseRef = useRef<Phase>('play');
  const pauseSent = useRef<Promise<unknown> | null>(null);
  const setPhaseNow = (p: Phase) => { phaseRef.current = p; setPhase(p); };
  useFocusPlay(phase === 'play', false);

  // Lay out the board once: a fresh run, or a run carried on (its moves and time so far).
  useEffect(() => {
    const at = Date.now();
    let steps: Step[] = [];
    if (restore) {
      let saved = restore.steps;
      try { const kept = JSON.parse(localStorage.getItem(LOCAL_KEY) ?? 'null') as LocalSave | null; if (kept?.run === run.run && kept.steps.length > saved.length) saved = kept.steps; } catch { /* optional */ }
      steps = fromReplay(puzzle, saved);
    }
    const board = new Array<Mark>(puzzle.solution.length).fill(0);
    for (const st of steps) for (const [e, v] of st.changes) board[e] = v;
    const lastT = steps.reduce((m, st) => Math.max(m, st.t ?? 0), 0);
    marksRef.current = board; stepsRef.current = steps;
    startRef.current = at - (restore ? Math.max(restore.elapsed, lastT) : 0);
    setMarks(board); setStartedAt(startRef.current); setNow(at); // eslint-disable-line react-hooks/set-state-in-effect -- the board is laid out once, on mount
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once per run (the parent keys this by run)
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 250); return () => window.clearInterval(id); }, []);

  const keepLocal = () => { try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ run: run.run, steps: toReplay(stepsRef.current) } satisfies LocalSave)); } catch { /* optional */ } };
  const pause = () => {
    if (phaseRef.current !== 'play' || pausedRef.current !== null) return;
    const at = Date.now();
    pausedRef.current = at; setPausedAt(at);
    keepLocal();
    pauseSent.current = pauseRun(run.run, toReplay(stepsRef.current));
  };
  const unpause = () => {
    const since = pausedRef.current;
    if (since === null) return;
    pausedRef.current = null; setPausedAt(null);
    startRef.current += Date.now() - since; setStartedAt(startRef.current);
    if (phaseRef.current === 'play') (pauseSent.current ?? Promise.resolve()).then(() => resumeRun(run.run)).then(() => {});
  };
  useEffect(() => {
    watchToken();
    // A cleanup that ran without the page leaving (React's double mount while developing) paused the run: carry on.
    if (pausedRef.current !== null && !document.hidden) unpause();
    const onVisibility = () => (document.hidden ? pause() : unpause());
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', pause);
    return () => { document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pagehide', pause); pause(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- handlers read refs only

  const finish = async () => {
    setPhaseNow('checking');
    const { data } = await finishCleared(run.run, toReplay(stepsRef.current));
    try { localStorage.removeItem(LOCAL_KEY); } catch { /* optional */ }
    const res = data as (typeof data & { region?: RegionOutcome }) | null;
    setOutcome(res ? { ok: res.ok, ms: res.ms, flagged: res.flagged, flag: res.flag, region: res.region } : { ok: false, ms: Date.now() - startRef.current });
    setPhaseNow('done');
    if (res?.region && (res.region.result === 'claim' || res.region.result === 'capture')) checkNewIcons(1500);
  };

  const apply = (changes: [number, Mark][], undoing = false) => {
    if (phaseRef.current !== 'play') return;
    if (!undoing) { undoRef.current = [...undoRef.current, undoOf(marksRef.current, changes)]; setUndoCount(undoRef.current.length); }
    const next = [...marksRef.current];
    for (const [e, v] of changes) next[e] = v;
    marksRef.current = next; setMarks(next);
    stepsRef.current = [...stepsRef.current, { changes, t: Date.now() - startRef.current }];
    if (meetsClues(puzzle, next)) { setPuzzle((p) => ({ ...p, solution: next.map((m) => (m === 1 ? 1 : 0)) })); finish(); } else keepLocal();
  };
  const undo = () => {
    if (phaseRef.current !== 'play' || !undoRef.current.length) return;
    const last = undoRef.current[undoRef.current.length - 1];
    undoRef.current = undoRef.current.slice(0, -1); setUndoCount(undoRef.current.length);
    const changes = last.filter(([e, v]) => marksRef.current[e] !== v);
    if (changes.length) apply(changes, true);
  };
  useUndoKey(undo);
  const ask = (what: 'clear' | 'giveUp', then: () => void) => {
    if (confirm !== what) { setConfirm(what); window.setTimeout(() => setConfirm((c) => (c === what ? null : c)), 2500); return; }
    setConfirm(null); then();
  };
  const clearAll = () => ask('clear', () => {
    const changes = marksRef.current.map((_, e) => [e, 0] as [number, Mark]).filter(([e]) => marksRef.current[e] !== 0);
    if (changes.length) apply(changes);
  });
  const giveUp = () => ask('giveUp', () => {
    setPhaseNow('gaveUp');
    try { localStorage.removeItem(LOCAL_KEY); } catch { /* optional */ }
    finishRun(run.run, false, 0).then(() => {});
  });

  const elapsed = phase === 'play' ? Math.max(0, (pausedAt ?? now) - startedAt) : outcome?.ms ?? 0;
  const target = run.target_ms;
  const owner = teamOf(run.owner);
  const ahead = target !== null ? target - elapsed : null;
  const tools: [Tool, typeof PenLine, string][] = [['pen', PenLine, t('toolPen')], ['eraser', Eraser, t('toolEraser')], ['marker', X, t('toolMarker')]];
  const r = outcome?.region;
  // 'trace' (the answer drawn out, replay.ts) and anything else: "not confirmed as solved on the board"; the report carries the flag.
  const flagReason: FlagReason | null = outcome && !outcome.ok && outcome.flagged ? (outcome.flag === 'fast' ? 'fast' : outcome.flag === 'pace' ? 'pace' : 'board') : null;
  const margin = r && r.prev_ms !== null ? Math.max(0, r.prev_ms - r.ms) : null;

  return (
    <div>
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={KICKER}>{t(run.retry ? 'playKickerRetake' : 'playKicker', { cell: cellLabel(run.idx), size: `${run.dots - 1}×${run.dots - 1}` })}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-white/65">
            <span className="flex items-center gap-1"><Clock3 size={13} />{formatClock(elapsed)}</span>
            {target !== null
              ? <span className={`flex items-center gap-1 font-black ${ahead !== null && ahead < 0 ? 'text-[#ff8f8f]' : 'text-(--accent)'}`}><Swords size={13} />{t('playTarget', { time: formatClock(target), team: owner ? teamName(owner.id, locale) : '' })}</span>
              : <span className="font-bold text-[#7ee2ae]">{t('playEmpty')}</span>}
          </p>
        </div>
        {phase === 'play' && <button type="button" onClick={() => { pause(); onExit(false); }} className={`${BTN} shrink-0 !px-2.5`}><ArrowLeft size={14} />{t('playMap')}</button>}
      </div>

      <div data-focus-board style={{ '--focus-reserve': '260px' } as React.CSSProperties}>
        <SlitherBoard puzzle={puzzle} marks={marks} tool={tool} readOnly={phase !== 'play'} onEdges={(changes) => apply(changes)} theme={theme} motion={motion} celebrate={phase === 'done' && !!r && ['claim', 'capture', 'defend'].includes(r.result)} />
      </div>

      {phase === 'play' ? (
        <div className="mx-auto mt-3 max-w-[560px] space-y-2">
          <div className="grid grid-cols-5 gap-1.5">
            {tools.map(([id, Icon, label]) => <button key={id} type="button" onClick={() => setTool(id)} aria-pressed={tool === id} className={`flex flex-col items-center gap-1 py-2.5 ${seg(tool === id)}`}><Icon size={17} />{label}</button>)}
            <button type="button" onClick={undo} disabled={!undoCount} className={`flex flex-col items-center gap-1 py-2.5 ${seg(false)} disabled:opacity-35`}><Undo2 size={17} />{t('toolUndo')}</button>
            <button type="button" onClick={clearAll} className={`flex flex-col items-center gap-1 py-2.5 ${confirm === 'clear' ? 'rounded-md bg-[#e5484d]/20 text-xs font-extrabold text-[#ff8f8f] ring-1 ring-[#e5484d]/50' : seg(false)}`}><Trash2 size={17} />{confirm === 'clear' ? t('confirm') : t('toolClear')}</button>
          </div>
          <button type="button" onClick={giveUp} className={`w-full py-2.5 ${confirm === 'giveUp' ? 'rounded-md bg-[#e5484d]/20 text-xs font-extrabold text-[#ff8f8f] ring-1 ring-[#e5484d]/50' : BTN}`}><Flag size={14} />{confirm === 'giveUp' ? t('giveUpConfirm') : t('giveUp')}</button>
          <p className="break-keep text-center text-[11px] leading-5 text-white/40">{t('playRule')}</p>
        </div>
      ) : (
        <div className="mx-auto mt-4 max-w-[440px] text-center">
          {phase === 'checking' && <p className="flex items-center justify-center gap-2 text-sm text-white/60"><Loader2 size={14} className="animate-spin" />{t('checking')}</p>}
          {phase === 'gaveUp' && <><p className="text-lg font-black">{t('gaveUpTitle')}</p><p className="mt-1 break-keep text-xs text-white/50">{t('gaveUpDesc')}</p></>}
          {phase === 'done' && outcome && (flagReason
            ? <FlagNotice game="slitherlink" name={tc('slitherlink')} reason={flagReason} className="mt-1" facts={{ mode: 'region', run: run.run, board: run.challenge, size: `${run.dots}x${run.dots}`, ms: outcome.ms, cell: run.idx, flag: outcome.flag }} />
            : result(r, outcome.ms, margin))}
          {(phase === 'done' || phase === 'gaveUp') && <button type="button" onClick={() => onExit(true)} className={`${BTN_ACCENT} mt-5 w-full py-3 text-sm`}><ArrowLeft size={15} />{t('backToMap')}</button>}
        </div>
      )}
    </div>
  );

  function result(r: RegionOutcome | undefined, ms: number, margin: number | null) {
    const won = r && (r.result === 'claim' || r.result === 'capture' || r.result === 'defend');
    const team = r?.team ? teamName(r.team, locale) : '';
    return <>
      <p className="flex items-center justify-center gap-2 text-2xl font-black">{won ? <Check size={24} className="text-[#7ee2ae]" /> : <X size={24} className="text-[#ff8f8f]" />}{formatClock(ms)}</p>
      {r?.result === 'claim' && <p className="mt-2 flex items-center justify-center gap-1.5 text-base font-black text-[#ffcf3f]"><Crown size={17} />{t('resClaim', { cell: cellLabel(r.idx), team })}</p>}
      {r?.result === 'capture' && <p className="mt-2 break-keep text-base font-black text-[#ffcf3f]">{t('resCapture', { cell: cellLabel(r.idx), team, prev: teamName(r.prev_team, locale), gap: gapText(margin ?? 0, locale) })}</p>}
      {r?.result === 'defend' && <p className="mt-2 break-keep text-base font-black text-[#7ee2ae]">{t('resDefend', { cell: cellLabel(r.idx), time: formatClock(r.prev_ms ?? 0) })}</p>}
      {r?.result === 'too_slow' && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resTooSlow', { time: formatClock(r.prev_ms ?? 0), gap: gapText(ms - (r.prev_ms ?? 0), locale) })}</p>}
      {r?.result === 'slower_own' && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resSlowerOwn', { time: formatClock(r.prev_ms ?? 0) })}</p>}
      {r?.result === 'season_over' && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resSeasonOver')}</p>}
      {(!r || r.result === 'no_clear' || r.result === 'hint' || r.result === 'no_team' || r.result === 'no_cell') && <p className="mt-2 break-keep text-sm font-bold text-white/70">{t('resNotCounted')}</p>}
      {r?.score === 3 && won && <p className="mt-2 text-xs font-black text-[#ffcf3f]">{t('resThrone')}</p>}
    </>;
  }
}
