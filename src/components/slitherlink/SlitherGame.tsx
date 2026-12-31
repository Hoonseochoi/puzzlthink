"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronDown, ChevronRight, Map as MapIcon, Crown, Eraser, Flag, History, Infinity as InfinityIcon, Lightbulb, Loader2, PenLine, Play, RefreshCw, RotateCcw, SkipForward, Undo2, Swords, Timer, Trash2, Trophy, X } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import { Piece } from '@/components/Piece';
import { SageToken } from '@/components/SageToken';
import BugReport from '@/components/BugReport';
import FlagNotice, { type FlagReason } from '@/components/FlagNotice';
import ShareButtons from '@/components/ShareButtons';
import RankMove from '@/components/RankMove';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import GameMusic from '@/components/gameMusic';
import Shards from '@/components/WallGoShards';
import GameHeader from '@/components/ui/GameHeader';
import { ReplayControls, ReplayHeader } from '@/components/ui/ReplayBar';
import { BTN, BTN_ACCENT, KICKER, MAIN, PANEL, PANEL_TITLE, SHELL, STAGE, seg } from '@/components/ui/gameUi';
import { useReplayPlayer } from '@/hooks/useReplayFrames';
import { ResultSupportCard } from '@/components/SupportLink';
import { SLITHER_SIZES, type Mark, type SlitherSize, type Puzzle, formatClock, generatePuzzle, hintEdges, isSolved, loopOrder, newSeed } from '@/lib/slitherlink';
import { type BoardRow, type FinishResult, type RankRow, type ReplayStep, type RivalRow, type SavedRun, type SlitherRun, boardPath, countPractice, fetchBoard, fetchBoards, fetchMe, fetchRanking, fetchSaved, fetchWallet, fetchRivals, finishCleared, finishRun, pauseRun, payHint, resumeRun, startBeat, startNew, watchToken, beatRun, BEAT_MS } from '@/lib/slitherChallenge';
import { reportGame } from '@/lib/stats';
import { offerPush } from '@/lib/push/offer';
import SlitherHistory from './SlitherHistory';
import ClearRate from '../ClearRate';
import SlitherBoard, { type Tool, undoOf, useUndoKey } from './SlitherBoard';
import { useFocusPlay } from '@/components/focus/focusStore';
import SlitherThemePicker from './SlitherThemePicker';
import WinBurst from '@/components/ui/WinBurst';
import { ClockPill, TimeBar, WinHeadline } from '@/components/ui/PuzzleHud';
import SlitherSnow from './SlitherSnow';
import GalaxySky from '@/components/galaxy/GalaxySky';
import GalaxyBurst from '@/components/galaxy/GalaxyBurst';
import SlitherShareCard from './SlitherShareCard';
import { themeShellStyle, useSlitherPrefs } from '@/lib/slitherTheme';
import GameUpdates from '@/components/GameUpdates';
import { Link } from '@/i18n/routing';
import RegionTag from '@/components/RegionTag';
import { boardNow } from '@/lib/boardClock';
import ResultAd from '@/components/ResultAd';
import { GuestMapCard } from '@/components/GuestPieceCard';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import { MomentCard } from '@/components/MomentShare';
import PlayAreaAd from '@/components/PlayAreaAd';
import PuzzleLobbyAd from '@/components/PuzzleLobbyAd';
import SlideList from '@/components/stealMaps/SlideList';
import MyMapsFold from '@/components/stealMaps/MyMapsFold';

type Mode = 'challenge' | 'beat' | 'practice';
type Step = { changes: [number, Mark][]; hint?: boolean; at?: [number, number]; t?: number };
type Phase = 'lobby' | 'starting' | 'play' | 'solved' | 'reveal' | 'gaveUp' | 'failed';
const MODES: Mode[] = ['challenge', 'beat', 'practice'];
const SIZE_KEY = 'puzzlthink_slither_size';
const REVEAL_MS = 2600;
const CHALLENGE_HINTS = 1;
// The board in play, kept in this browser after every move: a closed page carries on from here (practice boards only
// live here; a challenge run is also kept on the server at each pause, for other devices).
type SaveKind = 'practice' | 'run';
const saveKey = (kind: SaveKind) => `puzzlthink_slither_save_${kind}`;
type LocalSave = { mode: Mode; run: string | null; dots: number; seed: number; steps: ReplayStep[]; elapsed: number };
const readSave = (kind: SaveKind): LocalSave | null => { try { const v = JSON.parse(localStorage.getItem(saveKey(kind)) ?? 'null'); return v && Array.isArray(v.steps) ? v : null; } catch { return null; } };
const dropSave = (kind: SaveKind) => { try { localStorage.removeItem(saveKey(kind)); } catch { /* optional */ } };
const toReplay = (steps: Step[]): ReplayStep[] => steps.map((st) => (st.hint && st.at ? { h: st.at, t: st.t } : { c: st.changes, t: st.t }));
/** Saved moves back to steps on the board `p` (a hint is redrawn from its cell). */
const fromReplay = (p: Puzzle, saved: ReplayStep[]): Step[] => saved.flatMap((st): Step[] => {
  if ('h' in st) { const [r, c] = st.h; return [{ changes: hintEdges(p, r, c).map((e) => [e, p.solution[e] ? 1 : 2] as [number, Mark]), hint: true, at: [r, c], t: st.t }]; }
  const changes = (st.c ?? []).filter(([e, v]) => Number.isInteger(e) && e >= 0 && e < p.solution.length && (v === 0 || v === 1 || v === 2)) as [number, Mark][];
  return changes.length ? [{ changes, t: st.t }] : [];
});

/** Replays the steps up to `at`: the marks then, and which edges hints had fixed. */
function frameAt(edgeCount: number, steps: Step[], at: number) {
  const marks = new Array<Mark>(edgeCount).fill(0);
  const locked = new Set<number>();
  for (const step of steps.slice(0, at)) for (const [e, v] of step.changes) { marks[e] = v; if (step.hint) locked.add(e); }
  return { marks, locked };
}

/** Time for the run timer: a clock that never goes back (boardNow, unlike Date.now()). */
const clockNow = boardNow;

const readMode = (): Mode => {
  const m = new URLSearchParams(window.location.search).get('mode');
  return m === 'practice' || m === 'beat' ? m : 'challenge';
};

/**
 * 슬리더링크.
 * - 새로운 챌린지: a fresh random 11×11 board from the server, timed; clearing it ranks you and publishes the board.
 * - 기존 챌린지 깨기: a published board within its holder's time (one try per board); beat it to take it over.
 * - 연습: any size, unlimited hints, give up to see the answer.
 */
export default function SlitherGame() {
  const t = useTranslations('Slitherlink');
  const tc = useTranslations('Common');
  const ts = useTranslations('ShareEvent');
  const locale = useLocale();
  const { user, ready, configured, nickname } = useAuth();
  const { theme, motion } = useSlitherPrefs();
  const [mode, setMode] = useState<Mode>('challenge');
  const [size, setSize] = useState<SlitherSize>(9);
  const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [locked, setLocked] = useState<Set<number>>(() => new Set());
  const [steps, setSteps] = useState<Step[]>([]);
  const [tool, setTool] = useState<Tool>('pen');
  const [phase, setPhase] = useState<Phase>('lobby');
  const [startedAt, setStartedAt] = useState(0);
  // The clock: elapsed = now - start, with the start moved forward by every pause (leaving the board stops it).
  const startRef = useRef(0);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const pausedRef = useRef<number | null>(null);
  // The last pause request: a resume waits for it, so a pause a frozen page sends late never lands after the resume.
  const pauseSent = useRef<Promise<unknown> | null>(null);
  const seedRef = useRef(0);
  const puzzleRef = useRef<Puzzle | null>(null);
  const modeRef = useRef<Mode>('challenge');
  const [saved, setSaved] = useState<SavedRun | null>(null); // my paused challenge run, offered in the lobby
  const [resuming, setResuming] = useState(false);
  const [endMs, setEndMs] = useState(0);
  const [now, setNow] = useState(0);
  const [hints, setHints] = useState(0);
  const [flashArea, setFlashArea] = useState<{ r: number; c: number } | null>(null);
  const [revealed, setRevealed] = useState(0);
  const [replaying, setReplaying] = useState(false);
  const [replayAnswer, setReplayAnswer] = useState(true); // replay: show the answer path under my lines
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmHint, setConfirmHint] = useState(false); // phones: a paid hint button waits for a second tap
  const [run, setRun] = useState<SlitherRun | null>(null);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ranking, setRanking] = useState<RankRow[] | null>(null);
  const [me, setMe] = useState<{ rank: number; maps: number; total: number } | null>(null);
  const [boards, setBoards] = useState<BoardRow[] | null>(null);
  const [rivals, setRivals] = useState<RivalRow[]>([]);
  const [listTick, setListTick] = useState(0);
  const [historyOf, setHistoryOf] = useState<string | null>(null); // board whose owner history is open in the list
  const [focus, setFocus] = useState<BoardRow | null>(null); // one board picked from a link or the ranking
  const timers = useRef<number[]>([]);
  // Several pointer moves can arrive before React re-renders, so changes build on the latest marks.
  const marksRef = useRef<Mark[]>([]);
  const phaseRef = useRef<Phase>('lobby');
  const hintsRef = useRef(0);
  const runRef = useRef<SlitherRun | null>(null);
  const stepsRef = useRef<Step[]>([]); // every move this run, for the server's replay
  // 되돌리기: for each of the player's moves, the changes that undo it (an undo is itself a new step in the replay).
  const undoRef = useRef<[number, Mark][][]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const setBoard = (next: Mark[]) => { marksRef.current = next; setMarks(next); };
  const setPhaseNow = (next: Phase) => { phaseRef.current = next; setPhase(next); };
  // 전체 모드 from the first move of a board; leaving loses nothing (the run pauses and can be resumed).
  useFocusPlay(phase === 'play', false);

  const clearTimers = () => { timers.current.forEach((id) => window.clearTimeout(id)); timers.current = []; };

  /** Lays out a board and starts the clock: a new one, or a saved one (`restore`: its moves and time so far). */
  // `asked`: when the page asked the server for the run (clockNow()). A challenge clock runs from then, as the server's does
  // from the moment it hands out the run, so the countdown never shows more time than the server counts (12/06).
  const begin = (dots: number, seed: number, restore?: { steps: ReplayStep[]; elapsed: number }, asked?: number) => {
    clearTimers();
    const p = generatePuzzle(dots, seed);
    seedRef.current = seed; puzzleRef.current = p;
    setPuzzle(p);
    const back = restore ? fromReplay(p, restore.steps) : [];
    const board = new Array<Mark>(p.solution.length).fill(0);
    const fixed = new Set<number>();
    for (const st of back) for (const [e, v] of st.changes) { board[e] = v; if (st.hint) fixed.add(e); }
    const lastT = back.reduce((m, st) => Math.max(m, st.t ?? 0), 0);
    setBoard(board); setLocked(fixed); setSteps(back); stepsRef.current = back; undoRef.current = []; setUndoCount(0);
    const at = clockNow();
    startRef.current = Math.min(at, asked ?? at) - (restore ? Math.max(restore.elapsed, lastT) : 0); pausedRef.current = null; setPausedAt(null);
    setTool('pen'); setPhaseNow('play'); setStartedAt(startRef.current); setNow(at); setEndMs(0);
    hintsRef.current = back.filter((st) => st.hint).length; setHints(hintsRef.current);
    setFlashArea(null); setRevealed(0); setReplaying(false); setConfirmClear(false); setResult(null); setError(null);
  };

  /** Keeps the board in this browser (after every move and at each pause). */
  const keepLocal = () => {
    const p = puzzleRef.current;
    if (!p || phaseRef.current !== 'play') return;
    const at = pausedRef.current ?? clockNow();
    const save: LocalSave = { mode: modeRef.current, run: runRef.current?.run ?? null, dots: p.dots, seed: seedRef.current, steps: toReplay(stepsRef.current), elapsed: at - startRef.current };
    try { localStorage.setItem(saveKey(save.run ? 'run' : 'practice'), JSON.stringify(save)); } catch { /* optional */ }
  };
  /** Leaving the board: the clock stops, and a challenge run is paused on the server with its moves so far. */
  const pause = () => {
    if (phaseRef.current !== 'play' || pausedRef.current !== null || !puzzleRef.current) return;
    const at = clockNow();
    pausedRef.current = at; setPausedAt(at);
    keepLocal();
    const r = runRef.current;
    if (r) pauseSent.current = pauseRun(r.run, toReplay(stepsRef.current), true, at - startRef.current);
  };
  /** Back on the board: the clock carries on from where it stopped. */
  const unpause = () => {
    const since = pausedRef.current;
    if (since === null) return;
    const boardClock = since - startRef.current; // stopped since the pause; the server settles time away with it
    pausedRef.current = null; setPausedAt(null);
    startRef.current += clockNow() - since; setStartedAt(startRef.current);
    const r = runRef.current;
    if (r && phaseRef.current === 'play') (pauseSent.current ?? Promise.resolve()).then(() => resumeRun(r.run, boardClock)).then(({ error: err }) => { if (err?.includes('not_found') && runRef.current === r) { runRef.current = null; setRun(null); setPhaseNow('lobby'); setPuzzle(null); dropSave('run'); setListTick((n) => n + 1); } });
  };

  const startPractice = (s: SlitherSize) => {
    setSize(s); setRun(null); runRef.current = null;
    dropSave('practice');
    begin(s, newSeed());
    try { localStorage.setItem(SIZE_KEY, String(s)); } catch { /* optional */ }
  };

  /** Leaving a running challenge (another mode, another page) pauses it: the lobby offers to carry on. */
  const abandon = () => {
    const r = runRef.current;
    if (r && phaseRef.current === 'play') pause();
    runRef.current = null; setRun(null); pausedRef.current = null; setPausedAt(null);
  };

  const switchMode = (m: Mode) => {
    abandon(); clearTimers();
    setMode(m); modeRef.current = m; setReplaying(false); setResult(null); setError(null); setFocus(null);
    const url = new URL(window.location.href); url.searchParams.set('mode', m); window.history.replaceState(null, '', url);
    if (m === 'practice') {
      // A practice board left unfinished carries on where it was.
      const kept = readSave('practice');
      if (kept && (SLITHER_SIZES as readonly number[]).includes(kept.dots)) {
        setSize(kept.dots as SlitherSize); setRun(null); runRef.current = null;
        begin(kept.dots, kept.seed, { steps: kept.steps, elapsed: kept.elapsed });
        return;
      }
      let s: SlitherSize = 9;
      try { const size = Number(localStorage.getItem(SIZE_KEY)); if ((SLITHER_SIZES as readonly number[]).includes(size)) s = size as SlitherSize; } catch { /* optional */ }
      startPractice(s);
    } else { setPuzzle(null); setPhaseNow('lobby'); setListTick((n) => n + 1); }
  };

  /** Opens one board's card ("○○님의 맵 해보기") in the 기존 챌린지 tab. */
  const openBoard = (id: string) => {
    if (mode !== 'beat' || phaseRef.current !== 'lobby') switchMode('beat');
    fetchBoard(id).then(({ data }) => { setFocus(data?.[0] ?? null); if (!data?.[0]) setError(t('errStart')); });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Mode (and a shared board) from the URL once mounted (practice boards are random, so they are made in the browser).
  useEffect(() => {
    // 대항전 from the start menu (?mode=region): it has its own page.
    if (new URLSearchParams(window.location.search).get('mode') === 'region') { window.location.replace(`/${locale}/region-war`); return; }
    switchMode(readMode()); // eslint-disable-line react-hooks/set-state-in-effect -- read once from the URL
    const board = new URLSearchParams(window.location.search).get('board');
    if (board && /^[0-9a-f]{10}$/.test(board)) fetchBoard(board).then(({ data }) => setFocus(data?.[0] ?? null));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, on mount
  useEffect(() => { const id = window.setInterval(() => setNow(clockNow()), 250); return () => window.clearInterval(id); }, []);
  useEffect(() => () => clearTimers(), []);
  // Leaving the board (tab hidden, another app, the page closed) pauses the clock; coming back carries on.
  useEffect(() => {
    watchToken();
    const onVisibility = () => (document.hidden ? pause() : unpause());
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', pause);
    return () => { document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pagehide', pause); pause(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- handlers read refs only
  // Heartbeat while a challenge board is on screen: the server counts the time between beats as board time, and only a
  // silence (the page hidden, asleep or closed) can be settled as time away (slither_contact).
  useEffect(() => {
    const id = window.setInterval(() => {
      const r = runRef.current;
      if (r && phaseRef.current === 'play' && pausedRef.current === null && !document.hidden) beatRun(r.run, clockNow() - startRef.current);
    }, BEAT_MS);
    return () => window.clearInterval(id);
  }, []);

  // Lobby lists: the time ranking and the boards to beat (read again after every run).
  useEffect(() => {
    if (mode === 'practice') return;
    let alive = true;
    fetchRanking(10).then(({ data }) => { if (alive) setRanking(data ?? []); });
    if (mode === 'beat') fetchBoards().then(({ data }) => { if (alive) setBoards((cur) => data ?? cur ?? []); });
    if (user) fetchMe().then(({ data }) => { if (alive) setMe(data?.[0] ?? null); });
    if (user) fetchRivals(5).then(({ data }) => { if (alive) setRivals(data ?? []); });
    if (user) fetchSaved().then(({ data }) => {
      if (!alive) return;
      // A run whose pause never reached the server is not settled until it is resumed: show this browser's own clock.
      const kept = readSave('run');
      setSaved(data && kept?.run === data.run ? { ...data, elapsed: Math.min(data.elapsed, kept.elapsed) } : data ?? null);
    });
    return () => { alive = false; };
  }, [mode, user, listTick]);

  /** 이어하기: the saved run back on the board, its clock running again from where it stopped. */
  const resumeSaved = async () => {
    if (!saved || resuming) return;
    setResuming(true); setError(null);
    const kept = readSave('run'); // this browser's own clock for the run, if it kept one at its last pause
    const asked = clockNow();
    const { data } = await resumeRun(saved.run, kept?.run === saved.run ? kept.elapsed : undefined);
    setResuming(false);
    if (!data) { setSaved(null); setError(t('errResume')); setListTick((n) => n + 1); return; }
    const m: Mode = data.kind === 'beat' ? 'beat' : 'challenge';
    setMode(m); modeRef.current = m;
    const url = new URL(window.location.href); url.searchParams.set('mode', m); window.history.replaceState(null, '', url);
    // This browser may hold moves made after the last pause reached the server.
    const steps = kept?.run === data.run && kept.steps.length > (data.steps?.length ?? 0) ? kept.steps : data.steps ?? [];
    const r: SlitherRun = { run: data.run, challenge: data.challenge, seed: data.seed, dots: data.dots, limit_ms: data.limit_ms ?? undefined, holder: data.holder ?? undefined };
    runRef.current = r; setRun(r); setSaved(null); setFocus(null);
    begin(data.dots, data.seed, { steps, elapsed: data.elapsed }, asked);
  };
  /** Gives up the saved run (the board counts as tried). */
  const dropSaved = async () => {
    if (!saved) return;
    const id = saved.run;
    setSaved(null);
    if (readSave('run')?.run === id) dropSave('run');
    await finishRun(id, false, 0);
    setListTick((n) => n + 1);
  };

  const startRun = async (kind: 'challenge' | 'beat', id?: string) => {
    setPhaseNow('starting'); setError(null);
    const asked = clockNow(); // the run's clock starts here, as the server's does (see begin)
    const { data, error: err } = kind === 'challenge' ? await startNew() : await startBeat(id!);
    if (!data) { setPhaseNow('lobby'); setError(err?.includes('tried') ? t('errTried') : err?.includes('sign_in') ? t('needSignIn') : t('errStart')); setListTick((n) => n + 1); return; }
    runRef.current = data; setRun(data); setSaved(null); dropSave('run');
    // The try is spent the moment the board is handed out: drop its 해보기 everywhere at once, so leaving
    // (give up, back, reload) never shows it again, even before the lists refresh from the server.
    if (kind === 'beat' && id) {
      setBoards((list) => list?.map((b) => (b.id === id ? { ...b, tried: true } : b)) ?? list);
      setFocus((f) => (f?.id === id ? { ...f, tried: true } : f));
      setRanking((list) => list?.map((row) => (row.board === id ? { ...row, tried: true } : row)) ?? list);
    }
    begin(data.dots, data.seed, undefined, asked);
  };

  const endRun = async (cleared: boolean) => {
    const r = runRef.current;
    if (!r) return;
    const at = clockNow() - startRef.current; // the board clock at the clear: the server settles any time away with it
    const { data } = cleared
      ? await finishCleared(r.run, toReplay(stepsRef.current), at)
      : await finishRun(r.run, false, hintsRef.current);
    runRef.current = null;
    dropSave('run');
    setResult(data ?? { ok: false, ms: clockNow() - startRef.current, rank: null, total: null });
    if (data) reportGame(`slitherlink-${r.run}`, 'slitherlink', 'solo', data.ok ? 'win' : 'loss', { kind: mode === 'beat' ? 'beat' : 'new', ms: data.ms, hints: hintsRef.current });
    if (data?.ok && !data.flagged) offerPush('map-taken');
    setListTick((n) => n + 1);
  };

  const apply = (changes: [number, Mark][], hint = false, at?: [number, number], undoing = false) => {
    if (!puzzle || phaseRef.current !== 'play') return;
    if (!hint && !undoing) { undoRef.current = [...undoRef.current, undoOf(marksRef.current, changes)]; setUndoCount(undoRef.current.length); }
    const next = [...marksRef.current];
    for (const [e, v] of changes) next[e] = v;
    setBoard(next);
    // Move times never go back (a step is never stamped before the one before it).
    const prev = stepsRef.current[stepsRef.current.length - 1];
    const step: Step = { changes, hint, at, t: Math.max(clockNow() - startRef.current, prev?.t ?? 0) };
    stepsRef.current = [...stepsRef.current, step];
    setSteps(stepsRef.current);
    if (isSolved(puzzle, next)) {
      setPhaseNow('solved'); setEndMs(clockNow() - startRef.current);
      if (mode === 'practice') { dropSave('practice'); countPractice(); } else endRun(true);
    } else keepLocal();
  };

  /** Steps back one move; edges a hint has fixed since then stay as they are. */
  const undo = () => {
    if (phaseRef.current !== 'play' || replaying || !undoRef.current.length) return;
    const last = undoRef.current[undoRef.current.length - 1];
    undoRef.current = undoRef.current.slice(0, -1); setUndoCount(undoRef.current.length);
    const changes = last.filter(([e, v]) => !locked.has(e) && marksRef.current[e] !== v);
    if (changes.length) apply(changes, false, undefined, true);
  };
  useUndoKey(undo);

  const hintLimit = mode === 'practice' ? Infinity : CHALLENGE_HINTS;
  // A challenge hint costs one 경쟁전 piece (practice hints stay free): the server takes it before the hint is drawn.
  const [pieces, setPieces] = useState<number | null>(null);
  const [tokens, setTokens] = useState(0); // 현자의 징표 among them: spent first
  const [hintNote, setHintNote] = useState<string | null>(null);
  const paying = useRef(false);
  const runId = run?.run;
  useEffect(() => {
    if (!runId) return;
    let alive = true;
    fetchWallet().then(({ data }) => { if (alive) { setPieces(data?.pieces ?? 0); setTokens(data?.tokens ?? 0); setHintNote(null); } });
    return () => { alive = false; };
  }, [runId]);
  /**
   * The hint button. On a phone its row sits just below 펜 · 지우개 · 마커, so switching tools fast sometimes hit it, and the
   * next tap on the board spent a piece (players' reports, 12/06). There a paid hint now asks for a second tap first.
   */
  const pressHint = () => {
    if (tool === 'hint') { setTool('pen'); return; }
    const narrow = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 639px)').matches;
    if (mode !== 'practice' && narrow && !confirmHint) {
      setConfirmHint(true); timers.current.push(window.setTimeout(() => setConfirmHint(false), 2500));
      return;
    }
    setConfirmHint(false); setTool('hint');
  };
  const takeHint = async (r: number, c: number) => {
    if (!puzzle || hintsRef.current >= hintLimit || paying.current) return;
    const paid = runRef.current;
    if (mode !== 'practice') {
      if (!paid) return;
      paying.current = true;
      const { data } = await payHint(paid.run);
      paying.current = false;
      if (runRef.current !== paid || phaseRef.current !== 'play') return;
      if (data) { setPieces(data.pieces); fetchWallet().then(({ data: w }) => { if (w) { setPieces(w.pieces); setTokens(w.tokens); } }); }
      if (!data?.ok) { setHintNote(t(data?.error === 'nopiece' ? 'hintNoPiece' : 'hintPayError')); setTool('pen'); return; }
      setHintNote(null);
    }
    const edges = hintEdges(puzzle, r, c);
    const changes = edges.map((e) => [e, puzzle.solution[e] ? 1 : 2] as [number, Mark]);
    setLocked((set) => new Set([...set, ...edges]));
    hintsRef.current += 1; setHints(hintsRef.current);
    setTool('pen');
    setFlashArea({ r, c });
    timers.current.push(window.setTimeout(() => setFlashArea(null), 1400));
    apply(changes, true, [r, c]);
  };

  const clearAll = () => {
    if (!confirmClear) { setConfirmClear(true); timers.current.push(window.setTimeout(() => setConfirmClear(false), 2500)); return; }
    setConfirmClear(false);
    const changes = marksRef.current.map((m, e) => [e, 0] as [number, Mark]).filter(([e]) => marksRef.current[e] !== 0 && !locked.has(e));
    if (changes.length) apply(changes);
  };

  // Give up: the answer is drawn around the loop (not for published boards, which others still play).
  const order = useMemo(() => (puzzle ? loopOrder(puzzle) : []), [puzzle]);
  const giveUp = () => {
    if (!puzzle || phaseRef.current !== 'play') return;
    setEndMs(clockNow() - startRef.current);
    dropSave(runRef.current ? 'run' : 'practice');
    if (mode !== 'practice') endRun(false);
    if (mode === 'beat') { setPhaseNow('failed'); return; }
    setPhaseNow('reveal'); setRevealed(0);
    const stepMs = Math.max(12, REVEAL_MS / Math.max(1, order.length));
    order.forEach((_, i) => timers.current.push(window.setTimeout(() => setRevealed(i + 1), stepMs * (i + 1))));
    timers.current.push(window.setTimeout(() => setPhaseNow('gaveUp'), stepMs * order.length + 300));
  };

  // 기존 챌린지: the holder's time runs out.
  const limitMs = mode === 'beat' ? run?.limit_ms ?? null : null;
  // A clear the server did not count: flagged by the anti-cheat checks, or its replay of the moves disagreed (not over
  // the time limit, so not a plain "too slow"). The result offers an appeal. A result without `flagged` is the
  // offline fallback, not the server's answer.
  const flagReason: FlagReason | null = !result || result.ok || mode === 'practice' || phase !== 'solved' || !('flagged' in result) ? null
    : result.flagged ? (result.flag === 'left_board' ? 'away' : result.flag === 'fast' ? 'fast' : result.flag === 'pace' ? 'pace' : 'board')
    : result.ms <= 3 * 3600 * 1000 && (mode !== 'beat' || (limitMs !== null && result.ms <= limitMs + 1500)) ? 'board' : null;
  const elapsed = phase === 'play' ? Math.max(0, (pausedAt ?? now) - startedAt) : endMs;
  const timeUp = phase === 'play' && limitMs !== null && elapsed >= limitMs;
  const urgent = phase === 'play' && limitMs !== null && limitMs - elapsed < 60_000;
  useEffect(() => {
    if (!timeUp) return;
    setEndMs(limitMs ?? 0); setPhaseNow('failed'); endRun(false); // eslint-disable-line react-hooks/set-state-in-effect -- the clock ran out
  }, [timeUp]); // eslint-disable-line react-hooks/exhaustive-deps

  const player = useReplayPlayer(steps.length, replaying, 260);
  const frame = useMemo(() => (puzzle && replaying ? frameAt(puzzle.solution.length, steps, player.at) : null), [puzzle, replaying, steps, player.at]);

  const time = (ms: number) => { const s = Math.round(ms / 1000); return t('minSec', { m: Math.floor(s / 60), s: s % 60 }); };
  const signedIn = !!user;
  /** One board in the 기존 챌린지 list (or among my maps): holder, record, tries; its history folds out. */
  const boardRow = (b: BoardRow) => (
    <li key={b.id} data-map={b.id} className="rounded-md border border-white/10 bg-black/30">
      <div className="flex items-center gap-3 px-3 py-2.5">
        <button type="button" onClick={() => setHistoryOf((cur) => (cur === b.id ? null : b.id))} aria-expanded={historyOf === b.id} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <Crown size={15} className="shrink-0 text-[#ffcf3f]" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-black">{t('boardHolder', { name: b.holder })} · <span className="font-mono text-(--accent)">{time(b.holder_ms)}</span></span>
            <span className="flex items-center gap-1 truncate text-[11px] text-white/45"><ClearRate ns="Slitherlink" attempts={b.attempts} clears={b.takeovers} className="mr-0.5" /><span className="truncate">{t('boardMeta', { tries: b.attempts, wins: b.takeovers })}</span><ChevronDown size={11} className={`shrink-0 transition ${historyOf === b.id ? 'rotate-180' : ''}`} /></span>
          </span>
        </button>
        <button type="button" disabled={b.tried || b.mine || !signedIn || phase === 'starting'} onClick={() => startRun('beat', b.id)} className={`${BTN_ACCENT} shrink-0 !px-3 !py-1.5 disabled:opacity-40`}>{b.mine ? t('boardMine') : b.tried ? t('boardTried') : t('boardGo')}</button>
      </div>
      {historyOf === b.id && <div className="border-t border-white/10 px-2.5 py-2"><SlitherHistory id={b.id} attempts={b.attempts} clears={b.takeovers} /></div>}
    </li>
  );
  const myName = nickname || 'Player';
  const playing = phase === 'play' || phase === 'solved' || phase === 'reveal' || phase === 'gaveUp' || phase === 'failed';
  const done = phase === 'solved' || phase === 'gaveUp' || phase === 'failed';
  // The answer may be shown in the replay once the player has seen it (gave up) or found it (solved); never after a failed published board.
  const answerKnown = phase === 'gaveUp' || phase === 'solved';
  const lines = marks.filter((m) => m === 1).length;
  const tools: [Tool, typeof PenLine, string][] = [['pen', PenLine, t('toolPen')], ['eraser', Eraser, t('toolEraser')], ['marker', X, t('toolMarker')]];
  const hintsLeft = hintLimit - hints;
  const dots = puzzle?.dots ?? 11;

  const rankingPanel = (
    <section className={PANEL}>
      <div className="flex items-center justify-between"><p className={PANEL_TITLE}>{t('rankingTitle')}</p><Trophy size={14} className="text-(--accent)" /></div>
      {me && <p className="mt-2 rounded-md bg-(--accent)/15 px-2.5 py-1.5 text-xs font-black text-(--accent)">{t('myRank', { rank: me.rank, total: me.total, n: me.maps })}</p>}
      {ranking === null ? <p className="mt-3 flex items-center gap-2 text-xs text-white/45"><Loader2 size={13} className="animate-spin" />{t('loading')}</p>
        : ranking.length === 0 ? <p className="mt-3 text-xs text-white/45">{t('rankingEmpty')}</p>
          : <ol className="mt-3 space-y-1">{ranking.map((row) => (
            <li key={`${row.rank}-${row.nickname}`} className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs ${row.is_me ? 'bg-(--accent)/20 font-black' : 'bg-black/25'}`}>
              <span className="w-7 font-mono text-white/50">#{row.rank}</span><span className="flex min-w-0 flex-1 items-center gap-1"><span className="truncate">{row.nickname}</span><RegionTag name={row.nickname} /></span><span className="font-mono">{t('mapsCount', { n: row.maps })}</span><RankMove rank={row.rank} prev={row.prev_rank} dark />
              {row.board && !row.is_me && <button type="button" disabled={row.tried} onClick={() => openBoard(row.board!)} title={t('tryBoard', { name: row.nickname })} className="ml-1 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-black text-(--accent) ring-1 ring-(--accent)/40 hover:bg-(--accent)/15 disabled:opacity-30">{row.tried ? t('boardTried') : t('rankTry')}</button>}
            </li>
          ))}</ol>}
    </section>
  );

  return (
    <div className={SHELL} style={themeShellStyle(theme)}>
      <Shards tint="#2a2450" />
      {theme.effects.sky === 'space' ? <GalaxySky motion={motion} calm={phase === 'play'} /> : theme.effects.sky === 'snow' && motion && <SlitherSnow />}
      <GameHeader backHref="/" backLabel="PUZZLTHINK" title={t('title')} subtitle={t('subtitle')}>
        <SlitherThemePicker className="hidden sm:block" /><GameMusic game="slitherlink" playing={phase === 'play' || phase === 'starting'} timed={mode !== 'practice'} /><GameUpdates game="slitherlink" /><BugReport /><LanguageSwitcher compact dark />
        {mode === 'practice' && <button type="button" onClick={() => startPractice(size)} className={BTN_ACCENT}><RotateCcw size={14} /><span className="hidden sm:inline">{t('newBoard')}</span></button>}
      </GameHeader>

      <main className={MAIN}>
        <section className={`relative z-[1] ${STAGE}`} data-focus-stage={phase === 'play' ? '' : undefined}>
          {limitMs !== null && phase === 'play' && <TimeBar part={1 - elapsed / limitMs} urgent={urgent} />}
          <div className="mb-4 grid grid-cols-3 gap-1.5" data-focus-hide={phase === 'play' ? '' : undefined}>
            {MODES.map((m) => {
              const Icon = m === 'challenge' ? Timer : m === 'beat' ? Swords : InfinityIcon;
              return <button key={m} type="button" onClick={() => switchMode(m)} className={`flex items-center justify-center gap-1.5 py-2.5 ${seg(mode === m)}`}><Icon size={14} />{t(`mode_${m}`)}</button>;
            })}
          </div>

          {/* 대항전: the weekly region map (its own page) */}
          {mode !== 'practice' && !playing && (
            <Link href="/region-war" className="mb-3 flex items-center gap-3 rounded-[14px] border border-(--accent)/45 bg-[linear-gradient(120deg,rgba(143,124,255,.22),rgba(255,91,110,.12)_55%,rgba(63,140,255,.12))] px-3.5 py-3 transition hover:brightness-110" data-testid="slither-region-entry">
              <span className="grid h-10 w-10 shrink-0 grid-cols-3 gap-[2px] rounded-md bg-black/40 p-[3px]">{['#ff1f6b', '#2482ff', '#00cdfd', '#ff7a1f', '#ffd36b', '#e228ff', '#95ff0a', '#05e6c3', '#e8edff'].map((c, i) => <i key={i} className="rounded-[2px]" style={{ background: c, boxShadow: i === 4 ? 'inset 0 0 0 1px #fff' : undefined }} />)}</span>
              <span className="min-w-0 flex-1 text-left"><span className="block text-sm font-black">{t('regionEntry')}</span><span className="block break-keep text-[11px] leading-4 text-white/55">{t('regionEntryDesc')}</span></span>
              <ChevronRight size={18} className="shrink-0 text-(--accent)" />
            </Link>
          )}

          {/* Lobbies */}
          {mode !== 'practice' && !playing && (
            <div className="mx-auto max-w-lg py-4 text-center">
              {mode === 'challenge' ? <Timer size={34} className="mx-auto text-(--accent)" /> : <Swords size={34} className="mx-auto text-(--accent)" />}
              <h1 className="mt-3 text-2xl font-black">{t(mode === 'challenge' ? 'newTitle' : 'beatTitle')}</h1>
              <p className="mt-2 break-keep text-sm leading-6 text-white/55">{t(mode === 'challenge' ? 'newDesc' : 'beatDesc')}</p>
              {error && <p className="mt-3 text-xs font-bold text-[#ff8f8f]">{error}</p>}
              {saved && (
                <div className="mt-5 rounded-[14px] border border-(--accent)/40 bg-(--accent)/[.08] p-4 text-left" data-testid="slither-saved">
                  <p className="text-sm font-black">{saved.kind === 'region' ? t('savedRegion') : saved.kind === 'beat' ? t('savedBeat', { name: saved.holder ?? '' }) : t('savedNew')}</p>
                  <p className="mt-1 font-mono text-xs text-white/55">{t('savedMeta', { time: formatClock(saved.elapsed), n: saved.moves ?? 0 })}{saved.kind === 'beat' && saved.limit_ms ? ` · ${t('savedLeft', { time: formatClock(Math.max(0, saved.limit_ms - saved.elapsed)) })}` : ''}</p>
                  {saved.kind === 'region' ? <Link href="/region-war" className={`${BTN_ACCENT} mt-3 w-full py-3 text-sm`}><MapIcon size={15} />{t('savedRegionGo')}</Link> : <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                    <button type="button" disabled={resuming} onClick={resumeSaved} className={`${BTN_ACCENT} py-3 text-sm`}>{resuming ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}{t('savedResume')}</button>
                    <button type="button" disabled={resuming} onClick={dropSaved} className={`${BTN} px-4 py-3`}><Flag size={14} />{t('savedDrop')}</button>
                  </div>}
                  <p className="mt-2 break-keep text-[11px] leading-5 text-white/40">{t('savedNote')}</p>
                </div>
              )}
              <p className="mt-3 break-keep text-[11px] leading-5 text-white/40">{t('saveRule')}</p>
              {ready && configured && !signedIn ? (
                <div className="mt-5 rounded-[14px] border border-(--accent)/30 bg-(--accent)/[.06] p-4">
                  <p className="break-keep text-xs font-bold leading-5 text-white/65">{t('needSignIn')}</p>
                  <div className="mt-3 flex justify-center"><AuthButton source="slitherlink" /></div>
                </div>
              ) : mode === 'challenge' ? (
                <button type="button" disabled={phase === 'starting'} onClick={() => startRun('challenge')} className={`${BTN_ACCENT} mt-6 w-full py-3.5 text-sm`}>
                  {phase === 'starting' ? <Loader2 size={16} className="animate-spin" /> : <Timer size={16} />}{t('newStart')}
                </button>
              ) : null}
              {mode === 'beat' && focus && (
                <div className="mt-5 rounded-[16px] border border-[#ffcf3f]/40 bg-gradient-to-b from-[#ffcf3f]/12 to-transparent p-5">
                  <Crown size={26} className="mx-auto text-[#ffcf3f]" />
                  <p className="mt-2 text-xl font-black">{t('boardHolder', { name: focus.holder })}</p>
                  <p className="mt-1 text-sm text-white/60">{t('focusLimit', { time: time(focus.holder_ms) })}</p>
                  <p className="mt-1 flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-white/40"><ClearRate ns="Slitherlink" attempts={focus.attempts} clears={focus.takeovers} full />{t('boardMeta', { tries: focus.attempts, wins: focus.takeovers })}</p>
                  <div className="mt-3 text-left"><p className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-white/40">{t('historyTitle')}</p><SlitherHistory id={focus.id} attempts={focus.attempts} clears={focus.takeovers} /></div>
                  <button type="button" disabled={focus.tried || focus.mine || !signedIn || phase === 'starting'} onClick={() => startRun('beat', focus.id)} className={`${BTN_ACCENT} mt-4 w-full py-3.5 text-sm disabled:opacity-40`}>
                    {phase === 'starting' ? <Loader2 size={16} className="animate-spin" /> : <Swords size={16} />}
                    {focus.mine ? t('focusMine') : focus.tried ? t('boardTried') : t('tryBoard', { name: focus.holder })}
                  </button>
                </div>
              )}
              {mode === 'beat' && (
                <div className="mt-5 text-left">
                  <div className="mb-2 flex items-center justify-between"><p className={PANEL_TITLE}>{t('boardsTitle')}</p><button type="button" onClick={() => setListTick((n) => n + 1)} aria-label={t('refresh')} className="rounded-md p-1.5 text-white/45 hover:text-(--accent)"><RefreshCw size={14} /></button></div>
                  {boards === null ? <p className="flex items-center gap-2 text-xs text-white/45"><Loader2 size={13} className="animate-spin" />{t('loading')}</p>
                    : boards.length === 0 ? <div className="rounded-md border border-dashed border-white/15 px-3 py-5 text-center"><p className="break-keep text-xs leading-5 text-white/55">{t('boardsEmpty')}</p><button type="button" onClick={() => switchMode('challenge')} className={`${BTN_ACCENT} mt-3 !px-4 !py-2`}><Timer size={14} />{t('mode_challenge')}</button></div>
                      : <SlideList name="slitherlink" order={boards.map((b) => b.id).join()} className="space-y-1.5">{boards.map(boardRow)}</SlideList>}
                  <p className="mt-2 text-[11px] leading-5 text-white/40">{t('beatRule')}</p>
                  {signedIn && <MyMapsFold game="slitherlink" stamp={listTick} className="mt-3" listClassName="space-y-1.5" row={boardRow} />}
                </div>
              )}
            </div>
          )}

          {puzzle && playing && (
            <>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                <div>
                  <p className={KICKER}>{mode === 'practice' ? t('practiceKicker', { size: `${dots}×${dots}` }) : mode === 'challenge' ? t('newKicker') : t('beatKicker', { name: run?.holder ?? '' })}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 lg:mt-0">
                    <ClockPill className="!py-0.5" text={formatClock(limitMs !== null ? Math.max(0, limitMs - elapsed) : elapsed)} limited={limitMs !== null} urgent={urgent} />
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-black/50 px-3 py-0.5 text-xs font-black leading-5 text-white/75 ring-1 ring-white/10"><Lightbulb size={13} className="text-[#ffcf3f]" />{mode === 'practice' ? t('hintsUsed', { n: hints }) : t('hintsLeft', { n: Math.max(0, hintsLeft) })}</span>
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {mode === 'practice' && SLITHER_SIZES.map((s) => <button key={s} type="button" onClick={() => startPractice(s)} className={`px-2.5 py-1.5 ${seg(size === s)}`}>{s}×{s}</button>)}
                  <SlitherThemePicker className="sm:hidden" withLabel />
                </div>
              </div>

              {replaying && <ReplayHeader player={player} caption={t('replayCaption')} onClose={() => setReplaying(false)} />}
              {replaying && answerKnown && (
                <div className="mx-auto mb-2 flex max-w-[680px] flex-wrap items-center justify-between gap-2 px-1">
                  <button type="button" onClick={() => setReplayAnswer((v) => !v)} aria-pressed={replayAnswer} className={`px-3 py-1.5 ${seg(replayAnswer)}`}>{replayAnswer ? t('replayAnswerOn') : t('replayAnswerOff')}</button>
                  {replayAnswer && <p className="flex items-center gap-3 text-[11px] font-bold text-white/55">
                    <span className="flex items-center gap-1.5"><i className="inline-block h-1.5 w-5 rounded-full bg-[#2fb47c]/60" />{t('replayLegendAnswer')}</span>
                    <span className="flex items-center gap-1.5"><i className="inline-block h-1 w-5 rounded-full bg-[#e5484d]" />{t('replayLegendWrong')}</span>
                  </p>}
                </div>
              )}

              <div data-focus-board className={`relative ${phase === 'solved' ? 'bd-win' : ''}`} style={{ '--focus-reserve': '330px' } as React.CSSProperties}>
              {phase === 'solved' && (theme.id === 'galaxy' ? motion && <GalaxyBurst /> : !theme.effects.celebrate && <WinBurst />)}
              <SlitherBoard
                puzzle={puzzle}
                marks={frame ? frame.marks : marks}
                locked={frame ? frame.locked : locked}
                tool={tool}
                readOnly={phase !== 'play' || replaying}
                onEdges={(changes) => apply(changes)}
                onHint={takeHint}
                flashArea={flashArea}
                dimLines={!replaying && (phase === 'reveal' || phase === 'gaveUp')}
                solutionUpTo={!replaying && (phase === 'reveal' || phase === 'gaveUp') ? order.slice(0, revealed) : null}
                answerTrack={replaying && answerKnown && replayAnswer}
                theme={theme} motion={motion} celebrate={phase === 'solved' && !replaying}
              />
              </div>

              {replaying ? <ReplayControls player={player} onShowResult={() => setReplaying(false)} /> : phase === 'play' ? (
                <div className="mx-auto mt-3 flex max-w-[560px] flex-col gap-2">
                  <div className="grid grid-cols-5 gap-1.5">
                    {tools.map(([id, Icon, label]) => (
                      <button key={id} type="button" onClick={() => { setTool(id); setConfirmHint(false); }} aria-pressed={tool === id} className={`flex flex-col items-center gap-1 py-2.5 ${seg(tool === id)}`}><Icon size={17} />{label}</button>
                    ))}
                    <button type="button" onClick={undo} disabled={!undoCount} title={t('undoKey')} className={`flex flex-col items-center gap-1 py-2.5 ${seg(false)} disabled:opacity-35`}><Undo2 size={17} />{t('toolUndo')}</button>
                    <button type="button" onClick={clearAll} className={`flex flex-col items-center gap-1 py-2.5 ${confirmClear ? 'rounded-md bg-[#e5484d]/20 text-xs font-extrabold text-[#ff8f8f] ring-1 ring-[#e5484d]/50' : seg(false)}`}><Trash2 size={17} />{confirmClear ? t('clearConfirm') : t('toolClear')}</button>
                  </div>
                  {/* Phones: the help line goes between the tools and this row, and the row keeps a gap from the tools. */}
                  <div className="order-3 mt-2 grid grid-cols-2 gap-1.5 sm:order-2 sm:mt-0">
                    <button type="button" data-testid="slither-hint" disabled={hintsLeft <= 0 || (mode !== 'practice' && pieces !== null && pieces < 1)} onClick={pressHint} className={`py-2.5 ${tool === 'hint' || confirmHint ? BTN_ACCENT : BTN} disabled:opacity-40`}><Lightbulb size={14} />{tool === 'hint' ? t('hintPick') : confirmHint ? t('clearConfirm') : mode === 'practice' ? t('hint') : tokens > 0 ? <>{t('hintPaidToken')}<SageToken size={14} /></> : <>{t('hintPaid')}<Piece size={12} /></>}</button>
                    <button type="button" onClick={giveUp} className={`py-2.5 ${BTN}`}><Flag size={14} />{t(mode === 'practice' ? 'giveUp' : 'giveUpChallenge')}</button>
                  </div>
                  <p className="order-2 text-center text-[11px] text-white/40 sm:order-3">{hintNote ? <b className="text-[#ff8f8f]">{hintNote}</b> : confirmHint ? t('hintConfirmHelp') : tool === 'hint' ? (mode === 'practice' ? t('hintHelp') : (tokens > 0 ? t('hintHelpPaidToken', { t: tokens, n: Math.max(0, (pieces ?? 0) - tokens) }) : t('hintHelpPaid', { n: pieces ?? 0 }))) : mode !== 'practice' && hintsLeft > 0 && pieces !== null && pieces < 1 ? t('hintNoPiece') : t(`help_${tool}`)}</p>
                </div>
              ) : (
                <div className="mx-auto mt-4 max-w-[440px] text-center">
                  {phase === 'solved' && theme.effects.celebrate && (mode === 'practice' || result?.ok) && <p className={`mb-1 text-xs font-black tracking-[0.14em] ${theme.id === 'galaxy' ? 'text-[#ffb3f3]' : 'text-[#ffc23d]'}`} data-testid="slither-celebrate">{t(`clearCheer_${theme.id}`)}</p>}
                  {phase === 'solved' && mode === 'practice' && <>
                    <WinHeadline tone="clear" icon={<Check size={22} strokeWidth={3} />}>{t('solvedTitle', { time: formatClock(endMs) })}</WinHeadline>
                    <p className="mt-1 text-xs text-white/50">{t('solvedDesc', { size: `${dots}×${dots}`, hints })}</p>
                    <SlitherShareCard puzzle={puzzle} theme={theme} ms={endMs} detail={`${dots}×${dots} · ${t('mode_practice')}`} extra={t('shareHints', { n: hints })} path={`/${locale}/slitherlink`} shareText={t('shareCardText', { size: `${dots}×${dots}`, time: formatClock(endMs) })} />
                  </>}
                  {phase === 'solved' && mode !== 'practice' && (!result ? <p className="flex items-center justify-center gap-2 text-sm text-white/60"><Loader2 size={14} className="animate-spin" />{t('saving')}</p> : <>
                    {flagReason ? <FlagNotice game="slitherlink" name={tc('slitherlink')} reason={flagReason} className="mt-1"
                      facts={{ mode: mode === 'beat' ? 'beat' : 'challenge', run: run?.run, board: run?.challenge, size: `${dots}x${dots}`, ms: result.ms, hints, limit_ms: run?.limit_ms, flag: result.flag }} />
                    : result.ok ? <WinHeadline tone={mode === 'beat' ? 'crown' : 'clear'} icon={mode === 'beat' ? <Crown size={20} strokeWidth={2.5} /> : <Check size={22} strokeWidth={3} />}>{mode === 'beat' ? t('beatWin') : t('solvedTitle', { time: time(result.ms) })}</WinHeadline>
                    : <p className="flex items-center justify-center gap-2 text-2xl font-black"><X size={24} className="text-[#ff8f8f]" />{t('tooSlow')}</p>}
                    {result.ok && result.rank && <p className="mt-2 inline-block rounded-full bg-(--accent)/15 px-4 py-1.5 text-sm font-black text-(--accent)">{t('rankNow', { rank: result.rank, total: result.total ?? result.rank, n: result.maps ?? 1 })}</p>}
                    {result.ok && <p className="mt-3 flex items-center justify-center gap-1.5 text-base font-black text-[#ffcf3f]"><Crown size={17} />{t('ownerNow', { name: myName })}</p>}
                    {result.ok && result.rival && result.took_n ? (
                      <p className="mt-2 inline-flex flex-wrap items-center justify-center gap-x-1.5 rounded-full bg-[#ff6b5a]/15 px-4 py-1.5 text-sm font-black text-[#ff9a8c]"><Swords size={15} />
                        {t('rivalTook', { name: result.rival, n: result.took_n })}{result.lost_n ? <span className="font-bold text-white/55">· {t('rivalLost', { name: result.rival, n: result.lost_n })}</span> : null}</p>
                    ) : null}
                    {!flagReason && <p className="mt-2 break-keep text-xs text-white/50">{result.ok ? (mode === 'beat' ? t('beatWinDesc', { time: time(result.ms) }) : t('publishedDesc')) : t('tooSlowDesc', { time: time(result.ms) })}</p>}
                    {result.ok && run && (
                      <div className="mt-4 rounded-[14px] border border-(--accent)/30 bg-(--accent)/[.06] p-3">
                        <p className="text-xs font-black">{t('shareBoardTitle')}</p>
                        <div className="mt-2"><ShareButtons path={boardPath(locale, run.challenge)} text={t('shareBoardText', { name: myName, time: time(result.ms) })} /></div>
                      </div>
                    )}
                    {result.ok && run && <SlitherShareCard puzzle={puzzle} theme={theme} ms={result.ms} detail={`${dots}×${dots} · ${t(`mode_${mode}`)}`} extra={t('shareHints', { n: hints })} path={boardPath(locale, run.challenge)} shareText={t('shareBoardText', { name: myName, time: time(result.ms) })} />}
                  </>)}
                  {phase === 'failed' && <>
                    <p className="text-lg font-black">{timeUp || (limitMs !== null && endMs >= limitMs) ? t('timeUp') : t('gaveUpBeat')}</p>
                    <p className="mt-1 break-keep text-xs text-white/50">{t('failedBeatDesc')}</p>
                  </>}
                  {phase === 'reveal' && <p className="text-sm font-bold text-white/60">{t('revealing')}</p>}
                  {phase === 'gaveUp' && <p className="text-lg font-black">{t('gaveUpTitle')}</p>}
                  {/* the result's ad in 다음's place, the buttons under it (owner, 12/20); both only once the result is known
                      (never slid down by the headline settling) */}
                  {done && (phase !== 'solved' || mode === 'practice' || result) && <>
                    <ResultAd placement="puzzle" className="mt-1" />
                    <div className="grid grid-cols-2 gap-2">
                      <button type="button" onClick={() => setReplaying(true)} disabled={!steps.length} className={`py-3 ${BTN} disabled:opacity-40`}><History size={14} />{t('replay')}</button>
                      <button type="button" onClick={() => (mode === 'practice' ? startPractice(size) : mode === 'challenge' ? startRun('challenge') : switchMode('beat'))} className={`py-3 ${BTN_ACCENT}`}>
                        <SkipForward size={14} />{mode === 'practice' ? t('next') : mode === 'challenge' ? t('newAgain') : t('otherBoards')}
                      </button>
                    </div>
                    {mode === 'practice' && phase === 'solved' && <GuestMapCard game="slitherlink" onStart={() => { switchMode('challenge'); void startRun('challenge'); }} className="mt-4" />}
                    <GuideNudge path="/slitherlink" className="mt-2"
                      lost={phase !== 'solved' || (mode === 'beat' && !!result && !result.ok && !flagReason)}
                      clear={phase !== 'solved' ? null : mode === 'practice' ? { game: 'slitherlink', level: dots, ms: endMs } : mode === 'challenge' && result?.ok ? { game: 'slitherlink', level: dots, ms: result.ms } : null} />
                    <GameReviews game="slitherlink" className="mt-4" />
                  </>}
                  {/* 「SNS에 공유해 주세요!」 below the ad and its buttons (MomentShare): a clear, or a clear that ranks */}
                  {phase === 'solved' && (mode === 'practice' || (result?.ok && !flagReason)) && <MomentCard className="mt-4" moment={{
                    kind: mode !== 'practice' && result?.rank ? 'rank' : 'clear', game: 'slitherlink', url: `/${locale}/slitherlink`,
                    text: ts('momentTimed', { game: tc('slitherlink'), detail: `${dots}×${dots}`, time: formatClock(mode === 'practice' ? endMs : result?.ms ?? endMs) })
                      + (mode !== 'practice' && result?.rank ? ts('momentRankTail', { rank: result.rank }) : ''),
                  }} />}
                  {phase === 'solved' && (mode === 'practice' || result?.ok) && <ResultSupportCard won className="mt-4" />}
                </div>
              )}
            </>
          )}
        </section>
        {puzzle && playing && <PlayAreaAd grid />}
        {!playing && mode !== 'practice' && signedIn && <PuzzleLobbyAd mobile={mode === 'challenge'} starting={phase === 'starting'} />}

        {/* Rankings, rivals and rules: off in 전체 모드 while a board is being solved. */}
        <aside className="flex flex-col gap-4" data-focus-hide={phase === 'play' ? '' : undefined}>
          {mode !== 'practice' && rankingPanel}
          {mode !== 'practice' && rivals.length > 0 && (
            <section className={PANEL}>
              <div className="flex items-center justify-between"><p className={PANEL_TITLE}>{t('rivalsTitle')}</p><Swords size={14} className="text-[#ff9a8c]" /></div>
              <ol className="mt-3 space-y-1">{rivals.map((row) => (
                <li key={row.nickname + row.last_at} className="flex items-center gap-2 rounded-md bg-black/25 px-2.5 py-1.5 text-xs">
                  <span className="min-w-0 flex-1 truncate font-bold">{row.nickname}</span>
                  <span className="shrink-0 font-mono text-[11px]"><span className="text-[#7ee2ae]">{t('rivalTookShort', { n: row.took })}</span><span className="text-white/30"> · </span><span className="text-[#ff9a8c]">{t('rivalLostShort', { n: row.lost })}</span></span>
                </li>
              ))}</ol>
            </section>
          )}
          {mode === 'practice' && puzzle && (
            <section className={PANEL}>
              <p className={PANEL_TITLE}>{t('board')}</p>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                {[[t('statSize'), `${dots}×${dots}`], [t('statLines'), String(lines)], [t('statHints'), String(hints)]].map(([label, value]) => (
                  <div key={label} className="rounded-md border border-white/10 bg-black/30 p-2"><p className="text-[9px] font-black tracking-widest text-white/35">{label}</p><p className="mt-0.5 font-mono text-lg font-black">{value}</p></div>
                ))}
              </div>
              <p className="mt-3 text-[11px] leading-5 text-white/45">{t('sizeHint')}</p>
            </section>
          )}
          <section className="rounded-[14px] border border-(--accent)/25 bg-(--accent)/[.05] p-4">
            <p className={PANEL_TITLE}>{t('quickRules')}</p>
            <ol className="mt-3 space-y-2.5 text-xs leading-5 text-white/60">{(['quick1', 'quick2', 'quick3', 'quick4'] as const).map((key, i) => <li key={key} className="flex gap-2.5"><span className="font-mono text-(--accent)">0{i + 1}</span><span className="break-keep">{t(key)}</span></li>)}</ol>
          </section>
        </aside>
      </main>
    </div>
  );
}
