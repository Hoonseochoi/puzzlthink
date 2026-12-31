"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Boxes, Check, ChevronDown, Crown, Eraser, Eye, Flag, Loader2, PaintBucket, Pause, PenLine, Play, RotateCcw, Sparkles, Swords, Timer, Trash2, Trophy, Undo2, X } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import BugReport from '@/components/BugReport';
import FlagNotice, { type FlagReason } from '@/components/FlagNotice';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import GameMusic, { isMusicGame } from '@/components/gameMusic';
import RankMove from '@/components/RankMove';
import Shards from '@/components/WallGoShards';
import { ResultSupportCard } from '@/components/SupportLink';
import GameHeader from '@/components/ui/GameHeader';
import { BTN, BTN_ACCENT, KICKER, MAIN, NOTE, PANEL, PANEL_TITLE, SHELL, STAGE, fog, seg } from '@/components/ui/gameUi';
import { type LogicBoard, type LogicGameId, LOGIC, buildBoard, emptyMarks, formatClock, newSeed, sizeLabel, solved, startSteps } from '@/lib/logicPuzzles';
import { type BlockTimeRow, type LogicBoardRow, type LogicFinish, type LogicRankRow, type LogicRun, type LogicSaved, type LogicStep, fetchBlockTimes, fetchLogicBoard, fetchLogicBoards, fetchLogicMe, fetchLogicRanking, fetchLogicSaved, finishMap, pauseMap, resumeMap, startBeatMap, startNewMap, watchToken, beatMap, BEAT_MS } from '@/lib/logicChallenge';
import { type LogicTraceRecorder, startLogicTrace } from '@/lib/logicTrace';
import { reportGame } from '@/lib/stats';
import BoardSkinPicker from './BoardSkinPicker';
import WinBurst from '@/components/ui/WinBurst';
import { ClockPill, TimeBar, WinHeadline } from '@/components/ui/PuzzleHud';
import SlitherSnow from '@/components/slitherlink/SlitherSnow';
import GalaxySky from '@/components/galaxy/GalaxySky';
import GalaxyBurst from '@/components/galaxy/GalaxyBurst';
import { skinShell, useBoardSkin } from '@/lib/boardSkin';
import MasyuBoard from './MasyuBoard';
import NonogramBoard, { type NonoTool } from './NonogramBoard';
import StarBoard from './StarBoard';
import NurikabeBoard from './NurikabeBoard';
import HitoriBoard from './HitoriBoard';
import KenKenBoard from './KenKenBoard';
import LightUpBoard from './LightUpBoard';
import KakuroLogicBoard from './KakuroLogicBoard';
import type { KakuroNotes } from '@/components/kakuro/KakuroBoard';
import { KAKURO_LEVELS } from '@/lib/kakuro';
import HexSlitherBoard, { type HexTool } from './HexSlitherBoard';
import BinairoBoard from './BinairoBoard';
import OneStrokeBoard from './OneStrokeBoard';
import ColorLinkBoard from './ColorLinkBoard';
import MagicSwapBoard from './MagicSwapBoard';
import BlockStackBoard from './BlockStackBoard';
import MagicSwapTutorial from './MagicSwapTutorial';
import MagicReplayTip from './MagicReplayTip';
import LogicRulesTip from './LogicRulesTip';
import LogicReplayButton from './LogicReplay';
import LogicHistory from './LogicHistory';
import ClearRate from '../ClearRate';
import ShareButtons from '@/components/ShareButtons';
import type { Replay } from '@/lib/logicReplay';
import { useUndoKey } from '@/components/slitherlink/SlitherBoard';
import { useFocusPlay } from '@/components/focus/focusStore';
import { boardNow } from '@/lib/boardClock';
import ResultAd from '@/components/ResultAd';
import { GuestMapCard } from '@/components/GuestPieceCard';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import { MomentCard } from '@/components/MomentShare';
import PlayAreaAd from '@/components/PlayAreaAd';
import PuzzleLobbyAd from '@/components/PuzzleLobbyAd';
import { announceGameFinished } from '@/lib/gameFinished';
import { offerPush } from '@/lib/push/offer';
import SlideList from '@/components/stealMaps/SlideList';
import MyMapsFold from '@/components/stealMaps/MyMapsFold';

/** 육각 슬리더링크's tools, in 슬리더링크's order and icons. */
const HEX_TOOLS: [HexTool, typeof PenLine, string][] = [['pen', PenLine, 'toolPen'], ['eraser', Eraser, 'toolEraser'], ['marker', X, 'toolMarker']];

type Mode = 'challenge' | 'beat' | 'practice';
type Phase = 'lobby' | 'starting' | 'play' | 'solved' | 'gaveUp' | 'failed';
const MODES: Mode[] = ['challenge', 'beat', 'practice'];
/** A break this long or longer gets the "your clock was stopped" note when the player comes back. */
const BACK_NOTE_MS = 1000;
/** How long a resume waits for the pause request before it (a frozen page may leave that request hanging). */
const PAUSE_WAIT_MS = 3000;
// A challenge board kept in this browser at each pause: moves made after the last pause that reached the server.
type LocalSave = { run: string; steps: LogicStep[]; elapsed: number };
const saveKey = (game: LogicGameId) => `puzzlthink_logic_save_${game}`;
const readSave = (game: LogicGameId): LocalSave | null => { try { const v = JSON.parse(localStorage.getItem(saveKey(game)) ?? 'null'); return v && typeof v.run === 'string' && Array.isArray(v.steps) ? v : null; } catch { return null; } };
const dropSave = (game: LogicGameId) => { try { localStorage.removeItem(saveKey(game)); } catch { /* optional */ } };

const readMode = (): Mode => {
  const q = new URLSearchParams(window.location.search), m = q.get('mode');
  // 카쿠로's older links (?level=easy …) open practice at that level.
  return m === 'practice' || m === 'beat' ? m : m === null && q.has('level') ? 'practice' : 'challenge';
};
/** A practice board kept in this browser (one per size): its seed, marks, notes and time so far (카쿠로's format). */
type PracticeSave = { size: number; seed: number; marks: number[]; notes?: KakuroNotes; elapsed: number };

/** One move = the changes of one tap or drag, kept for undo. */
type Move = { gesture: number; undo: [number, number][] };

/**
 * 마슈 · 노노그램 · 스타배틀 · 마방진 스왑 …, the 슬리더링크 way.
 * - 새로운 맵: a fresh board from the server, timed; clearing it makes the board yours (ranked by boards owned).
 * - 맵 뺏기: someone's board within their time (one try per board); beat it to take it over.
 * - 연습: any size, give up to see the answer.
 */
export default function LogicGame({ game, topSlot }: { game: LogicGameId; /** Above the mode tabs (블록쌓기's 기본 / 유리 switch). */ topSlot?: React.ReactNode }) {
  const spec = LOGIC[game];
  // A game with no challenge pool, rankings or records: practice only, no mode tabs.
  const practiceOnly = !!spec.practiceOnly;
  const isBlock = game === 'blockstack' || game === 'blockglass'; // 블록쌓기 (기본 and 유리 블록)
  const t = useTranslations('Logic');
  const tk = useTranslations('Kakuro');
  const tc = useTranslations('Common');
  const ts = useTranslations('ShareEvent');
  const tx = useTranslations('Xmas');
  const name = tc(spec.catalog);
  const look = useBoardSkin(game);
  const { user, ready, configured } = useAuth();
  const [mode, setMode] = useState<Mode>('challenge');
  const [size, setSize] = useState<number>(spec.sizes[1]);
  const [board, setBoard] = useState<LogicBoard | null>(null);
  const [historyOf, setHistoryOf] = useState<string | null>(null); // board whose owner history is open in the list
  const minSec = (ms: number) => { const s = Math.floor(ms / 1000); return t('minSec', { m: Math.floor(s / 60), s: s % 60 }); };
  const [marks, setMarks] = useState<number[]>([]);
  const [notes, setNotes] = useState<KakuroNotes>({}); // 카쿠로's pencil marks (page only; practice keeps them saved)
  const [tool, setTool] = useState<NonoTool>('fill');
  const [hexTool, setHexTool] = useState<HexTool>('pen');
  const [phase, setPhase] = useState<Phase>('lobby');
  const [startedAt, setStartedAt] = useState(0);
  const [endMs, setEndMs] = useState(0);
  const [now, setNow] = useState(0);
  const [undoCount, setUndoCount] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [run, setRun] = useState<LogicRun | null>(null);
  const [result, setResult] = useState<LogicFinish | null>(null);
  const [unsure, setUnsure] = useState(false); // a clear sent whose answer never came back
  const [error, setError] = useState<string | null>(null);
  const [ranking, setRanking] = useState<LogicRankRow[] | null>(null);
  const [times, setTimes] = useState<BlockTimeRow[] | null>(null); // 블록쌓기: the fastest clears of this mode
  const [ownRun, setOwnRun] = useState<Replay | null>(null); // 블록쌓기: the player's own build, move by move, after a clear
  const locale = useLocale();
  const [me, setMe] = useState<{ rank: number; maps: number; total: number } | null>(null);
  const [boards, setBoards] = useState<LogicBoardRow[] | null>(null);
  const [focus, setFocus] = useState<LogicBoardRow | null>(null);
  const [listTick, setListTick] = useState(0);
  // The clock: elapsed = now - start, with the start moved forward by every pause (leaving the board stops it).
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [backNote, setBackNote] = useState(false); // "the clock was stopped while you were away"
  const [saved, setSaved] = useState<LogicSaved | null>(null); // my paused challenge run, offered in the lobby
  const [resuming, setResuming] = useState(false);
  const marksRef = useRef<number[]>([]);
  const phaseRef = useRef<Phase>('lobby');
  const runRef = useRef<LogicRun | null>(null);
  const startedRef = useRef(0);
  const stepsRef = useRef<LogicStep[]>([]);
  const movesRef = useRef<Move[]>([]);
  const pausedRef = useRef<number | null>(null);
  const pausesRef = useRef<[number, number][]>([]); // this page's pauses ([from, to] on the run's clock), for the trace
  // The last pause request: a resume waits for it, so a pause a frozen page sends late never lands after the resume.
  const pauseSent = useRef<Promise<unknown> | null>(null);
  const timers = useRef<number[]>([]);
  const boardRef = useRef<LogicBoard | null>(null);
  const traceRef = useRef<LogicTraceRecorder | null>(null); // the input trace of a challenge run (not practice)
  const notesRef = useRef<KakuroNotes>({});
  const modeRef = useRef<Mode>('challenge');

  const setPhaseNow = (p: Phase) => { phaseRef.current = p; setPhase(p); };
  const setWork = (next: number[]) => { marksRef.current = next; setMarks(next); };
  const setNotesNow = (next: KakuroNotes) => { notesRef.current = next; setNotes(next); };
  const clearTimers = () => { timers.current.forEach((id) => window.clearTimeout(id)); timers.current = []; };

  /** The run's clock in ms: time on the board, pauses left out (boardNow never goes back, unlike Date.now()). */
  const clock = () => (pausedRef.current ?? boardNow()) - startedRef.current;

  /**
   * Lays out a board and starts the clock: a new one, or a saved one (`restore`: its moves and time so far).
   * `asked`: when the page asked the server for the run (boardNow()). A challenge clock runs from then, as the server's
   * does from the moment it hands out the run: the wait for the board and the time to build it (a second or more for a
   * big 스타배틀 on a phone) count on both sides, so the countdown never shows more time than the server counts.
   */
  const begin = (b: LogicBoard, restore?: { steps: LogicStep[]; elapsed: number; notes?: KakuroNotes }, asked?: number) => {
    clearTimers();
    boardRef.current = b; setBoard(b);
    setNotesNow(restore?.notes && typeof restore.notes === 'object' ? restore.notes : {});
    const marks0 = emptyMarks(b);
    if (restore) for (const [i, v] of restore.steps) if (i >= 0 && i < marks0.length) marks0[i] = v;
    setWork(marks0);
    stepsRef.current = restore ? restore.steps.map(([i, v, t]) => [i, v, t] as LogicStep) : startSteps(b); movesRef.current = []; setUndoCount(0);
    pausesRef.current = []; pausedRef.current = null; setPausedAt(null); setBackNote(false);
    setTool('fill'); setHexTool('pen'); setConfirmClear(false); setResult(null); setUnsure(false); setError(null);
    const lastT = restore ? restore.steps.reduce((m, [, , t]) => Math.max(m, t), 0) : 0;
    const at = boardNow(); startedRef.current = Math.min(at, asked ?? at) - (restore ? Math.max(restore.elapsed, lastT) : 0); setStartedAt(startedRef.current); setNow(at); setEndMs(0);
    traceRef.current?.stop(); traceRef.current = null;
    if (runRef.current) { try { traceRef.current = startLogicTrace(b, clock); } catch { /* the run goes on without a trace */ } }
    setPhaseNow('play');
  };

  /** Keeps a challenge board in this browser (at each pause), for a resume whose server save is behind. */
  const keepLocal = () => {
    const r = runRef.current;
    if (!r || phaseRef.current !== 'play') return;
    const save: LocalSave = { run: r.run, steps: stepsRef.current, elapsed: clock() };
    try { localStorage.setItem(saveKey(game), JSON.stringify(save)); } catch { /* optional */ }
  };
  /** Practice boards kept in this browser, one per size (카쿠로): a reload, a later visit or another size carries on. */
  const practiceKey = (s: number) => (spec.practiceSave ? `${spec.practiceSave}${s}` : null);
  const readPractice = (s: number): PracticeSave | null => {
    const key = practiceKey(s);
    if (!key) return null;
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? 'null');
      return v && v.size === s && typeof v.seed === 'number' && Array.isArray(v.marks) && v.marks.length === s * s ? v : null;
    } catch { return null; }
  };
  const keepPractice = () => {
    const b = boardRef.current, key = b && practiceKey(b.size);
    if (!b || !key || runRef.current || modeRef.current !== 'practice' || phaseRef.current !== 'play') return;
    const save: PracticeSave = { size: b.size, seed: b.seed, marks: marksRef.current, notes: notesRef.current, elapsed: Math.max(0, Math.round(clock())) };
    try { localStorage.setItem(key, JSON.stringify(save)); localStorage.setItem(`${spec.practiceSave}last`, String(b.size)); } catch { /* optional */ }
  };
  const dropPractice = () => { const key = boardRef.current && practiceKey(boardRef.current.size); if (key) try { localStorage.removeItem(key); } catch { /* optional */ } };
  const changeNotes = (next: KakuroNotes) => { setNotesNow(next); keepPractice(); };

  /** Leaving the board: the clock stops, and a challenge run is paused on the server with its moves so far. */
  const pause = () => {
    if (phaseRef.current !== 'play' || pausedRef.current !== null || !boardRef.current) return;
    const at = boardNow();
    pausedRef.current = at; setPausedAt(at);
    keepLocal(); keepPractice();
    const r = runRef.current;
    if (r) pauseSent.current = pauseMap(r.run, stepsRef.current, at - startedRef.current);
  };
  /** Back on the board: the clock carries on from where it stopped. */
  const unpause = () => {
    const since = pausedRef.current;
    if (since === null) return;
    const away = boardNow() - since;
    const from = since - startedRef.current; // the board clock, stopped since the pause
    pausedRef.current = null; setPausedAt(null);
    startedRef.current += away; setStartedAt(startedRef.current);
    pausesRef.current.push([from, from + away]);
    const r = runRef.current;
    if (!r || phaseRef.current !== 'play') return;
    if (away >= BACK_NOTE_MS) { setBackNote(true); timers.current.push(window.setTimeout(() => setBackNote(false), 3500)); }
    // A pause request the phone froze in the background may never settle: wait for it a moment, not for ever (12/14: a
    // resume stuck behind one never went out). A pause landing after the resume is settled by the next heartbeat.
    const waitPause = Promise.race([pauseSent.current ?? Promise.resolve(), new Promise((ok) => window.setTimeout(ok, PAUSE_WAIT_MS))]);
    waitPause.then(() => resumeMap(r.run, from)).then(({ error: err }) => {
      // The run is gone (given up or replaced on another device): back to the lobby.
      if (err?.includes('not_found') && runRef.current === r) {
        traceRef.current?.stop(); traceRef.current = null;
        runRef.current = null; setRun(null); boardRef.current = null; setBoard(null); setPhaseNow('lobby'); dropSave(game); setListTick((n) => n + 1);
      }
    });
  };

  /** A practice board at size `s`: the one kept for that size, if any (unless `fresh`), else a new one. */
  const startPractice = (s: number, fresh = false) => {
    keepPractice();
    setSize(s); runRef.current = null; setRun(null);
    const kept = fresh ? null : readPractice(s);
    if (!kept) { begin(buildBoard(game, s, newSeed(game))); keepPractice(); return; }
    const b = buildBoard(game, s, kept.seed);
    const steps = kept.marks.flatMap((v, i) => (Number.isInteger(v) && v > 0 && v <= 9 && !(b.kind === 'kakuro' && b.puzzle.black[i]) ? [[i, v, 0] as LogicStep] : []));
    begin(b, { steps, elapsed: Math.max(0, Number(kept.elapsed) || 0), notes: kept.notes });
  };
  /** The practice size to open on: ?level= (카쿠로's older links), else the last one played here, else the middle one. */
  const firstPracticeSize = () => {
    const level = new URLSearchParams(window.location.search).get('level');
    const fromLevel = game === 'kakuro' ? KAKURO_LEVELS.find((l) => l.id === level)?.size : undefined;
    let last: number | null = null;
    try { last = spec.practiceSave ? Number(localStorage.getItem(`${spec.practiceSave}last`)) : null; } catch { /* optional */ }
    return fromLevel ?? (last && spec.sizes.includes(last) ? last : spec.sizes[1]);
  };

  /** Leaving a running challenge (another mode) pauses it: the lobby offers to carry on. */
  const abandon = () => {
    const r = runRef.current;
    if (r && phaseRef.current === 'play') pause();
    traceRef.current?.stop(); traceRef.current = null;
    runRef.current = null; setRun(null); pausedRef.current = null; setPausedAt(null);
  };

  const switchMode = (m: Mode) => {
    const first = m === 'practice' ? firstPracticeSize() : 0; // before the URL loses ?level=
    keepPractice(); abandon(); clearTimers();
    boardRef.current = null; // the board being left is never kept as a practice board of the next mode
    modeRef.current = m; setMode(m); setResult(null); setError(null); setFocus(null);
    const url = new URL(window.location.href); url.searchParams.set('mode', m); url.searchParams.delete('board'); url.searchParams.delete('level'); window.history.replaceState(null, '', url);
    if (m === 'practice') startPractice(first);
    else { boardRef.current = null; setBoard(null); setPhaseNow('lobby'); setListTick((n) => n + 1); }
  };

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('board'); // before switchMode drops it from the URL
    switchMode(practiceOnly ? 'practice' : readMode()); // eslint-disable-line react-hooks/set-state-in-effect -- read once from the URL
    if (id && /^[0-9a-f]{10}$/.test(id)) fetchLogicBoard(game, id).then(({ data }) => setFocus(data));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once, on mount
  useEffect(() => { const id = window.setInterval(() => setNow(boardNow()), 250); return () => window.clearInterval(id); }, []);
  useEffect(() => () => { clearTimers(); traceRef.current?.stop(); }, []);
  // Leaving the board (tab hidden, another app, the screen off, the page closed) pauses the clock; coming back carries
  // on (12/04: it used to count exits and void a clear). A challenge run left this way waits in the lobby (이어하기).
  useEffect(() => {
    watchToken();
    const onVisibility = () => (document.hidden ? pause() : unpause());
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', pause);
    return () => { document.removeEventListener('visibilitychange', onVisibility); window.removeEventListener('pagehide', pause); pause(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- handlers read refs only
  // Heartbeat while a challenge board is on screen: the server counts the time between beats as board time, and only a
  // silence (the page hidden, asleep or closed) can be settled as time away (logic_contact).
  useEffect(() => {
    const id = window.setInterval(() => {
      const r = runRef.current;
      if (r && phaseRef.current === 'play' && pausedRef.current === null && !document.hidden) beatMap(r.run, clock());
    }, BEAT_MS);
    return () => window.clearInterval(id);
  }, []);

  // Lobby lists: the ranking (boards owned), my place and the maps to steal (read again after every run).
  useEffect(() => {
    if (mode === 'practice') return;
    let alive = true;
    fetchLogicRanking(game, 10).then(({ data }) => { if (alive) setRanking(data ?? []); });
    if (isBlock) fetchBlockTimes(game, 10).then(({ data }) => { if (alive) setTimes(data ?? []); });
    if (mode === 'beat') fetchLogicBoards(game).then(({ data }) => { if (alive) setBoards((cur) => data ?? cur ?? []); });
    if (user) fetchLogicMe(game).then(({ data }) => { if (alive) setMe(data); });
    if (user) fetchLogicSaved(game).then(({ data }) => {
      if (!alive) return;
      // A run whose pause never reached the server is not settled until it is resumed: show this browser's own clock.
      const kept = readSave(game);
      setSaved(data && kept?.run === data.run ? { ...data, elapsed: Math.min(data.elapsed, kept.elapsed) } : data ?? null);
    });
    return () => { alive = false; };
  }, [mode, user, listTick, game, isBlock]);

  /** 이어하기: the saved run back on the board, its clock running again from where it stopped. */
  const resumeSaved = async () => {
    if (!saved || resuming) return;
    setResuming(true); setError(null);
    // This browser's own clock for the run, if it kept one at its last pause (time away is settled with it).
    const kept = readSave(game);
    const asked = boardNow();
    const { data } = await resumeMap(saved.run, kept?.run === saved.run ? kept.elapsed : undefined);
    setResuming(false);
    if (!data) { setSaved(null); setError(t('errResume')); setListTick((n) => n + 1); return; }
    const m: Mode = data.kind === 'beat' ? 'beat' : 'challenge';
    modeRef.current = m; setMode(m); setFocus(null);
    const url = new URL(window.location.href); url.searchParams.set('mode', m); url.searchParams.delete('board'); window.history.replaceState(null, '', url);
    // This browser may hold moves made after the last pause reached the server.
    const steps = kept?.run === data.run && kept.steps.length > (data.steps?.length ?? 0) ? kept.steps : data.steps ?? [];
    const r: LogicRun = { run: data.run, board: data.board, seed: data.seed, size: data.size, limit_ms: data.limit_ms ?? undefined, holder: data.holder ?? undefined };
    runRef.current = r; setRun(r); setSaved(null);
    begin(buildBoard(game, data.size, data.seed), { steps, elapsed: data.elapsed }, asked);
  };
  /** Gives up the saved run (the board counts as tried). */
  const dropSaved = async () => {
    if (!saved) return;
    const id = saved.run;
    setSaved(null);
    if (readSave(game)?.run === id) dropSave(game);
    await finishMap(id, null);
    setListTick((n) => n + 1);
  };

  const startRun = async (kind: 'challenge' | 'beat', id?: string) => {
    setPhaseNow('starting'); setError(null);
    const asked = boardNow(); // the run's clock starts here, as the server's does (see begin)
    const { data, error: err } = kind === 'challenge' ? await startNewMap(game) : await startBeatMap(id!);
    if (!data) {
      setPhaseNow('lobby');
      setError(err?.includes('tried') ? t('errTried') : err?.includes('sign_in') ? t('needSignIn') : err?.includes('pool_empty') ? t('errPool') : err?.includes('mine') ? t('errMine') : t('errStart'));
      setListTick((n) => n + 1);
      return;
    }
    runRef.current = data; setRun(data); setSaved(null); dropSave(game);
    if (kind === 'beat' && id) {
      setBoards((list) => list?.map((b) => (b.id === id ? { ...b, tried: true } : b)) ?? list);
      setFocus((f) => (f?.id === id ? { ...f, tried: true } : f));
      setRanking((list) => list?.map((row) => (row.board === id ? { ...row, tried: true } : row)) ?? list);
    }
    begin(buildBoard(game, data.size, data.seed), undefined, asked);
  };

  const endRun = async (cleared: boolean) => {
    const r = runRef.current;
    if (!r) return;
    const at = clock(); // the board clock at the clear (or give up): the server settles any time away with it
    runRef.current = null;
    let trace = null;
    try { trace = traceRef.current?.finish(cleared, pausesRef.current) ?? null; } catch { trace = null; } // never in the way of finishing
    traceRef.current = null;
    dropSave(game);
    const { data } = await finishMap(r.run, cleared ? stepsRef.current : null, [], trace, at);
    // No answer for a clear (the connection dropped on the way back): the page does not know the result, and says so
    // instead of showing it as failed: the fail text says "시간 안에 풀지 못했어요", which is wrong for a lost answer (12/14).
    setUnsure(cleared && !data);
    setResult(data ?? { ok: false, ms: at, rank: null, total: null, maps: null });
    if (data) reportGame(`${game}-${r.run}`, game, 'solo', data.ok ? 'win' : 'loss', { kind: mode === 'beat' ? 'beat' : 'new', ms: data.ms });
    if (data?.ok && !data.flagged) offerPush('map-taken');
    if (!data) announceGameFinished(cleared ? 'win' : 'loss'); // no answer from the server: the run still ended here
    setListTick((n) => n + 1);
  };

  const apply = (changes: [number, number][], gesture: number, undoing = false) => {
    const b = boardRef.current;
    if (!b || phaseRef.current !== 'play' || pausedRef.current !== null) return;
    const prev = marksRef.current;
    const real = changes.filter(([i, v]) => prev[i] !== v);
    if (!real.length) return;
    const next = [...prev];
    // Move times never go back: the clock is monotonic, and a step is never stamped before the one before it.
    const prevT = stepsRef.current.length ? stepsRef.current[stepsRef.current.length - 1][2] : 0;
    const at = Math.round(Math.max(clock(), prevT)); // whole ms: the server reads move times as integers
    for (const [i, v] of real) { next[i] = v; stepsRef.current.push([i, v, at]); }
    try { traceRef.current?.input(real, gesture, undoing ? 'undo' : gesture === -2 ? 'wipe' : 'play'); } catch { /* recording only */ }
    if (!undoing) {
      const last = movesRef.current[movesRef.current.length - 1];
      const inverse = real.map(([i]) => [i, prev[i]] as [number, number]);
      // A drag sends several batches: they form one move, keeping each cell's value from before the drag.
      if (last && last.gesture === gesture) { for (const [i, v] of inverse) if (!last.undo.some(([j]) => j === i)) last.undo.push([i, v]); }
      else movesRef.current.push({ gesture, undo: inverse });
      setUndoCount(movesRef.current.length);
    }
    setWork(next);
    if (solved(b, next)) {
      if (mode === 'practice') dropPractice();
      setEndMs(clock());
      if (b.kind === 'blockstack') setOwnRun({ board: b, frames: stepsRef.current.filter(([, , ms]) => ms > 0).map(([i, v]) => ({ changes: [[i, v]] as [number, number][] })) });
      setPhaseNow('solved');
      if (mode !== 'practice') endRun(true); else announceGameFinished('win');
    } else if (mode === 'practice') keepPractice();
  };

  const undo = () => {
    if (phaseRef.current !== 'play') return;
    const move = movesRef.current.pop();
    setUndoCount(movesRef.current.length);
    if (move) apply(move.undo, -1, true);
  };
  useUndoKey(undo);

  const clearAll = () => {
    if (!confirmClear) { setConfirmClear(true); timers.current.push(window.setTimeout(() => setConfirmClear(false), 2500)); return; }
    setConfirmClear(false);
    // Back to a fresh board (비나이로 keeps its starting stones).
    const base = boardRef.current ? emptyMarks(boardRef.current) : [];
    setNotesNow({});
    apply(marksRef.current.map((m, i) => [i, base[i] ?? 0] as [number, number]).filter(([i, v]) => marksRef.current[i] !== v), -2);
  };

  const giveUp = () => {
    if (!boardRef.current || phaseRef.current !== 'play') return;
    setEndMs(clock());
    if (mode !== 'practice') endRun(false); else { dropPractice(); announceGameFinished('loss'); }
    setPhaseNow(mode === 'beat' ? 'failed' : 'gaveUp');
  };

  // 맵 뺏기: the holder's time runs out.
  const limitMs = mode === 'beat' ? run?.limit_ms ?? null : null;
  // A clear the server did not count: flagged (too fast / move timing / left the board), or its replay of the moves did not reach
  // the answer while inside the time limit. The result offers an appeal. No `flagged` = the offline fallback.
  const flagReason: FlagReason | null = !result || result.ok || mode === 'practice' || phase !== 'solved' || !('flagged' in result) ? null
    : result.flagged ? (result.flag === 'away' ? 'away' : result.flag === 'pace' ? 'pace' : 'fast')
    : result.ms <= 3 * 3600 * 1000 && (mode !== 'beat' || (limitMs !== null && result.ms <= limitMs + 1500)) ? 'board' : null;
  const elapsed = phase === 'play' ? Math.max(0, (pausedAt ?? now) - startedAt) : endMs;
  const timeUp = phase === 'play' && limitMs !== null && elapsed >= limitMs;
  const urgent = phase === 'play' && limitMs !== null && limitMs - elapsed < 30000;
  useEffect(() => {
    // The render that saw the time run out may come before the effect: a last input that solved the board in between
    // has already sent the clear (phaseRef is 'solved'), and the clear stands (12/14).
    if (!timeUp || phaseRef.current !== 'play' || (boardRef.current && solved(boardRef.current, marksRef.current))) return;
    setEndMs(limitMs ?? 0); setPhaseNow('failed'); endRun(false); // the clock ran out
  }, [timeUp]); // eslint-disable-line react-hooks/exhaustive-deps

  const signedIn = !!user;
  /** One map in the 맵 뺏기 list (or among my maps): holder, record, tries; its history folds out. */
  const boardRow = (b: LogicBoardRow) => (
    <li key={b.id} data-map={b.id} className="rounded-xl border border-white/10 bg-white/[0.03]">
      <div className="flex items-center gap-3 px-3 py-2.5">
        <button type="button" onClick={() => setHistoryOf((cur) => (cur === b.id ? null : b.id))} aria-expanded={historyOf === b.id} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-(--accent)/15 font-mono text-[10px] font-black text-(--accent)">{b.id.slice(0, 3)}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-black">{t('holderMap', { name: b.holder })} · <span className="font-mono text-(--accent)">{minSec(b.holder_ms)}</span></span>
            <span className="flex items-center gap-1 truncate text-[11px] text-white/45"><ClearRate ns="Logic" attempts={b.attempts} clears={b.takeovers} className="mr-0.5" /><span className="truncate">{t('boardMeta', { n: b.attempts, k: b.takeovers })}</span><ChevronDown size={11} className={`shrink-0 transition ${historyOf === b.id ? 'rotate-180' : ''}`} /></span>
          </span>
        </button>
        <button type="button" disabled={b.tried || b.mine || !signedIn || phase === 'starting'} onClick={() => startRun('beat', b.id)} className={`${BTN_ACCENT} shrink-0 !px-3 !py-1.5 disabled:opacity-40`}>{b.mine ? t('boardMine') : b.tried ? t('boardTried') : t('boardGo')}</button>
      </div>
      {historyOf === b.id && <div className="border-t border-white/10 px-2.5 py-2"><LogicHistory id={b.id} attempts={b.attempts} clears={b.takeovers} /></div>}
    </li>
  );
  const playing = phase !== 'lobby' && phase !== 'starting';
  const done = phase === 'solved' || phase === 'gaveUp' || phase === 'failed';
  // 전체 모드 from the first move of a board; leaving loses nothing (a challenge run pauses and can be resumed).
  useFocusPlay(phase === 'play', false);
  const answerLines = useMemo(() => (board?.kind === 'masyu' && phase === 'gaveUp' ? board.answer.flatMap((v, e) => (v ? [e] : [])) : null), [board, phase]);

  const boardView = board && (board.kind === 'masyu'
    ? <MasyuBoard board={board} solved={phase === 'solved'} festive={look.festive} motion={look.motion} skin={look.skin} marks={marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solutionLines={answerLines} dimLines={phase === 'gaveUp'} />
    : board.kind === 'nonogram'
      ? <NonogramBoard board={board} festive={look.festive} skin={look.skin} marks={marks} tool={tool} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solvedGlow={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
      : board.kind === 'nurikabe'
        ? <NurikabeBoard board={board} marks={marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
      : board.kind === 'hitori'
        ? <HitoriBoard board={board} marks={marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
      : board.kind === 'kenken'
        ? <KenKenBoard board={board} marks={marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
      : board.kind === 'lightup'
        ? <LightUpBoard board={board} marks={marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
      : board.kind === 'kakuro'
        ? <KakuroLogicBoard board={board} marks={marks} notes={notes} onNotes={changeNotes} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
      : board.kind === 'hexslither'
        ? <HexSlitherBoard board={board} festive={look.festive} motion={look.motion} skin={look.skin} tool={hexTool} marks={marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
      : board.kind === 'starbattle'
        ? <StarBoard board={board} festive={look.festive} skin={look.skin} marks={marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
        : board.kind === 'binairo'
          ? <BinairoBoard board={board} festive={look.festive} skin={look.skin} marks={phase === 'gaveUp' ? board.answer : marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved' || phase === 'gaveUp'} />
          : board.kind === 'onestroke'
            ? <OneStrokeBoard board={board} festive={look.festive} motion={look.motion} skin={look.skin} marks={marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
            : board.kind === 'magicswap'
              ? <MagicSwapBoard board={board} marks={marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
              : board.kind === 'blockstack'
                ? <BlockStackBoard key={`${board.size}-${board.seed}`} board={board} marks={marks} onMarks={(c, g) => apply(c, g)} onPickColour={() => setTool('fill')} erase={tool === 'cross'} readOnly={phase !== 'play'} solved={phase === 'solved'} showAnswer={phase === 'gaveUp'} />
                : <ColorLinkBoard board={board} festive={look.festive} motion={look.motion} skin={look.skin} marks={phase === 'gaveUp' ? board.answer : marks} onMarks={(c, g) => apply(c, g)} readOnly={phase !== 'play'} solved={phase === 'solved' || phase === 'gaveUp'} />);

  const rankingPanel = (
    <section className={PANEL}>
      <div className="mb-3 flex items-center justify-between"><p className={PANEL_TITLE}>{t('rankingTitle')}</p><Trophy size={14} className="text-(--accent)" /></div>
      {ranking === null ? <p className="flex items-center gap-2 text-xs text-white/40"><Loader2 size={12} className="animate-spin" />{t('loading')}</p>
        : !ranking.length ? <p className="text-xs leading-5 text-white/45">{t('rankingEmpty')}</p>
        : <ol className="space-y-1.5">
          {ranking.map((row) => (
            <li key={`${row.rank}-${row.nickname}`} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs ${row.is_me ? 'bg-(--accent)/15 ring-1 ring-(--accent)/40' : 'bg-white/[0.03]'}`}>
              <span className={`w-5 text-center font-mono font-black ${row.rank <= 3 ? 'text-(--accent)' : 'text-white/40'}`}>{row.rank}</span>
              {row.rank === 1 && <Crown size={12} className="shrink-0 text-[#f2c14e]" />}
              <span className="min-w-0 flex-1 truncate font-bold">{row.nickname}</span>
              <RankMove rank={row.rank} prev={row.prev_rank} dark />
              <span className="shrink-0 font-mono font-black text-white/80">{t('mapsN', { n: row.maps })}</span>
              {!row.is_me && row.board && <button type="button" disabled={row.tried || !signedIn} onClick={() => { if (mode !== 'beat') switchMode('beat'); startRun('beat', row.board!); }} className="shrink-0 rounded-md bg-white/10 px-2 py-1 text-[10px] font-black text-white/80 hover:bg-(--accent) hover:text-(--accent-ink) disabled:opacity-30">{row.tried ? t('boardTried') : t('boardGo')}</button>}
            </li>
          ))}
        </ol>}
      {me && <p className="mt-3 border-t border-white/10 pt-3 text-xs text-white/60">{t('myPlace', { rank: me.rank, maps: me.maps, total: me.total })}</p>}
    </section>
  );

  return (
    // 블록쌓기 keeps its views on screen with a sticky strip, which needs the page clipped, not overflow-hidden.
    <div className={isBlock ? SHELL.replace('overflow-hidden', 'overflow-x-clip') : SHELL} style={skinShell(look.id, spec.accent, spec.ink, fog(spec.fog))}>
      {look.id === 'galaxy' ? <GalaxySky motion={look.motion} calm={phase === 'play'} /> : look.motion && <SlitherSnow />}
      <Shards tint={spec.shard} />
      {game === 'magicswap' && <MagicSwapTutorial />}
      <GameHeader backHref="/" backLabel="PUZZLTHINK" title={name} subtitle={spec.latin}>
        <BoardSkinPicker id={look.id} options={look.options} onPick={look.pick} accent={spec.accent} ink={spec.ink} />
        {isMusicGame(game) && <GameMusic game={game} playing={phase === 'play' || phase === 'starting'} timed={mode !== 'practice'} />}
        <GameUpdates game={game} /><BugReport /><LanguageSwitcher compact dark />
        {mode === 'practice' && <button type="button" onClick={() => startPractice(size, true)} className={BTN_ACCENT}><RotateCcw size={14} /><span className="hidden sm:inline">{t('newBoard')}</span></button>}
      </GameHeader>

      <main className={MAIN}>
        <section className={`relative z-[1] ${STAGE}`} data-focus-stage={phase === 'play' ? '' : undefined}>
          {limitMs !== null && phase === 'play' && <TimeBar part={1 - elapsed / limitMs} urgent={urgent} />}
          {topSlot && phase !== 'play' && topSlot}
          {!practiceOnly && <div className="mb-3 grid grid-cols-3 gap-1.5" data-focus-hide={phase === 'play' ? '' : undefined}>
            {MODES.map((m) => (
              <button key={m} type="button" onClick={() => switchMode(m)} aria-pressed={mode === m} className={`flex items-center justify-center gap-1.5 py-2.5 ${seg(mode === m)}`}>
                {m === 'challenge' ? <Sparkles size={14} /> : m === 'beat' ? <Swords size={14} /> : <RotateCcw size={14} />}{t(`mode_${m}`)}
              </button>
            ))}
          </div>}

          {!playing ? (
            <div className="mx-auto max-w-[560px] py-4">
              {saved && mode !== 'practice' && (
                <div className="mb-4 rounded-[14px] border border-(--accent)/40 bg-(--accent)/[.08] p-4 text-left" data-testid="logic-saved">
                  <p className="text-sm font-black">{saved.kind === 'beat' ? t('savedBeat', { name: saved.holder ?? '' }) : t('savedNew')}</p>
                  <p className="mt-1 font-mono text-xs text-white/55">{t('savedMeta', { time: formatClock(saved.elapsed), n: saved.moves ?? 0 })}{saved.kind === 'beat' && saved.limit_ms ? ` · ${t('savedLeft', { time: formatClock(Math.max(0, saved.limit_ms - saved.elapsed)) })}` : ''}</p>
                  <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
                    <button type="button" disabled={resuming || phase === 'starting'} onClick={resumeSaved} className={`${BTN_ACCENT} py-3 text-sm`}>{resuming ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}{t('savedResume')}</button>
                    <button type="button" disabled={resuming} onClick={dropSaved} className={`${BTN} px-4 py-3`}><Flag size={14} />{t('savedDrop')}</button>
                  </div>
                  <p className="mt-2 break-keep text-[11px] leading-5 text-white/40">{t('savedNote')}</p>
                </div>
              )}
              {mode === 'challenge' ? (
                <div className="rounded-[18px] border border-white/10 bg-gradient-to-br from-(--accent)/15 via-white/[0.02] to-transparent p-6 text-center">
                  <p className={KICKER}>NEW MAP · {sizeLabel(game, spec.challengeSize)}{game === 'blockstack' ? ` · ${t('bs_twoBoards')}` : ''}</p>
                  <h2 className="mt-2 text-2xl font-black">{t('newTitle')}</h2>
                  <p className="mt-2 break-keep text-sm leading-6 text-white/60">{t('newDesc', { game: name })}</p>
                  <p className="mt-2 break-keep text-[11px] leading-5 text-white/40">{t('fairNote')}</p>
                  <div className="mt-4"><LogicReplayButton game={game} /></div>
                  {!ready ? null : !signedIn && configured ? (
                    <div className="mt-5 flex flex-col items-center gap-2"><p className="text-xs font-bold text-white/60">{t('needSignIn')}</p><AuthButton source={`${game}_challenge`} /></div>
                  ) : (
                    <button type="button" disabled={phase === 'starting'} onClick={() => startRun('challenge')} className={`${BTN_ACCENT} mt-6 w-full py-3.5 text-sm`}>
                      {phase === 'starting' ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}{t('newStart')}
                    </button>
                  )}
                </div>
              ) : (
                <div>
                  {focus && (
                    <div className="mb-4 rounded-[18px] border border-(--accent)/40 bg-(--accent)/10 p-5">
                      <p className={KICKER}>MAP #{focus.id.slice(0, 4)}</p>
                      <p className="mt-1 text-lg font-black">{t('focusTitle', { name: focus.holder })}</p>
                      <p className="mt-1 text-sm font-bold text-white/75">{t('limitLine', { time: minSec(focus.holder_ms) })}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-white/45"><ClearRate ns="Logic" attempts={focus.attempts} clears={focus.takeovers} full />{t('boardMeta', { n: focus.attempts, k: focus.takeovers })}</p>
                      <div className="mt-3"><p className="mb-1.5 text-[10px] font-black uppercase tracking-wider text-white/40">{t('historyTitle')}</p><LogicHistory id={focus.id} attempts={focus.attempts} clears={focus.takeovers} /></div>
                      <button type="button" disabled={focus.tried || focus.mine || !signedIn || phase === 'starting'} onClick={() => startRun('beat', focus.id)} className={`${BTN_ACCENT} mt-4 w-full py-3.5 text-sm disabled:opacity-40`}>
                        <Swords size={15} />{focus.mine ? t('boardMine') : focus.tried ? t('boardTried') : t('beatStart', { time: formatClock(focus.holder_ms) })}
                      </button>
                    </div>
                  )}
                  <div className="mb-3"><LogicReplayButton game={game} /></div>
                  <p className="mb-2 break-keep text-xs leading-5 text-white/50">{t('beatDesc')}</p>
                  {!signedIn && configured && ready && <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3"><p className="text-xs font-bold text-white/60">{t('needSignIn')}</p><AuthButton source={`${game}_beat`} /></div>}
                  {boards === null ? <p className="flex items-center gap-2 py-6 text-xs text-white/40"><Loader2 size={12} className="animate-spin" />{t('loading')}</p>
                    : !boards.length ? <div className="rounded-xl border border-dashed border-white/15 p-6 text-center"><p className="break-keep text-xs leading-5 text-white/55">{t('boardsEmpty')}</p><button type="button" onClick={() => switchMode('challenge')} className={`${BTN_ACCENT} mt-3 !px-4 !py-2`}><Sparkles size={14} />{t('mode_challenge')}</button></div>
                    : <SlideList name={game} order={boards.map((b) => b.id).join()} className="space-y-1.5">{boards.map(boardRow)}</SlideList>}
                  {signedIn && <MyMapsFold key={game} game={game} stamp={listTick} className="mt-4" listClassName="space-y-1.5" row={boardRow} />}
                </div>
              )}
              {error && <p className="mt-3 text-center text-xs font-bold text-[#ff9a9a]">{error}</p>}
            </div>
          ) : (
            <>
              <div className="mb-3 flex items-end justify-between gap-3 px-1">
                <div className="min-w-0">
                  <p className={KICKER}>{mode === 'practice' ? t('practiceKicker') : mode === 'beat' ? t('beatKicker', { name: run?.holder ?? '' }) : t('newKicker')} · {sizeLabel(game, board?.size)}</p>
                  {mode === 'practice' && phase === 'play' && (
                    <div className="mt-2 flex gap-1.5">{spec.sizes.map((s, k) => <button key={s} type="button" onClick={() => startPractice(s)} className={`px-2.5 py-1 ${seg(size === s)}`}>{spec.levels ? <span className="whitespace-nowrap">{game === 'kakuro' ? tk(`level_${KAKURO_LEVELS[k].id}`) : t(`practiceLevel_${k}`)}<span className="ml-1 hidden sm:inline">{sizeLabel(game, s)}</span></span> : sizeLabel(game, s)}</button>)}</div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <LogicRulesTip game={game} running={mode !== 'practice' && phase === 'play'} />
                  <ClockPill text={formatClock(limitMs !== null && phase === 'play' ? Math.max(0, limitMs - elapsed) : elapsed)} limited={limitMs !== null} urgent={urgent} />
                </div>
              </div>
              {backNote && phase === 'play' && <div role="status" className="pointer-events-none fixed left-1/2 top-20 z-50 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-(--accent)/50 bg-black/85 px-4 py-2 text-xs font-black text-white/90 shadow-2xl"><Play size={12} className="text-(--accent)" />{t('backNote')}</div>}

              {game === 'magicswap' && mode === 'practice' && phase === 'play' && <MagicReplayTip />}
              <div data-focus-board style={{ '--focus-reserve': '300px', ...(isBlock ? { '--focus-aspect': 1.8 } : {}) } as React.CSSProperties} className={`relative ${phase === 'solved' ? 'bd-win' : ''}`}>
                {phase === 'solved' && (look.id === 'galaxy' ? <GalaxyBurst /> : <WinBurst sheen={game !== 'hexslither' && !isBlock} />)}
                {pausedAt !== null && phase === 'play' ? (
                  // Paused: the board is not on the page at all until the player is back.
                  <div data-testid="logic-paused" className="mx-auto flex aspect-square w-full max-w-[560px] flex-col items-center justify-center gap-3 rounded-[18px] border border-white/10 bg-black/60 p-6 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-(--accent)/15 text-(--accent)"><Pause size={22} /></span>
                    <p className="text-lg font-black">{t('pausedTitle')}</p>
                    <p className="break-keep text-xs leading-5 text-white/55">{t('pausedDesc')}</p>
                  </div>
                ) : boardView}
              </div>

              {phase === 'play' ? (
                <div className="mx-auto mt-3 max-w-[560px] space-y-2">
                  <div className={`grid gap-1.5 ${game === 'hexslither' ? 'grid-cols-5' : game === 'nonogram' || isBlock ? 'grid-cols-4' : 'grid-cols-2'}`}>
                    {game === 'hexslither' && HEX_TOOLS.map(([id, Icon, key]) => (
                      <button key={id} type="button" onClick={() => setHexTool(id)} aria-pressed={hexTool === id} data-testid={`hex-tool-${id}`} className={`flex flex-col items-center gap-1 py-2.5 ${seg(hexTool === id)}`}><Icon size={17} />{t(key)}</button>
                    ))}
                    {isBlock && <>
                      <button type="button" onClick={() => setTool('fill')} aria-pressed={tool === 'fill'} className={`flex flex-col items-center gap-1 py-2.5 ${seg(tool === 'fill')}`}><Boxes size={17} />{t('toolStack')}</button>
                      <button type="button" onClick={() => setTool('cross')} aria-pressed={tool === 'cross'} className={`flex flex-col items-center gap-1 py-2.5 ${seg(tool === 'cross')}`}><Eraser size={17} />{t('toolErase')}</button>
                    </>}
                    {game === 'nonogram' && <>
                      <button type="button" onClick={() => setTool('fill')} aria-pressed={tool === 'fill'} className={`flex flex-col items-center gap-1 py-2.5 ${seg(tool === 'fill')}`}><PaintBucket size={17} />{t('toolFill')}</button>
                      <button type="button" onClick={() => setTool('cross')} aria-pressed={tool === 'cross'} className={`flex flex-col items-center gap-1 py-2.5 ${seg(tool === 'cross')}`}><X size={17} />{t('toolCross')}</button>
                    </>}
                    <button type="button" onClick={undo} disabled={!undoCount} title={t('undoKey')} className={`flex flex-col items-center gap-1 py-2.5 ${seg(false)} disabled:opacity-35`}><Undo2 size={17} />{t('toolUndo')}</button>
                    <button type="button" onClick={clearAll} className={`flex flex-col items-center gap-1 py-2.5 ${confirmClear ? 'rounded-md bg-[#e5484d]/20 text-xs font-extrabold text-[#ff8f8f] ring-1 ring-[#e5484d]/50' : seg(false)}`}><Trash2 size={17} />{confirmClear ? t('clearConfirm') : t(game === 'magicswap' ? 'magicReset' : 'toolClear')}</button>
                  </div>
                  <button type="button" onClick={giveUp} className={`w-full py-2.5 ${BTN}`}><Flag size={14} />{mode === 'practice' ? t('giveUpPractice') : t('giveUpChallenge')}</button>
                  <p className="break-keep text-center text-[11px] leading-5 text-white/40">{t(`help_${game}${game === 'nonogram' || isBlock ? `_${tool}` : game === 'hexslither' ? `_${hexTool}` : ''}`)}</p>
                </div>
              ) : done && (
                <div className="mx-auto mt-4 max-w-[460px] text-center">
                  {(look.festive || look.id === 'galaxy') && phase === 'solved' && (mode === 'practice' || result?.ok) && <p className={`mb-1 text-xs font-black tracking-[0.14em] ${look.festive ? 'text-[#ffc23d]' : 'text-[#ffb3f3]'}`} data-testid="season-cheer">{tx(look.festive ? 'clearCheer' : 'clearCheerGalaxy')}</p>}
                  {mode === 'practice' ? (phase === 'solved' ? <>
                    <WinHeadline tone="clear" icon={<Check size={22} strokeWidth={3} />}>{t('solvedTitle', { time: formatClock(endMs) })}</WinHeadline>
                    <p className="mt-1 text-xs text-white/50">{t('solvedDesc', { size: sizeLabel(game, board?.size) })}</p>
                  </> : <p className="flex items-center justify-center gap-2 text-lg font-black text-white/80"><Eye size={18} />{t('answerShown')}</p>)
                    : !result ? <p className="flex items-center justify-center gap-2 text-sm text-white/60"><Loader2 size={15} className="animate-spin" />{t('checking')}</p>
                    : unsure ? <>
                      <p className="text-xl font-black text-white/85">{t('unsureTitle')}</p>
                      <p className="mt-1 break-keep text-xs leading-5 text-white/50">{t('unsureDesc')}</p>
                    </>
                    : result.ok ? <>
                      <WinHeadline tone="crown" icon={<Crown size={20} strokeWidth={2.5} />}>{mode === 'beat' ? t('tookTitle') : t('claimTitle')}</WinHeadline>
                      <p className="mt-1 text-sm text-white/70">{t('clearLine', { time: formatClock(result.ms) })}{result.rival ? ` · ${t('tookFrom', { name: result.rival })}` : ''}</p>
                      {result.rank && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-(--accent)/15 px-3 py-1 text-xs font-black text-(--accent)"><Trophy size={12} />{t('rankLine', { rank: result.rank, total: result.total ?? 0, maps: result.maps ?? 0 })}</p>}
                    </> : flagReason ? <FlagNotice game={game} name={name} reason={flagReason}
                      facts={{ mode: mode === 'beat' ? 'beat' : 'challenge', run: run?.run, board: run?.board ?? result.board, size: board ? `${board.size}x${board.size}` : null, ms: result.ms, limit_ms: run?.limit_ms, flag: result.flag }} />
                    : <>
                      <p className="text-xl font-black text-white/85">{phase === 'failed' && mode === 'beat' ? t('beatFail') : t('failTitle')}</p>
                      <p className="mt-1 text-xs text-white/50">{phase === 'gaveUp' ? t('gaveUpDesc') : t('failDesc')}</p>
                    </>}
                  {/* the result's ad in 다시 하기's place, the buttons under it (owner, 12/20). Both appear once the result is
                      known, together, so the headline settling never slides the ad into the buttons' spot. */}
                  {(mode === 'practice' || result) && <>
                  <ResultAd placement="puzzle" />
                  <div className={`grid gap-2 ${practiceOnly ? 'grid-cols-1' : 'grid-cols-2'}`}>
                    {mode === 'practice' ? <>
                      <button type="button" onClick={() => startPractice(size, true)} className={`py-3 ${BTN_ACCENT}`}><RotateCcw size={14} />{t('newBoard')}</button>
                      {!practiceOnly && <button type="button" onClick={() => switchMode('challenge')} className={`py-3 ${BTN}`}><Sparkles size={14} />{t('mode_challenge')}</button>}
                    </> : <>
                      <button type="button" onClick={() => startRun('challenge')} className={`py-3 ${BTN_ACCENT}`}><Sparkles size={14} />{t('newAgain')}</button>
                      <button type="button" onClick={() => switchMode('beat')} className={`py-3 ${BTN}`}><Swords size={14} />{t('mode_beat')}</button>
                    </>}
                  </div>
                  </>}
                  {mode === 'practice' && phase === 'solved' && !practiceOnly && <GuestMapCard game={game} onStart={() => { switchMode('challenge'); void startRun('challenge'); }} className="mt-4" />}
                  {(mode === 'practice' || result) && <GuideNudge className="mt-2" path={spec.path}
                    lost={mode === 'practice' ? phase !== 'solved' : !!result && !result.ok && !unsure && !flagReason}
                    clear={phase !== 'solved' ? null : mode === 'practice' ? { game, level: board?.size, ms: endMs } : mode === 'challenge' && result?.ok && !unsure ? { game, level: board?.size, ms: result.ms } : null} />}
                  {/* 블록쌓기: watch your own build again, and send the map to friends to beat. */}
                  {isBlock && phase === 'solved' && (
                    <div className="mt-3 space-y-2">
                      {ownRun && <LogicReplayButton game={game} own={ownRun} variant="chip" label={t('bs_myReplay')} />}
                      <ShareButtons
                        path={`/${locale}/block-stack?${new URLSearchParams({ ...(game === 'blockglass' ? { v: 'glass' } : {}), ...(run?.board ?? result?.board ? { mode: 'beat', board: (run?.board ?? result?.board)! } : { mode: 'practice' }) }).toString()}`}
                        text={mode === 'practice' ? t('bs_sharePractice', { time: formatClock(endMs) }) : t('bs_shareMap', { time: formatClock(result?.ms ?? endMs) })} />
                    </div>
                  )}
                  {(mode === 'practice' || result) && <GameReviews game={game} className="mt-4" />}
                  {/* 「SNS에 공유해 주세요!」 below the ad and its buttons (MomentShare): a clear, or a clear that ranks */}
                  {phase === 'solved' && (mode === 'practice' || (result?.ok && !unsure && !flagReason)) && <MomentCard className="mt-4" moment={{
                    kind: mode !== 'practice' && result?.rank ? 'rank' : 'clear', game, url: `/${locale}${spec.path}`,
                    text: ts('momentTimed', { game: name, detail: sizeLabel(game, board?.size), time: formatClock(mode === 'practice' ? endMs : result?.ms ?? endMs) })
                      + (mode !== 'practice' && result?.rank ? ts('momentRankTail', { rank: result.rank }) : ''),
                  }} />}
                  {phase === 'solved' && <ResultSupportCard won className="mt-4" />}
                </div>
              )}
            </>
          )}
        </section>
        {playing && <PlayAreaAd grid />}
        {!playing && mode !== 'practice' && signedIn && <PuzzleLobbyAd mobile={mode === 'challenge'} starting={phase === 'starting'} />}

        {/* Rankings, history and rules: off in 전체 모드 while a board is being solved. */}
        <aside className="flex flex-col gap-4" data-focus-hide={phase === 'play' ? '' : undefined}>
          {mode !== 'practice' && rankingPanel}
          {mode !== 'practice' && isBlock && (
            <section className={PANEL}>
              <div className="mb-3 flex items-center justify-between"><p className={PANEL_TITLE}>{t('bs_timesTitle', { boards: game === 'blockstack' ? 2 : 1 })}</p><Timer size={14} className="text-(--accent)" /></div>
              {times === null ? <p className="flex items-center gap-2 text-xs text-white/40"><Loader2 size={12} className="animate-spin" />{t('loading')}</p>
                : !times.length ? <p className="text-xs leading-5 text-white/45">{t('bs_timesEmpty')}</p>
                : <ol className="space-y-1.5">{times.map((row) => (
                  <li key={`${row.rank}-${row.nickname}`} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs ${row.is_me ? 'bg-(--accent)/15 ring-1 ring-(--accent)/40' : 'bg-white/[0.03]'}`}>
                    <span className={`w-5 text-center font-mono font-black ${row.rank <= 3 ? 'text-(--accent)' : 'text-white/40'}`}>{row.rank}</span>
                    <span className="min-w-0 flex-1 truncate font-bold">{row.nickname}</span>
                    <span className="shrink-0 font-mono font-black text-white/80">{formatClock(row.ms)}</span>
                  </li>))}</ol>}
            </section>
          )}
          <section data-focus-hide className={NOTE}>
            <p className={PANEL_TITLE}>{t('rulesTitle')}</p>
            <ul className="mt-3 space-y-2 text-xs leading-5 text-white/65">{(t.raw(`rules_${game}`) as string[]).map((rule) => <li key={rule} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-(--accent)" /><span className="break-keep">{rule}</span></li>)}</ul>
          </section>
        </aside>
      </main>
    </div>
  );
}
