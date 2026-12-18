"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, CalendarDays, Check, ChevronLeft, ChevronRight, Copy, Crown, Flag, Lightbulb, Loader2, Lock, Moon, Pause, Play, RotateCcw, Sparkles, Star, Sun, Swords, Trophy, Undo2, X } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import GameBackLink from '@/components/ui/GameBackLink';
import AdSlot from '@/components/AdSlot';
import PlayAreaAd from '@/components/PlayAreaAd';
import { useFocusPlay } from '@/components/focus/focusStore';
import { announceGameFinished } from '@/lib/gameFinished';
import { LEVELS, apply, firstCell, hint as bestMove, isSolved, replay as replayLog, stars as starsFor, type Level, type Move, type Step, type Vehicle } from '@/lib/parking';
import {
  countParkPlay, dayLabel, fmtClock, loadPractice, parkDays, parkFinish, parkMe, parkRanking, parkStart, parkSteps, parkToday, readStars, saveStars,
  type ParkDay, type ParkDayRow, type ParkMe, type ParkOutcome, type ParkRankRow, type PracticeSet,
} from '@/lib/parkingApi';
import ParkingBoard from './ParkingBoard';
import { PARK_ACCENT, type ParkLook } from './VehicleArt';
import { Confetti, LockStamp, StealBanner } from './ParkingFx';

const LOOK_KEY = 'puzzlthink_parking_look';
const LEVEL_KEY = 'puzzlthink_parking_level';
type Mode = 'today' | 'practice';
const modeOf = (m: string | null): Mode => (m === 'practice' ? 'practice' : 'today');

/** What the lot in front of the player is: today's (recorded), a past day (practice on it), or a practice board. */
type Source = { kind: 'today' } | { kind: 'past'; day: string } | { kind: 'practice'; level: Level; idx: number };
type Phase = 'loading' | 'play' | 'exiting' | 'done' | 'error';
type Replay = { start: string; path: Move[]; at: number; playing: boolean; who: string; moves: number };

function useLook(): [ParkLook, (l: ParkLook) => void] {
  const [look, setLook] = useState<ParkLook>('night');
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOOK_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === 'night' || saved === 'day') { setLook(saved); return; }
    } catch { /* optional */ }
    if (window.matchMedia?.('(prefers-color-scheme: light)').matches) setLook('day');
  }, []);
  return [look, (l) => { setLook(l); try { localStorage.setItem(LOOK_KEY, l); } catch { /* optional */ } }];
}

/** Boards after each move of a path (index 0 = the start). */
function framesOf(start: string, path: Move[]) {
  const out = [start];
  for (const m of path) out.push(apply(out[out.length - 1], m) ?? out[out.length - 1]);
  return out;
}

export default function ParkingGame() {
  const t = useTranslations('Parking');
  const locale = useLocale();
  const en = locale === 'en';
  const params = useSearchParams();
  const { user, ready: authReady } = useAuth();
  const [look, setLook] = useLook();
  const night = look === 'night';
  const [motion, setMotion] = useState(true);
  const [mode, setModeState] = useState<Mode>(modeOf(params.get('mode')));
  const [source, setSource] = useState<Source>({ kind: 'today' });
  const [phase, setPhase] = useState<Phase>('loading');
  const [day, setDay] = useState<ParkDay | null>(null);
  const [start, setStart] = useState('');
  const [min, setMin] = useState(0);
  const [board, setBoard] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [hintMove, setHintMove] = useState<Move | null>(null);
  const [hints, setHints] = useState(0);
  const [outcome, setOutcome] = useState<ParkOutcome | null>(null);
  const [localMs, setLocalMs] = useState(0);
  const [practiceSet, setPracticeSet] = useState<PracticeSet | null>(null);
  const [level, setLevel] = useState<Level>('normal');
  const [stars, setStars] = useState<Record<string, number>>({});
  const [ranking, setRanking] = useState<ParkRankRow[] | null>(null);
  const [me, setMe] = useState<ParkMe | null>(null);
  const [days, setDays] = useState<ParkDayRow[] | null>(null);
  const [replay, setReplay] = useState<Replay | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [listTick, setListTick] = useState(0);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const run = useRef<string | null>(null);
  const steps = useRef<Step[]>([]);
  const t0 = useRef(0);
  const finishing = useRef<Promise<ParkOutcome | null> | null>(null);

  const moves = history.length;
  const recorded = source.kind === 'today' && !!user;
  const playing = phase === 'play' && !replay;
  useFocusPlay(playing && moves > 0, false);

  useEffect(() => {
    setMotion(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches); // eslint-disable-line react-hooks/set-state-in-effect
    setStars(readStars());
    try { const lv = localStorage.getItem(LEVEL_KEY); if (lv && (LEVELS as readonly string[]).includes(lv)) setLevel(lv as Level); } catch { /* optional */ }
  }, []);

  const showToast = useCallback((text: string) => { setToast(text); window.setTimeout(() => setToast((x) => (x === text ? null : x)), 2600); }, []);
  const errText = useCallback((e: string) => (e.includes('pool_empty') ? t('poolEmpty') : e.includes('rate') ? t('rate') : e === 'network' || e === 'offline' ? t('offline') : t('error')), [t]);

  /** Puts a board in front of the player, from its start. */
  const lay = useCallback((b: string, fewest: number) => {
    setStart(b); setBoard(b); setMin(fewest); setHistory([]); setHintMove(null); setHints(0); setOutcome(null); setReplay(null); setConfirmRestart(false);
    steps.current = []; finishing.current = null;
    t0.current = performance.now();
    setPhase('play');
  }, []);

  // ── today's lot: the day's view, and a run on the server for a member ──
  const openToday = useCallback(async () => {
    setPhase('loading');
    setSource({ kind: 'today' });
    run.current = null;
    if (user) {
      const r = await parkStart();
      if (r.data) { run.current = r.data.run; setDay(r.data.view); lay(r.data.view.board, r.data.view.min); countParkPlay(); return; }
      if (r.error && !r.error.includes('sign_in')) { showToast(errText(r.error)); }
    }
    const v = await parkToday();
    if (!v.data) { setPhase('error'); if (v.error) showToast(errText(v.error)); return; }
    setDay(v.data);
    lay(v.data.board, v.data.min);
    countParkPlay();
  }, [user, lay, showToast, errText]);

  const openPractice = useCallback(async (lv: Level, idx?: number) => {
    setPhase('loading');
    const set = practiceSet ?? await loadPractice();
    setPracticeSet(set);
    const list = set[lv];
    const all = readStars();
    // the first board of the level not yet at ★3, or the one asked for
    const pick = idx ?? Math.max(0, list.findIndex((_, i) => (all[`${lv}:${i}`] ?? 0) < 3));
    const i = Math.min(pick, list.length - 1);
    setLevel(lv);
    try { localStorage.setItem(LEVEL_KEY, lv); } catch { /* optional */ }
    setSource({ kind: 'practice', level: lv, idx: i });
    run.current = null;
    lay(list[i].board, list[i].min);
    countParkPlay();
  }, [practiceSet, lay]);

  const openPast = useCallback(async (d: string) => {
    setPhase('loading');
    const v = await parkToday(d);
    if (!v.data) { showToast(errText(v.error ?? 'error')); setPhase('play'); return; }
    if (v.data.today) { void openToday(); return; }
    setDay(v.data);
    setSource({ kind: 'past', day: d });
    run.current = null;
    lay(v.data.board, v.data.min);
    window.scrollTo({ top: 0, behavior: motion ? 'smooth' : 'auto' });
  }, [lay, openToday, showToast, errText, motion]);

  // entering a mode (and when the session is known)
  // (after a tick: a remount in between cancels it, so a run is started on the server once)
  useEffect(() => {
    if (!authReady) return;
    const id = window.setTimeout(() => { if (mode === 'practice') void openPractice(level); else void openToday(); }, 0);
    return () => window.clearTimeout(id);
  }, [authReady, mode, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // ranking, my place, the past lots
  useEffect(() => {
    let live = true;
    void parkRanking(10).then((r) => { if (live) setRanking(r.data ?? []); });
    void parkDays(14).then((r) => { if (live) setDays(r.data ?? []); });
    if (user) void parkMe().then((r) => { if (live) setMe(r); });
    return () => { live = false; };
  }, [user?.id, listTick]); // eslint-disable-line react-hooks/exhaustive-deps

  const setMode = (m: Mode) => {
    if (m === mode && source.kind !== 'past') return;
    setModeState(m);
    if (m === mode) void openToday();
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('mode', m);
      window.history.replaceState(window.history.state, '', url);
    } catch { /* optional */ }
  };

  const stamp = () => Math.max(0, Math.round(performance.now() - t0.current));

  // ── the red car is out: drive it off, then the result (a member's run is checked by the server meanwhile) ──
  const solvedNow = useCallback((count: number) => {
    setPhase('exiting');
    const took = stamp();
    setLocalMs(took);
    try { navigator.vibrate?.([10, 40, 18]); } catch { /* optional */ }
    if (source.kind === 'today' && run.current) {
      const id = run.current;
      run.current = null;
      finishing.current = parkFinish(id, steps.current).then((r) => r.data ?? (r.error ? { ok: false, why: r.error } as ParkOutcome : null));
    }
    if (source.kind === 'practice') {
      const key = `${source.level}:${source.idx}`;
      const s = hints ? 1 : starsFor(count, min);
      saveStars(key, s);
      setStars(readStars());
    }
    window.setTimeout(async () => {
      const o = finishing.current ? await finishing.current : null;
      setOutcome(o);
      if (o && o.ok) { setDay(o.view); setListTick((k) => k + 1); }
      setPhase('done');
      announceGameFinished('win', 400);
    }, motion ? 1050 : 200);
  }, [source, hints, min, motion]);

  const onMove = useCallback((m: Move) => {
    if (phase !== 'play' || replay) return;
    const next = apply(board, m);
    if (!next) return;
    steps.current.push([firstCell(board, m.id), m.d, stamp()]);
    setHistory((h) => [...h, board]);
    setBoard(next);
    setHintMove(null);
    setConfirmRestart(false);
    if (isSolved(next)) solvedNow(history.length + 1);
  }, [phase, replay, board, history.length, solvedNow]);

  const undo = () => {
    if (phase !== 'play' || !history.length) return;
    steps.current.push([-1, 0, stamp()]);
    setBoard(history[history.length - 1]);
    setHistory((h) => h.slice(0, -1));
    setHintMove(null);
  };
  const restart = () => {
    if (phase !== 'play' || !history.length) return;
    if (!confirmRestart && history.length > 3) { setConfirmRestart(true); return; }
    steps.current.push([-2, 0, stamp()]);
    setBoard(start);
    setHistory([]);
    setHintMove(null);
    setConfirmRestart(false);
  };
  const askHint = () => {
    if (phase !== 'play' || source.kind === 'today') return;
    const m = bestMove(board);
    if (!m) return;
    setHintMove(m);
    setHints((n) => n + 1);
  };

  // keyboard: Z / Backspace undo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if ((e.key === 'z' || e.key === 'Z') && !e.altKey) { e.preventDefault(); undo(); }
      else if (e.key === 'Backspace') { e.preventDefault(); undo(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // re-bound each render: reads the latest board

  // ── replay (the holder's run, or my own best) ──
  const openReplay = async (mine: boolean) => {
    const d = source.kind === 'past' ? source.day : day?.day;
    if (!d) return;
    const r = await parkSteps(d, mine);
    if (!r.data) { showToast(r.error?.includes('not_yet') ? t('replayNotYet') : errText(r.error ?? 'error')); return; }
    const rep = replayLog(r.data.board, r.data.steps);
    if (!rep) { showToast(t('error')); return; }
    setReplay({ start: r.data.board, path: rep.path, at: 0, playing: true, who: r.data.nickname, moves: rep.moves });
  };
  const frames = useMemo(() => (replay ? framesOf(replay.start, replay.path) : []), [replay?.start, replay?.path]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!replay?.playing) return;
    if (replay.at >= replay.path.length) { const id = window.setTimeout(() => setReplay((r) => (r ? { ...r, playing: false } : r)), 0); return () => window.clearTimeout(id); }
    const id = window.setTimeout(() => setReplay((r) => (r ? { ...r, at: r.at + 1 } : r)), replay.at === 0 ? 700 : 620);
    return () => window.clearTimeout(id);
  }, [replay]);

  const share = async () => {
    if (!outcome || !outcome.ok || !day) return;
    const lot = dayLabel(day.day, en);
    const text = t('shareText', { day: lot, moves: outcome.moves, min: outcome.min, mark: outcome.locked ? '🔒' : outcome.won ? '👑' : '🚗' }) + '\nhttps://puzzlthink.com' + (en ? '/en' : '') + '/parking';
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { showToast(text); }
  };

  // ── drawing ──
  const muted = night ? 'text-white/55' : 'text-[#3b3426]/60';
  const ink = night ? 'text-[#eef1f7]' : 'text-[#2b2618]';
  const card = night ? 'border-white/10 bg-[#14161c]/85' : 'border-[#3b3426]/10 bg-[#fbf8f1]/90';
  const chip = night ? 'border-white/12 bg-white/[0.05]' : 'border-[#3b3426]/12 bg-white/70';
  const btn = `flex flex-1 items-center justify-center gap-1.5 rounded-2xl border py-3 text-[13px] font-black transition active:scale-[0.97] disabled:opacity-35 disabled:active:scale-100 ${chip}`;
  const accentBtn = 'flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-[13px] font-black text-[#1d1606] transition active:scale-[0.97]';

  const shownBoard = replay ? frames[Math.min(replay.at, frames.length - 1)] ?? replay.start : board;
  const levelName = (lv: Level) => t(`level.${lv}`);
  const vehicleLabel = (v: Vehicle) => (v.id === 'a' ? t('carRed') : v.len === 1 ? t('carScooter') : v.len === 3 ? t('carBig') : t('carCar')) + ' · ' + (v.horiz ? t('axisH') : t('axisV'));

  const header = (
    <header className={`relative z-10 flex min-h-14 items-center justify-between gap-2 border-b px-3 py-2 backdrop-blur md:px-6 ${night ? 'border-white/10 bg-[#0b0c10]/70' : 'border-[#3b3426]/10 bg-white/60'}`}>
      <div className="flex min-w-[17px] shrink-[1000] items-center gap-2.5 overflow-hidden">
        <GameBackLink href="/parking" className={`flex shrink-0 items-center gap-2 text-sm font-bold ${muted} hover:opacity-100`}><ArrowLeft size={17} /><span className="hidden sm:inline">PUZZLTHINK</span></GameBackLink>
        <span className={`h-5 w-px shrink-0 ${night ? 'bg-white/15' : 'bg-black/10'}`} />
        <h1 className={`min-w-0 truncate text-[18px] font-black tracking-[-0.04em] ${ink}`}>
          <span className="mr-1.5 inline-flex h-6 w-6 translate-y-[-1px] items-center justify-center rounded-md bg-[#2f6fed] align-middle text-[14px] font-black text-white">P</span>{t('title')}
        </h1>
      </div>
      <div className="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <GameUpdates game="parking" /><BugReport dark={night} />
        <button type="button" aria-label={t(night ? 'toDay' : 'toNight')} title={t(night ? 'toDay' : 'toNight')} onClick={() => setLook(night ? 'day' : 'night')}
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${chip} ${muted}`}>{night ? <Sun size={15} /> : <Moon size={15} />}</button>
        <LanguageSwitcher compact dark={night} />
      </div>
    </header>
  );

  const tabs = (
    <div className={`mb-3 grid grid-cols-2 gap-1 rounded-2xl border p-1 ${chip}`} role="tablist">
      {(['today', 'practice'] as Mode[]).map((m) => {
        const on = mode === m && !(m === 'today' && source.kind === 'past');
        return (
          <button key={m} type="button" role="tab" aria-selected={on} onClick={() => setMode(m)}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[13px] font-black transition ${on ? 'bg-[#ffc83d] text-[#1d1606] shadow-[0_6px_18px_rgba(255,200,61,0.25)]' : muted}`}>
            {m === 'today' ? <CalendarDays size={15} /> : <Sparkles size={15} />}{t(m === 'today' ? 'tabToday' : 'tabPractice')}
          </button>
        );
      })}
    </div>
  );

  // the strip over the lot: which lot, my count, the holder, the fewest
  const lotTitle = source.kind === 'practice' ? `${t('practice')} · ${levelName(source.level)} · #${source.idx + 1}`
    : day ? `${source.kind === 'today' ? t('todayLot') : t('pastLot')} · ${dayLabel(day.day, en)} · ${levelName(day.level)}` : t('todayLot');
  const holderBox = source.kind === 'practice' ? null : day && (
    <div className={`min-w-0 flex-[1.35] rounded-2xl border px-3 py-2 ${day.locked ? 'border-[#ffc83d]/50 bg-[#ffc83d]/10' : chip}`}>
      <p className={`flex items-center gap-1 truncate text-[10.5px] font-bold ${muted}`}>
        {day.locked ? <Lock size={11} className="text-[#ffc83d]" /> : <Crown size={11} className="text-[#ffc83d]" />}
        {day.holder ? t(day.locked ? 'holderLocked' : 'holder') : t('holderNone')}
      </p>
      <p className={`truncate text-[15px] font-black leading-6 ${ink}`}>
        {day.holder ? <>{day.holder} <span className="font-mono text-[#ffc83d]">{t('movesN', { n: day.holderMoves ?? 0 })}</span></> : <span className={muted}>{t('holderEmpty')}</span>}
      </p>
    </div>
  );
  const strip = (
    <div className="mb-2.5">
      <p className="truncate font-mono text-[10.5px] font-bold tracking-[0.14em] text-[#ffc83d]">{lotTitle}</p>
      <div className="mt-1.5 flex gap-1.5">
        <div className={`w-[86px] shrink-0 rounded-2xl border px-3 py-2 ${chip}`}>
          <p className={`text-[10.5px] font-bold ${muted}`}>{t('myMoves')}</p>
          <p key={moves} className={`pk-bump font-mono text-[22px] font-black leading-6 tabular-nums ${ink}`}>{replay ? replay.at : moves}</p>
        </div>
        {holderBox}
        <div className={`w-[74px] shrink-0 rounded-2xl border px-3 py-2 ${chip}`}>
          <p className={`text-[10.5px] font-bold ${muted}`}>{t('fewest')}</p>
          <p className={`font-mono text-[18px] font-black leading-6 tabular-nums ${ink}`}>{min || '—'}</p>
        </div>
      </div>
    </div>
  );

  const won = !!outcome && outcome.ok && outcome.won;
  const lockedNow = !!outcome && outcome.ok && outcome.locked;
  const stolen = !!outcome && outcome.ok && outcome.stolen;

  const result = phase === 'done' && <ResultPanel {...{ t, night, card, muted, ink, chip, outcome, source, moves, min, ms: localMs, hints, signedIn: !!user, day, copied, accentBtn, btn,
    onAgain: () => (source.kind === 'today' ? void openToday() : source.kind === 'past' ? void openPast(source.day) : void openPractice(source.level, source.idx)),
    onNext: source.kind === 'practice' && practiceSet ? () => void openPractice(source.level, Math.min(source.idx + 1, practiceSet[source.level].length - 1)) : null,
    onReplay: (mine: boolean) => void openReplay(mine), onShare: share, onToday: () => setMode('today') }} />;

  const controls = replay ? (
    <div className={`mt-3 rounded-2xl border p-2.5 ${card}`}>
      <div className="flex items-center justify-between gap-2">
        <p className={`min-w-0 truncate text-[12.5px] font-black ${ink}`}><Play size={12} className="mr-1 inline text-[#ffc83d]" />{t('replayOf', { name: replay.who, n: replay.moves })}</p>
        <button type="button" onClick={() => setReplay(null)} aria-label={t('close')} className={`rounded-lg p-1.5 ${muted}`}><X size={16} /></button>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <button type="button" className={btn} disabled={replay.at === 0} onClick={() => setReplay({ ...replay, at: replay.at - 1, playing: false })} aria-label={t('stepBack')}><ChevronLeft size={18} /></button>
        <button type="button" className={`${accentBtn} bg-[#ffc83d]`} onClick={() => setReplay({ ...replay, playing: !replay.playing, at: replay.at >= replay.path.length ? 0 : replay.at })}>
          {replay.playing ? <Pause size={16} /> : <Play size={16} />}{replay.playing ? t('pause') : t('play')}
        </button>
        <button type="button" className={btn} disabled={replay.at >= replay.path.length} onClick={() => setReplay({ ...replay, at: replay.at + 1, playing: false })} aria-label={t('stepFwd')}><ChevronRight size={18} /></button>
      </div>
      <div className={`mt-2 h-1.5 overflow-hidden rounded-full ${night ? 'bg-white/10' : 'bg-black/10'}`}><div className="h-full rounded-full bg-[#ffc83d] transition-[width] duration-300" style={{ width: `${(replay.at / Math.max(1, replay.path.length)) * 100}%` }} /></div>
    </div>
  ) : phase === 'play' && (
    <>
      <div className="mt-3 flex gap-1.5">
        <button type="button" className={btn} disabled={!moves} onClick={undo}><Undo2 size={16} />{t('undo')}</button>
        <button type="button" className={`${btn} ${confirmRestart ? 'border-[#ff7a6a]/60 text-[#ff7a6a]' : ''}`} disabled={!moves} onClick={restart}><RotateCcw size={15} />{confirmRestart ? t('restartSure') : t('restart')}</button>
        {source.kind !== 'today'
          ? <button type="button" className={btn} onClick={askHint}><Lightbulb size={16} className="text-[#ffc83d]" />{t('hint')}{hints > 0 && <span className={`font-mono text-[11px] ${muted}`}>{hints}</span>}</button>
          : day?.replay && <button type="button" className={btn} onClick={() => void openReplay(false)}><Play size={15} className="text-[#ffc83d]" />{t('replayHolder')}</button>}
      </div>
      <p className={`mt-2 text-center text-[11px] font-bold ${muted}`}>
        {source.kind === 'today' ? (recorded ? (day?.locked ? t('lockedNote') : t('playNote')) : t('guestNote')) : source.kind === 'practice' ? t('practiceNote', { n: min }) : t('pastNote')}
      </p>
    </>
  );

  const signIn = source.kind === 'today' && authReady && !user && phase === 'play' && (
    <div className={`mb-3 flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${card}`}>
      <Swords size={18} className="shrink-0 text-[#ffc83d]" />
      <p className={`min-w-0 flex-1 text-[12px] font-bold leading-5 ${ink}`}>{t('signInLead')}</p>
      <AuthButton source="parking" />
    </div>
  );

  const levelPicker = mode === 'practice' && (
    <div className="mb-3 grid grid-cols-4 gap-1">
      {LEVELS.map((lv) => {
        const list = practiceSet?.[lv] ?? [];
        const got = list.reduce((s, _, i) => s + (stars[`${lv}:${i}`] ?? 0), 0);
        const on = source.kind === 'practice' && source.level === lv;
        return (
          <button key={lv} type="button" onClick={() => void openPractice(lv)} aria-pressed={on}
            className={`rounded-xl border px-1 py-1.5 text-center transition ${on ? 'border-[#ffc83d] bg-[#ffc83d]/15' : chip}`}>
            <span className={`block text-[12.5px] font-black ${ink}`}>{levelName(lv)}</span>
            <span className={`flex items-center justify-center gap-0.5 font-mono text-[10px] font-bold ${muted}`}><Star size={9} className="fill-[#ffc83d] text-[#ffc83d]" />{got}/{list.length * 3 || '—'}</span>
          </button>
        );
      })}
    </div>
  );

  const rankingPanel = (
    <section className={`rounded-[20px] border p-4 ${card}`}>
      <h2 className={`flex items-center gap-2 text-[14px] font-black ${ink}`}><Trophy size={15} className="text-[#ffc83d]" />{t('rankTitle')}</h2>
      <p className={`mt-0.5 text-[11px] font-bold ${muted}`}>{t('rankDesc')}</p>
      {me && <p className="mt-2 rounded-xl bg-[#ffc83d]/12 px-3 py-1.5 text-[12px] font-black text-[#ffc83d]">{t('myRank', { rank: me.rank, lots: me.lots, locks: me.locks })}</p>}
      {ranking === null ? <Loader2 size={15} className={`mt-3 animate-spin ${muted}`} />
        : !ranking.length ? <p className={`mt-3 text-[12px] ${muted}`}>{t('rankEmpty')}</p>
        : <ol className="mt-2 space-y-1">{ranking.map((r) => (
          <li key={`${r.rank}-${r.nickname}`} className={`flex items-center gap-2 rounded-lg px-1.5 py-1 text-[12.5px] ${r.is_me ? 'bg-[#ffc83d]/10 font-black' : 'font-bold'} ${ink}`}>
            <span className={`w-5 text-right font-mono text-[11px] ${r.rank <= 3 ? 'text-[#ffc83d]' : muted}`}>{r.rank}</span>
            <span className="min-w-0 flex-1 truncate">{r.nickname}</span>
            <span className="font-mono">{t('lotsN', { n: r.lots })}</span>
            {r.locks > 0 && <span className="flex items-center gap-0.5 font-mono text-[11px] text-[#ffc83d]"><Lock size={10} />{r.locks}</span>}
          </li>
        ))}</ol>}
    </section>
  );

  const daysPanel = (
    <section className={`rounded-[20px] border p-4 ${card}`}>
      <h2 className={`flex items-center gap-2 text-[14px] font-black ${ink}`}><CalendarDays size={15} className="text-[#ffc83d]" />{t('daysTitle')}</h2>
      <p className={`mt-0.5 text-[11px] font-bold ${muted}`}>{t('daysDesc')}</p>
      {days === null ? <Loader2 size={15} className={`mt-3 animate-spin ${muted}`} />
        : !days.length ? <p className={`mt-3 text-[12px] ${muted}`}>{t('daysEmpty')}</p>
        : <ul className="mt-2 space-y-1.5">{days.map((d) => (
          <li key={d.day}>
            <button type="button" onClick={() => void (d.day === day?.day && day?.today ? setMode('today') : openPast(d.day))}
              className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition ${chip} ${source.kind === 'past' && source.day === d.day ? 'border-[#ffc83d]/60' : ''}`}>
              <span className="w-[66px] shrink-0">
                <span className={`block font-mono text-[11.5px] font-black ${ink}`}>{dayLabel(d.day, en)}</span>
                <span className={`block text-[10px] font-bold ${muted}`}>{levelName(d.level)} · {t('movesN', { n: d.min_moves })}</span>
              </span>
              <span className={`min-w-0 flex-1 truncate text-[12px] font-bold ${ink}`}>
                {d.holder ? <>{d.mine && <Crown size={11} className="mr-0.5 inline text-[#ffc83d]" />}{d.holder} <span className="font-mono text-[#ffc83d]">{t('movesN', { n: d.holder_moves ?? 0 })}</span></> : <span className={muted}>{t('holderEmpty')}</span>}
              </span>
              {d.locked && <Lock size={13} className="shrink-0 text-[#ffc83d]" />}
              {d.my_best !== null && <span className={`shrink-0 font-mono text-[10.5px] ${muted}`}>{t('myBestShort', { n: d.my_best })}</span>}
            </button>
          </li>
        ))}</ul>}
    </section>
  );

  const tips = (
    <section className={`rounded-[20px] border p-4 text-[12px] leading-5 ${card} ${muted}`}>
      <h2 className={`mb-1.5 text-[13px] font-black ${ink}`}>{t('howTitle')}</h2>
      <ul className="space-y-1">{[t('how1'), t('how2'), t('how3'), t('how4')].map((s) => <li key={s} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[#ffc83d]" />{s}</li>)}</ul>
    </section>
  );

  return (
    <div className={`relative min-h-screen overflow-hidden ${ink} ${night ? 'bg-[#0b0c10]' : 'bg-[#f3eee3]'}`} style={{ ['--accent' as string]: PARK_ACCENT }}>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: night
        ? 'radial-gradient(ellipse 70% 40% at 50% 0%, rgba(255,200,61,0.10), transparent 70%), radial-gradient(ellipse 60% 40% at 50% 100%, rgba(47,111,237,0.12), transparent 70%)'
        : 'radial-gradient(ellipse 70% 40% at 50% 0%, rgba(255,200,61,0.22), transparent 70%)' }} />
      <div className="relative z-10">
        {header}
        <main className="relative px-3 py-4 sm:px-5 sm:py-6">
          <div className="mx-auto grid w-full max-w-[1100px] gap-4 lg:grid-cols-[minmax(0,560px)_340px] lg:justify-center">
            <div className="min-w-0">
              {tabs}
              {levelPicker}
              {signIn}
              {phase === 'loading' || !board ? (
                <div className={`flex aspect-square items-center justify-center rounded-[28px] border ${card}`}><Loader2 className={`animate-spin ${muted}`} /></div>
              ) : phase === 'error' ? (
                <div className={`rounded-[22px] border p-6 text-center ${card}`}>
                  <p className="text-[14px] font-black">{t('loadFail')}</p>
                  <button type="button" onClick={() => void (mode === 'practice' ? openPractice(level) : openToday())} className={`mx-auto mt-3 w-40 bg-[#ffc83d] ${accentBtn}`}><RotateCcw size={14} />{t('retry')}</button>
                </div>
              ) : <>
                {strip}
                <div className={`relative rounded-[28px] border p-2 shadow-[0_24px_60px_rgba(0,0,0,0.35)] ${night ? 'border-white/10 bg-[#15171d]' : 'border-[#3b3426]/10 bg-[#fbf8f1]'} ${lockedNow ? 'pk-locked-ring' : ''}`}>
                  <ParkingBoard board={shownBoard} look={look} motion={motion} readOnly={phase !== 'play' || !!replay} onMove={onMove}
                    hint={hintMove} exiting={phase === 'exiting' || (phase === 'done' && !replay)} label={t('boardLabel')} vehicleLabel={vehicleLabel} />
                  {phase === 'done' && !replay && (won || lockedNow) && motion && <Confetti gold={lockedNow} />}
                  {phase === 'done' && !replay && lockedNow && <LockStamp text={t('stampMin')} sub={t('stampMinSub')} />}
                  {phase === 'done' && !replay && won && !lockedNow && <StealBanner text={stolen ? t('stampSteal') : t('stampClaim')} sub={stolen && outcome?.ok ? t('stampStealSub', { name: outcome.rival ?? '' }) : t('stampClaimSub')} />}
                  {toast && <p className="pointer-events-none absolute inset-x-0 top-4 z-20 mx-auto w-fit max-w-[90%] rounded-full bg-black/80 px-4 py-2 text-center text-[12.5px] font-bold text-white shadow-lg">{toast}</p>}
                </div>
                {controls}
                {result}
              </>}
            </div>
            <PlayAreaAd grid tone={night ? 'dark' : 'light'} />
            <aside className="space-y-4">
              {rankingPanel}
              {daysPanel}
              {tips}
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}

type T = ReturnType<typeof useTranslations<'Parking'>>;

/** Under the lot once the red car is out: what the clear did, and what next. */
function ResultPanel({ t, night, card, muted, ink, chip, outcome, source, moves, min, ms, hints, signedIn, day, copied, accentBtn, btn, onAgain, onNext, onReplay, onShare, onToday }: {
  t: T; night: boolean; card: string; muted: string; ink: string; chip: string; outcome: ParkOutcome | null; source: Source; moves: number; min: number; ms: number; hints: number;
  signedIn: boolean; day: ParkDay | null; copied: boolean; accentBtn: string; btn: string;
  onAgain: () => void; onNext: (() => void) | null; onReplay: (mine: boolean) => void; onShare: () => void; onToday: () => void;
}) {
  const o = outcome && outcome.ok ? outcome : null;
  const count = o?.moves ?? moves;
  const atMin = count <= min;
  let title: string, lead: string;
  if (source.kind === 'practice' || source.kind === 'past') {
    const s = hints ? 1 : starsFor(count, min);
    title = atMin && !hints ? t('resPerfect') : t('resClear');
    lead = hints ? t('resHinted', { n: hints }) : atMin ? t('resPerfectLead', { n: count }) : t('resClearLead', { n: count, min, more: count - min, stars: s });
  } else if (!signedIn) {
    title = atMin ? t('resPerfect') : t('resClear'); lead = t('resGuest', { n: count });
  } else if (!o) {
    title = t('resClear'); lead = outcome && !outcome.ok ? t('resRejected') : t('resOffline');
  } else if (o.flag) {
    title = t('resFlagged'); lead = t('resFlaggedLead');
  } else if (o.late) {
    title = t('resClear'); lead = t('resLate');
  } else if (o.locked) {
    title = t('resLocked'); lead = t('resLockedLead', { n: o.moves });
  } else if (o.won && o.stolen) {
    title = t('resStolen', { name: o.rival ?? '' }); lead = t('resStolenLead', { n: o.moves, min: o.min });
  } else if (o.won) {
    title = t('resHeld'); lead = t('resHeldLead', { n: o.moves, min: o.min });
  } else if (o.atMin) {
    title = t('resMinLate'); lead = t('resMinLateLead');
  } else {
    title = t('resShort'); lead = t('resShortLead', { n: o.moves, holder: o.view.holder ?? '', h: o.view.holderMoves ?? 0, need: (o.view.holderMoves ?? 1) - 1 });
  }
  const s = source.kind !== 'today' ? (hints ? 1 : starsFor(count, min)) : null;
  return (
    <div className={`pk-rise mt-3 rounded-[22px] border p-4 ${card}`}>
      <div className="flex items-start gap-3">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${o?.locked ? 'bg-[#ffc83d] text-[#1d1606]' : o?.won ? 'bg-[#ff4d5e] text-white' : night ? 'bg-white/10' : 'bg-black/5'}`}>
          {o?.locked ? <Lock size={22} /> : o?.won ? <Crown size={22} /> : o?.flag ? <Flag size={20} /> : <Check size={22} />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className={`text-[18px] font-black tracking-[-0.03em] ${ink}`}>{title}</h3>
          <p className={`mt-0.5 break-keep text-[12.5px] leading-5 ${muted}`}>{lead}</p>
        </div>
      </div>
      {s !== null && (
        <div className="mt-3 flex justify-center gap-1.5" aria-label={t('starsN', { n: s })}>
          {[1, 2, 3].map((k) => <Star key={k} size={30} className={`pk-star ${k <= s ? 'fill-[#ffc83d] text-[#ffc83d]' : night ? 'text-white/15' : 'text-black/10'}`} style={{ animationDelay: `${k * 0.12}s` }} />)}
        </div>
      )}
      <dl className="mt-3 grid grid-cols-3 gap-1.5 text-center">
        {[[t('statMoves'), String(count)], [t('statFewest'), String(o?.min ?? min)], [t('statTime'), fmtClock(o?.ms ?? ms)]].map(([k, v]) => (
          <div key={k} className={`rounded-xl border px-1 py-2 ${chip}`}><dt className={`text-[10px] font-bold ${muted}`}>{k}</dt><dd className={`font-mono text-[16px] font-black ${ink}`}>{v}</dd></div>
        ))}
      </dl>
      {o && o.lots > 0 && <p className="mt-2 text-center text-[11.5px] font-black text-[#ffc83d]">{t('resLots', { lots: o.lots, rank: o.rank ?? '—' })}</p>}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {onNext && <button type="button" onClick={onNext} className={`${accentBtn} bg-[#ffc83d]`}><ChevronRight size={16} />{t('next')}</button>}
        <button type="button" onClick={onAgain} className={onNext || (o && o.won) ? btn : `${accentBtn} bg-[#ffc83d]`}><RotateCcw size={14} />{source.kind === 'today' ? t('againToday') : t('again')}</button>
        {o && <button type="button" onClick={onShare} className={o.won ? `${accentBtn} bg-[#ffc83d]` : btn}>{copied ? <Check size={15} /> : <Copy size={14} />}{copied ? t('copied') : t('share')}</button>}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {source.kind === 'today' && signedIn && <button type="button" onClick={() => onReplay(true)} className={btn}><Play size={14} />{t('replayMine')}</button>}
        {(o?.view.replay || (source.kind === 'past' && day?.replay)) && <button type="button" onClick={() => onReplay(false)} className={btn}><Crown size={14} className="text-[#ffc83d]" />{t('replayHolder')}</button>}
        {source.kind !== 'today' && <button type="button" onClick={onToday} className={btn}><CalendarDays size={14} />{t('toToday')}</button>}
      </div>
      {source.kind === 'today' && !signedIn && <div className="mt-3 flex justify-center"><AuthButton full source="parking" /></div>}
      <AdSlot placement="puzzle" tone={night ? 'dark' : 'light'} compact className={`mt-4 border-t pt-3 ${night ? 'border-white/10' : 'border-black/10'}`} />
    </div>
  );
}
