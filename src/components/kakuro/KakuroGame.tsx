"use client";

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check, Clock3, Eye, Flag, Loader2, Pause, RotateCcw, Trash2, Undo2 } from 'lucide-react';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import Shards from '@/components/WallGoShards';
import { ResultSupportCard } from '@/components/SupportLink';
import GameHeader from '@/components/ui/GameHeader';
import { BTN, BTN_ACCENT, KICKER, MAIN, NOTE, PANEL_TITLE, SHELL, STAGE, accentVars, fog, seg } from '@/components/ui/gameUi';
import AdSlot from '@/components/AdSlot';
import PlayAreaAd from '@/components/PlayAreaAd';
import { useUndoKey } from '@/components/slitherlink/SlitherBoard';
import { useFocusPlay } from '@/components/focus/focusStore';
import { boardNow } from '@/lib/boardClock';
import { getSupabase } from '@/lib/supabase';
import { KAKURO_LEVELS, generate, isSolved, type KakuroLevel, type KakuroPuzzle } from '@/lib/kakuro';
import KakuroBoard, { type KakuroNotes } from './KakuroBoard';
import { KAKURO_ACCENT, KAKURO_INK } from './KakuroArt';
import { announceGameFinished } from '@/lib/gameFinished';

type Phase = 'making' | 'play' | 'solved' | 'gaveUp';
type Board = { puzzle: KakuroPuzzle; answer: number[]; seed: number };
/** The board in progress at each level, kept in this browser so a reload, a later visit or a trip to another level carries on. */
type Saved = { size: number; seed: number; marks: number[]; notes: KakuroNotes; elapsed: number };
const saveKey = (size: number) => `puzzlthink_kakuro_save_${size}`;
const LAST_KEY = 'puzzlthink_kakuro_level';
const readSave = (size: number): Saved | null => {
  try {
    const v = JSON.parse(localStorage.getItem(saveKey(size)) ?? 'null');
    return v && v.size === size && typeof v.seed === 'number' && Array.isArray(v.marks) && v.marks.length === size * size ? v : null;
  } catch { return null; }
};
const dropSave = (size: number) => { try { localStorage.removeItem(saveKey(size)); } catch { /* optional */ } };
const sizeOf = (lv: KakuroLevel) => KAKURO_LEVELS.find((l) => l.id === lv)!.size;
const newSeed = () => 1 + Math.floor(Math.random() * 2_000_000_000);
const formatClock = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** Play counter (no personal data); quiet when the server does not know 카쿠로 yet. */
const countPlay = () => { getSupabase()?.rpc('count_play', { p_game: 'kakuro', p_mode: 'solo' }).then(() => {}, () => {}); };

/**
 * 카쿠로, practice only: 입문 6×6 · 보통 8×8 · 어려움 10×10 boards drawn in the browser (src/lib/kakuro.ts, one answer each,
 * reachable with no guessing). Timed (the clock stops while the page is hidden), undo, clear, give up to see the answer.
 * The level comes from ?level= (the entry screen's buttons); each level's board in progress is kept in localStorage.
 */
export default function KakuroGame() {
  const t = useTranslations('Kakuro');
  const tc = useTranslations('Common');
  const [level, setLevel] = useState<KakuroLevel>('normal');
  const [board, setBoard] = useState<Board | null>(null);
  const [marks, setMarks] = useState<number[]>([]);
  const [notes, setNotes] = useState<KakuroNotes>({});
  const [phase, setPhase] = useState<Phase>('making');
  const [undoCount, setUndoCount] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [now, setNow] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [endMs, setEndMs] = useState(0);

  const boardRef = useRef<Board | null>(null);
  const marksRef = useRef<number[]>([]);
  const notesRef = useRef<KakuroNotes>({});
  const phaseRef = useRef<Phase>('making');
  const historyRef = useRef<[number, number][]>([]);
  const startedRef = useRef(0);
  const pausedRef = useRef<number | null>(null);
  const timer = useRef<number | null>(null);

  const setPhaseNow = (p: Phase) => { phaseRef.current = p; setPhase(p); };
  const clock = () => (pausedRef.current ?? boardNow()) - startedRef.current;
  const save = () => {
    const b = boardRef.current;
    if (!b || phaseRef.current !== 'play') return;
    const data: Saved = { size: b.puzzle.size, seed: b.seed, marks: marksRef.current, notes: notesRef.current, elapsed: clock() };
    try { localStorage.setItem(saveKey(data.size), JSON.stringify(data)); } catch { /* optional */ }
  };

  /**
   * Opens a level: its saved board if there is one (unless `fresh`), else a new one. Drawing a board can take a few
   * hundred ms on 10×10, so the page shows "making" first. The board being left is saved with its time.
   */
  const start = (lv: KakuroLevel, fresh = false) => {
    if (timer.current) window.clearTimeout(timer.current);
    save();
    const size = sizeOf(lv);
    const restore = fresh ? null : readSave(size);
    try { localStorage.setItem(LAST_KEY, lv); } catch { /* optional */ }
    setLevel(lv); setPhaseNow('making'); setConfirmClear(false);
    timer.current = window.setTimeout(() => {
      const seed = restore?.seed ?? newSeed();
      const { puzzle, answer } = generate(size, seed);
      const b = { puzzle, answer, seed };
      boardRef.current = b; setBoard(b);
      const m0 = restore ? restore.marks.map((v, i) => (puzzle.black[i] ? 0 : Math.max(0, Math.min(9, Math.floor(v) || 0)))) : new Array<number>(size * size).fill(0);
      marksRef.current = m0; setMarks(m0);
      const n0 = restore?.notes && typeof restore.notes === 'object' ? restore.notes : {};
      notesRef.current = n0; setNotes(n0);
      historyRef.current = []; setUndoCount(0);
      pausedRef.current = null; setPausedAt(null);
      const at = boardNow();
      startedRef.current = at - (restore ? Math.max(0, restore.elapsed || 0) : 0); setStartedAt(startedRef.current); setNow(at); setEndMs(0);
      setPhaseNow('play');
      if (!restore) save();
    }, 30);
  };

  useEffect(() => {
    // The level the entry screen asked for, else the last one played here; its saved board carries on.
    const isLevel = (v: string | null): v is KakuroLevel => KAKURO_LEVELS.some((l) => l.id === v);
    const q = new URLSearchParams(window.location.search).get('level');
    let last: string | null = null;
    try { last = localStorage.getItem(LAST_KEY); } catch { /* optional */ }
    start(isLevel(q) ? q : isLevel(last) ? last : 'easy'); // eslint-disable-line react-hooks/set-state-in-effect -- read once from the URL
    return () => { if (timer.current) window.clearTimeout(timer.current); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, on mount
  useEffect(() => { const id = window.setInterval(() => setNow(boardNow()), 250); return () => window.clearInterval(id); }, []);
  // The clock stops while the page is hidden and carries on when it is back; the board is saved on the way out.
  useEffect(() => {
    const pause = () => {
      if (phaseRef.current !== 'play' || pausedRef.current !== null) return;
      const at = boardNow(); pausedRef.current = at; setPausedAt(at); save();
    };
    const unpause = () => {
      const since = pausedRef.current;
      if (since === null) return;
      startedRef.current += boardNow() - since; setStartedAt(startedRef.current);
      pausedRef.current = null; setPausedAt(null);
    };
    const onVisibility = () => (document.hidden ? pause() : unpause());
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', save);
    return () => { document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pagehide', save); save(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- handlers read refs only

  const write = (cell: number, value: number, undoing = false) => {
    const b = boardRef.current;
    if (!b || phaseRef.current !== 'play' || pausedRef.current !== null) return;
    const prev = marksRef.current;
    if (prev[cell] === value) return;
    if (!undoing) { historyRef.current.push([cell, prev[cell]]); setUndoCount(historyRef.current.length); }
    const next = [...prev]; next[cell] = value;
    marksRef.current = next; setMarks(next);
    if (isSolved(b.puzzle, next)) {
      setEndMs(clock()); setPhaseNow('solved'); dropSave(b.puzzle.size); countPlay(); announceGameFinished('win');
    } else save();
  };
  const changeNotes = (next: KakuroNotes) => { notesRef.current = next; setNotes(next); save(); };

  const undo = () => {
    if (phaseRef.current !== 'play') return;
    const last = historyRef.current.pop();
    setUndoCount(historyRef.current.length);
    if (last) write(last[0], last[1], true);
  };
  useUndoKey(undo);

  const clearAll = () => {
    if (!confirmClear) { setConfirmClear(true); window.setTimeout(() => setConfirmClear(false), 2500); return; }
    setConfirmClear(false);
    const b = boardRef.current;
    if (!b || phaseRef.current !== 'play') return;
    const empty = new Array<number>(marksRef.current.length).fill(0);
    historyRef.current = []; setUndoCount(0);
    marksRef.current = empty; setMarks(empty);
    notesRef.current = {}; setNotes({});
    save();
  };

  const giveUp = () => {
    if (!boardRef.current || phaseRef.current !== 'play') return;
    setEndMs(clock()); setPhaseNow('gaveUp'); dropSave(boardRef.current.puzzle.size); announceGameFinished('loss');
  };

  useFocusPlay(phase === 'play', false);
  const elapsed = phase === 'play' ? Math.max(0, (pausedAt ?? now) - startedAt) : endMs;
  const done = phase === 'solved' || phase === 'gaveUp';
  const size = sizeOf(level);
  const filled = board ? marks.filter((v, i) => v && !board.puzzle.black[i]).length : 0;
  const whites = board ? board.puzzle.black.filter((b) => !b).length : 0;

  return (
    <div className={SHELL} style={{ ...accentVars(KAKURO_ACCENT, KAKURO_INK), backgroundImage: fog('255, 154, 92') }}>
      <Shards tint="#3a2418" />
      <GameHeader backHref="/" backLabel="PUZZLTHINK" title={tc('kakuro')} subtitle="KAKURO">
        <GameUpdates game="kakuro" /><BugReport /><LanguageSwitcher compact dark />
        <button type="button" onClick={() => start(level, true)} className={BTN_ACCENT} data-testid="kakuro-new"><RotateCcw size={14} /><span className="hidden sm:inline">{t('newBoard')}</span></button>
      </GameHeader>

      <main className={MAIN}>
        <section className={STAGE}>
          <div className="mb-3 grid grid-cols-3 gap-1.5" data-focus-hide={phase === 'play' ? '' : undefined}>
            {KAKURO_LEVELS.map((l) => (
              <button key={l.id} type="button" onClick={() => start(l.id)} aria-pressed={level === l.id} data-testid={`kakuro-level-${l.id}`}
                className={`flex flex-col items-center justify-center py-2 ${seg(level === l.id)}`}>
                <span>{t(`level_${l.id}`)}</span><span className="font-mono text-[10px] opacity-70">{l.size}×{l.size}</span>
              </button>
            ))}
          </div>

          <div className="mb-3 flex items-end justify-between gap-3 px-1">
            <div>
              <p className={KICKER}>{t('kicker')} · {size}×{size}</p>
              {board && phase === 'play' && <p className="mt-1 font-mono text-[11px] text-white/45" data-testid="kakuro-filled">{t('filled', { n: filled, total: whites })}</p>}
            </div>
            <p className="flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-1.5 font-mono text-sm font-black text-white/85 ring-1 ring-white/10" data-testid="kakuro-clock"><Clock3 size={14} />{formatClock(elapsed)}</p>
          </div>

          <div data-focus-board style={{ '--focus-reserve': '360px' } as React.CSSProperties} className={phase === 'solved' ? 'animate-[logic-pop_.6s_ease]' : ''}>
            {phase === 'making' || !board ? (
              <div className="mx-auto flex aspect-square w-full max-w-[min(100%,calc(100svh-380px))] flex-col items-center justify-center gap-2 rounded-[16px] border border-white/10 bg-black/40 text-sm text-white/55">
                <Loader2 size={20} className="animate-spin text-(--accent)" />{t('making')}
              </div>
            ) : pausedAt !== null && phase === 'play' ? (
              <div className="mx-auto flex aspect-square w-full max-w-[560px] flex-col items-center justify-center gap-3 rounded-[16px] border border-white/10 bg-black/60 p-6 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-(--accent)/15 text-(--accent)"><Pause size={22} /></span>
                <p className="text-lg font-black">{t('pausedTitle')}</p>
              </div>
            ) : (
              <KakuroBoard puzzle={board.puzzle} answer={board.answer} marks={marks} notes={notes} onNotes={changeNotes} onMarks={(c, v) => write(c, v)}
                readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
            )}
          </div>

          {phase === 'play' && board ? (
            <div className="mx-auto mt-2 max-w-[560px] space-y-2">
              <div className="grid grid-cols-3 gap-1.5">
                <button type="button" onClick={undo} disabled={!undoCount} title={t('undoKey')} className={`flex items-center justify-center gap-1.5 py-2.5 ${seg(false)} disabled:opacity-35`}><Undo2 size={16} />{t('undo')}</button>
                <button type="button" onClick={clearAll} className={`flex items-center justify-center gap-1.5 py-2.5 ${confirmClear ? 'rounded-md bg-[#e5484d]/20 text-xs font-extrabold text-[#ff8f8f] ring-1 ring-[#e5484d]/50' : seg(false)}`}><Trash2 size={16} />{confirmClear ? t('clearConfirm') : t('clear')}</button>
                <button type="button" onClick={giveUp} className={`flex items-center justify-center gap-1.5 py-2.5 ${seg(false)}`} data-testid="kakuro-giveup"><Flag size={16} />{t('giveUp')}</button>
              </div>
              <p className="break-keep text-center text-[11px] leading-5 text-white/40">{t('help')}</p>
            </div>
          ) : done && board && (
            <div className="mx-auto mt-4 max-w-[460px] text-center" data-testid="kakuro-result">
              {phase === 'solved' ? <>
                <p className="flex items-center justify-center gap-2 text-2xl font-black"><Check size={24} className="text-[#7ee2ae]" />{t('solvedTitle', { time: formatClock(endMs) })}</p>
                <p className="mt-1 text-xs text-white/50">{t('solvedDesc', { level: t(`level_${level}`), size: `${size}×${size}` })}</p>
              </> : <p className="flex items-center justify-center gap-2 text-lg font-black text-white/80"><Eye size={18} />{t('answerShown')}</p>}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => start(level, true)} className={`py-3 ${BTN_ACCENT}`}><RotateCcw size={14} />{t('newBoard')}</button>
                {level !== 'hard'
                  ? <button type="button" onClick={() => start(level === 'easy' ? 'normal' : 'hard')} className={`py-3 ${BTN}`}>{t('nextLevel', { level: t(`level_${level === 'easy' ? 'normal' : 'hard'}`) })}</button>
                  : <button type="button" onClick={() => start('normal')} className={`py-3 ${BTN}`}>{t('nextLevel', { level: t('level_normal') })}</button>}
              </div>
              {phase === 'solved' && <ResultSupportCard won className="mt-4" />}
              <AdSlot placement="puzzle" tone="dark" compact className="mt-4 border-t border-white/10 pt-4" />
            </div>
          )}
        </section>
        <PlayAreaAd grid />

        <aside className="flex flex-col gap-4" data-focus-hide={phase === 'play' ? '' : undefined}>
          <section className={NOTE}>
            <p className={PANEL_TITLE}>{t('rulesTitle')}</p>
            <ul className="mt-3 space-y-2 text-xs leading-5 text-white/65">{(t.raw('rules') as string[]).map((rule) => <li key={rule} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-(--accent)" /><span className="break-keep">{rule}</span></li>)}</ul>
          </section>
          <section className={NOTE}>
            <p className={PANEL_TITLE}>{t('tipsTitle')}</p>
            <ul className="mt-3 space-y-2 text-xs leading-5 text-white/65">{(t.raw('tips') as string[]).map((tip) => <li key={tip} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-(--accent)" /><span className="break-keep">{tip}</span></li>)}</ul>
          </section>
        </aside>
      </main>
    </div>
  );
}
