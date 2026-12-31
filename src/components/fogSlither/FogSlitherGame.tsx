"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Check, ChevronDown, Copy, Crown, Flag, Hand, History, Loader2, Moon, Pencil, Play, RotateCcw, Sparkles, Sunrise, Swords, Trophy, Volume2, VolumeX, Wind, X } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { GuestMapCard } from '@/components/GuestPieceCard';
import { useAuth } from '@/components/AuthProvider';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import GameMusic from '@/components/gameMusic';
import GameBackLink from '@/components/ui/GameBackLink';
import { useFocusPlay } from '@/components/focus/focusStore';
import { TowerActions, TowerBackLink, TowerTitle } from '@/components/puzzleTower/TowerHeaderBits';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';
import { edgeAt } from '@/lib/slitherlink';
import {
  FOG_HINT_MS, FOG_MAP_SIZES, FOG_MISTAKE_MS, FOG_RANK_BOARDS, FOG_SIZES, type FogHistoryRow, type FogMapRow, type FogMapSize, type FogMe, type FogRankBoard, type FogRankRow, type FogSize, type FogView,
  countFogPlay, fmtClock, fogCurrent, fogGeometry, fogGiveUp, fogHint, fogMapBeat, fogMapHistory, fogMapNew, fogMapSize, fogMaps, fogMe, fogMove,
  fogPracticeStart, fogRanking, fogView, forgetPracticeRun, parseKnown, parseShown, savedPracticeRun, shareText,
} from '@/lib/fogSlither';
import FogBoard, { type FogLook, type FogTool, type Pencil as PencilMap } from './FogBoard';
import { FogConfirmBar, FogSky, FogWordmark, Keeper, Lamp, FOG_ACCENT } from './FogParts';
import { buzz, fogSoundOn, playClear, playCross, playFail, playLamp, playReveal, playWind, playWrong, setFogSound, unlockFogAudio } from './fogAudio';
import { fogCopy, type FogCopy } from './copy';
import ResultAd from '@/components/ResultAd';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import PlayAreaAd from '@/components/PlayAreaAd';
import PuzzleLobbyAd from '@/components/PuzzleLobbyAd';
import { announceGameFinished } from '@/lib/gameFinished';
import { offerPush } from '@/lib/push/offer';
import SlideList from '@/components/stealMaps/SlideList';
import MyMapsFold from '@/components/stealMaps/MyMapsFold';

const LOOK_KEY = 'puzzlthink_fog_look';
const SAFE_KEY = 'puzzlthink_fog_safe_tap';
const pencilKey = (run: string) => `puzzlthink_fog_pencil_${run}`;

type Mode = 'challenge' | 'beat' | 'practice';
type Phase = 'loading' | 'lobby' | 'pick' | 'play' | 'error';
const modeOf = (m: string | null): Mode => (m === 'beat' || m === 'practice' ? m : 'challenge');

function useLook(): [FogLook, (l: FogLook) => void] {
  const [look, setLook] = useState<FogLook>('night');
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOOK_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === 'night' || saved === 'dawn') { setLook(saved); return; }
    } catch { /* optional */ }
    if (window.matchMedia?.('(prefers-color-scheme: light)').matches) setLook('dawn');
  }, []);
  return [look, (l) => { setLook(l); try { localStorage.setItem(LOOK_KEY, l); } catch { /* optional */ } }];
}

export default function FogSlitherGame() {
  const locale = useLocale();
  const en = locale === 'en';
  const c = fogCopy(locale);
  const params = useSearchParams();
  const { user, ready: authReady } = useAuth();
  // 퍼즐의 탑: the server started this floor's run (tower.ref, a practice run on a board of the floor's size). The page
  // plays that run only: no tabs, maps, ranking, size picker or other runs, no 새벽바람 (the server fails a tower run
  // that used one) and no answer at the end.
  const tower = useTowerPlay();
  const inTower = !!tower;
  const towerOver = !!tower?.over;
  const [lookPref, setLook] = useLook();
  // the header's tower bits (back link, floor badge, clock) are drawn for the night sky, and its look switch gives way
  // to the clock, so a tower floor is always played at night
  const look: FogLook = inTower ? 'night' : lookPref;
  const night = look === 'night';
  const [phase, setPhase] = useState<Phase>('loading');
  const [mode, setModeState] = useState<Mode>(modeOf(params.get('mode')));
  // the map size on show: new maps, the steal list and my maps are all of this size (?size=)
  const [size, setSizeState] = useState<FogMapSize>(fogMapSize(params.get('size')));
  const sizeRef = useRef(size);
  const [focusMap, setFocusMap] = useState<string | null>(params.get('map'));
  const [view, setView] = useState<FogView | null>(null);
  const [known, setKnown] = useState<number[]>([]);
  const [shown, setShown] = useState<number[]>([]);
  const [pending, setPending] = useState<Map<number, 0 | 1>>(new Map());
  const [pencil, setPencil] = useState<PencilMap>(new Map());
  const [scars, setScars] = useState<Set<number>>(new Set());
  const [tool, setTool] = useState<FogTool>('lamp');
  const [safeTap, setSafeTap] = useState(false);
  const [cands, setCands] = useState<number[]>([]);
  const [sound, setSound] = useState(true);
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [flash, setFlash] = useState<{ edge: number; key: number } | null>(null);
  const [lampOut, setLampOut] = useState(-1);
  const [shake, setShake] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(0); // the clock's 'now', read in the tick (never Date.now() during render)
  // the ranking on show: 0 the overall one (the main one, owner 12/31), or one size's. Its own choice, whatever size is picked above
  const [board, setBoard] = useState<FogRankBoard>(0);
  const [ranking, setRanking] = useState<FogRankRow[] | null>(null);
  const [me, setMe] = useState<FogMe | null>(null);
  const [maps, setMaps] = useState<FogMapRow[] | null>(null);
  // the map a shared link opens (?map=): fetched on its own, since the list holds only 30 maps still open to me
  const [linkId] = useState<string | null>(params.get('map'));
  const [linked, setLinked] = useState<FogMapRow | null>(null);
  const linkOpened = useRef(false);
  const [openRun, setOpenRun] = useState<FogView | null>(null);
  const [savedRun, setSavedRun] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);
  const [copied, setCopied] = useState(false);
  const [motion, setMotion] = useState(true);
  const [listTick, setListTick] = useState(0);
  const queue = useRef<[number, 0 | 1][][]>([]);
  const busy = useRef(false);
  const viewRef = useRef<FogView | null>(null);
  useEffect(() => { viewRef.current = view; }, [view]);

  useFocusPlay(phase === 'play' && !!view && !view.over, false);

  useEffect(() => {
    setSound(fogSoundOn()); // eslint-disable-line react-hooks/set-state-in-effect
    try { const s = localStorage.getItem(SAFE_KEY); setSafeTap(s === null ? window.matchMedia?.('(pointer: coarse)').matches ?? false : s === '1'); } catch { /* optional */ }
    setMotion(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  }, []);

  /** Switches the mode and keeps it in the address (a reload or a shared link opens the same tab). */
  const setMode = (m: Mode) => {
    setModeState(m);
    setView(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('mode', m); url.searchParams.delete('map');
      window.history.replaceState(window.history.state, '', url);
    } catch { /* optional */ }
  };

  const showSize = useCallback((n: FogMapSize) => {
    if (sizeRef.current === n) return;
    sizeRef.current = n;
    setSizeState(n); setMaps(null); // the old size's list goes at once
    try {
      const url = new URL(window.location.href);
      if (n === 8) url.searchParams.delete('size'); else url.searchParams.set('size', String(n));
      window.history.replaceState(window.history.state, '', url);
    } catch { /* optional */ }
  }, []);

  // the clock ticks once a second while a run is going
  useEffect(() => {
    if (!view || view.over) return;
    setNow(Date.now()); // eslint-disable-line react-hooks/set-state-in-effect
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(iv);
  }, [view?.id, view?.over]); // eslint-disable-line react-hooks/exhaustive-deps

  const showToast = (text: string) => { setToast(text); window.setTimeout(() => setToast((t) => (t === text ? null : t)), 2600); };
  const errText = useCallback((e: string) => (e.includes('pool_empty') ? c.poolEmpty : e.includes('rate') ? c.rate : e === 'network' || e === 'offline' ? c.offline : c.error), [c]);

  const loadView = useCallback((v: FogView) => {
    setView(v);
    setKnown(parseKnown(v.known));
    setShown(parseShown(v.shown));
    setScars(new Set(v.scars ?? []));
    setPending(new Map());
    setOrigin(null);
    setOffset(v.now - Date.now());
    setConfirmGiveUp(false);
    queue.current = [];
    try { setPencil(new Map(JSON.parse(localStorage.getItem(pencilKey(v.id)) ?? '[]'))); } catch { setPencil(new Map()); }
    if (v.mode === 'map') showSize(fogMapSize(v.n));
    setPhase('play');
  }, [showSize]);

  // the ranking and my place on it (asked again on entering the lobby and after a map run)
  useEffect(() => {
    if (mode === 'practice' || inTower) return;
    let live = true;
    void fogRanking(board, 10).then((r) => { if (live) setRanking(r ?? []); });
    if (user) void fogMe(board).then((r) => { if (live) setMe(r); });
    return () => { live = false; };
  }, [mode, board, user?.id, listTick]); // eslint-disable-line react-hooks/exhaustive-deps
  const showBoard = (n: FogRankBoard) => { if (n !== board) { setBoard(n); setRanking(null); setMe(null); } };

  // the maps (the same times)
  useEffect(() => {
    if (mode === 'practice' || inTower) return;
    let live = true;
    void fogMaps(size).then((r) => { if (live) setMaps((cur) => r ?? cur ?? []); });
    if (linkId && mode === 'beat') void fogMaps(size, 1, linkId).then((r) => {
      if (!live) return;
      setLinked(r?.[0] ?? null);
      if (r?.[0] && !linkOpened.current) { linkOpened.current = true; showSize(fogMapSize(r[0].n)); } // the link opens the list of its map's size
    });
    return () => { live = false; };
  }, [mode, size, user?.id, listTick]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── entering a mode: maps show the lobby (with the open run to carry on); practice shows the size picker ──
  useEffect(() => {
    if (!authReady || inTower) return;
    let live = true;
    (async () => {
      if (mode === 'practice') {
        const id = savedPracticeRun();
        let open: string | null = null;
        if (id) {
          const v = await fogView(id);
          if (!('error' in v) && !v.over) open = v.id; else forgetPracticeRun();
        }
        if (!live) return;
        setSavedRun(open);
        setPhase('pick');
        return;
      }
      if (user) {
        const cur = await fogCurrent();
        if (!live) return;
        setOpenRun('error' in cur ? null : cur.run);
      } else setOpenRun(null);
      setPhase('lobby');
    })();
    return () => { live = false; };
  }, [authReady, user?.id, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  // 퍼즐의 탑: load the floor's run (the member's own, so after the session is known) and play it as it stands.
  useEffect(() => {
    if (!authReady || !inTower) return;
    const ref = tower?.ref;
    if (!ref) { setPhase('error'); return; } // eslint-disable-line react-hooks/set-state-in-effect
    let live = true;
    void fogView(ref).then((v) => {
      if (!live) return;
      if ('error' in v) setPhase('error'); else loadView(v);
    });
    return () => { live = false; };
  }, [authReady, inTower, tower?.ref]); // eslint-disable-line react-hooks/exhaustive-deps

  // 퍼즐의 탑: once the floor's run is over, its outcome goes to the tower (once). A 'nomiss' floor is lost at the first
  // lamp that goes out, so it ends there (the run itself stays open on the server; the tower reads its mistakes).
  const reported = useRef(false);
  useEffect(() => {
    if (!tower || reported.current || !view || view.id !== tower.ref) return;
    const missed = tower.challenge?.kind === 'nomiss' && view.mistakes > 0;
    if (!view.over && !missed) return;
    reported.current = true;
    tower.report({ result: view.result === 'clear' && !missed ? 'win' : 'loss', detail: { mistakes: view.mistakes, ended: view.ended, ms: view.ms } });
  }, [tower, view]);

  const startMap = async (map?: string) => {
    if (starting) return;
    unlockFogAudio();
    setStarting(true);
    const v = map ? await fogMapBeat(map) : await fogMapNew(size);
    setStarting(false);
    if ('error' in v) {
      showToast(v.error.includes('tried') ? (en ? 'You already tried this map' : '이미 도전한 맵이에요') : v.error.includes('mine') ? (en ? 'This map is yours' : '내 맵이에요') : errText(v.error));
      setListTick((k) => k + 1);
      return;
    }
    countFogPlay();
    setOpenRun(null);
    loadView(v);
  };
  const resumeOpen = () => { if (openRun) { unlockFogAudio(); loadView(openRun); } };
  const dropOpen = async () => {
    if (!openRun) return;
    await fogGiveUp(openRun.id);
    setOpenRun(null);
    setListTick((k) => k + 1);
  };

  const startPractice = async (n: FogSize) => {
    unlockFogAudio();
    setPhase('loading');
    const v = await fogPracticeStart(n);
    if ('error' in v) { setPhase('pick'); showToast(errText(v.error)); return; }
    countFogPlay();
    loadView(v);
  };
  const resumePractice = async () => {
    if (!savedRun) return;
    setPhase('loading');
    const v = await fogView(savedRun);
    if ('error' in v) { setPhase('pick'); setSavedRun(null); return; }
    loadView(v);
  };
  const toLobby = () => { setView(null); setPhase(mode === 'practice' ? 'pick' : 'lobby'); setListTick((k) => k + 1); };

  const finished = useCallback((v: FogView) => {
    if (v.result === 'clear') { window.setTimeout(() => { playClear(); buzz('clear'); }, 250); }
    else window.setTimeout(playFail, 500);
    announceGameFinished(v.result === 'clear' ? 'win' : 'loss');
    if (v.mode === 'map' && v.outcome?.won) offerPush('map-taken');
    try { localStorage.removeItem(pencilKey(v.id)); } catch { /* optional */ }
    if (v.mode === 'map') window.setTimeout(() => setListTick((k) => k + 1), 600);
  }, []);

  // ── moves: drawn at once, then checked by the server one batch at a time ──
  const flush = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      for (;;) {
        const v = viewRef.current;
        const batch = queue.current.shift();
        if (!batch || !v) return;
        const res = await fogMove(v.id, batch, !inTower);
        if ('error' in res) {
          queue.current = [];
          setPending(new Map());
          showToast(res.error === 'network' || res.error === 'offline' ? c.offline : c.error);
          return;
        }
        const next = parseKnown(res.view.known);
        const wrong = res.results.find((r) => r[1] === 0);
        viewRef.current = res.view;
        setKnown(next);
        setShown(parseShown(res.view.shown));
        setView(res.view);
        setPending((p) => {
          const m = new Map(p);
          for (const [e] of batch) m.delete(e);
          return wrong || res.view.over ? new Map() : m;
        });
        // fog lifts from the last settled edge
        const lastEdge = res.results.length ? res.results[res.results.length - 1][0] : null;
        if (lastEdge !== null) {
          const { horizontal, r, c: col } = edgeAt(fogGeometry(res.view.n), lastEdge);
          setOrigin({ x: horizontal ? col + 1 : col + 0.5, y: horizontal ? r + 0.5 : r + 1 });
        }
        if (res.reveal.length) window.setTimeout(() => playReveal(res.reveal.length), 120);
        if (wrong) {
          queue.current = []; // later moves may lean on the wrong one
          setScars((s) => new Set(s).add(wrong[0]));
          setFlash({ edge: wrong[0], key: Date.now() });
          setLampOut(res.view.lives);
          setShake((k) => k + 1);
          playWrong(); buzz('wrong');
        }
        if (res.view.over) { queue.current = []; finished(res.view); return; }
      }
    } finally {
      busy.current = false;
    }
  }, [c.error, c.offline, finished, inTower]);

  const commit = useCallback((moves: [number, 0 | 1][]) => {
    const v = viewRef.current;
    if (!v || v.over || towerOver) return;
    const fresh = moves.filter(([e]) => known[e] === -1 && !pending.has(e));
    if (!fresh.length) return;
    unlockFogAudio();
    const lines = known.reduce((s, x) => s + (x === 1 ? 1 : 0), 0) + [...pending.values()].filter((x) => x === 1).length;
    if (fresh.some(([, m]) => m === 1)) playLamp(lines % 10); else playCross();
    buzz('ok');
    setPending((p) => { const m = new Map(p); for (const [e, val] of fresh) m.set(e, val); return m; });
    setPencil((p) => {
      if (!fresh.some(([e]) => p.has(e))) return p;
      const m = new Map(p); for (const [e] of fresh) m.delete(e); return m;
    });
    queue.current.push(fresh);
    void flush();
  }, [known, pending, flush, towerOver]);

  const onPencil = useCallback((changes: [number, 0 | 1 | 2][]) => {
    setPencil((p) => {
      const m = new Map(p);
      for (const [e, val] of changes) { if (val === 0) m.delete(e); else m.set(e, val); }
      const v = viewRef.current;
      if (v) try { localStorage.setItem(pencilKey(v.id), JSON.stringify([...m])); } catch { /* optional */ }
      return m;
    });
    buzz('tap');
  }, []);

  const onWind = useCallback(async (cell: number) => {
    const v = viewRef.current;
    if (inTower || !v || v.over || v.hints >= v.maxHints) return;
    setTool('lamp');
    playWind();
    const res = await fogHint(v.id, cell);
    if ('error' in res) { showToast(res.error.includes('no_hints') ? c.windUsed : c.error); return; }
    setOrigin({ x: (cell % v.n) + 1, y: Math.floor(cell / v.n) + 1 });
    setShown(parseShown(res.view.shown));
    setView(res.view);
    if (res.view.over) finished(res.view);
  }, [c.error, c.windUsed, finished, inTower]);

  const giveUp = async () => {
    const v = viewRef.current;
    if (!v || v.over || towerOver) return;
    if (!confirmGiveUp) { setConfirmGiveUp(true); window.setTimeout(() => setConfirmGiveUp(false), 3000); return; }
    setConfirmGiveUp(false);
    const res = await fogGiveUp(v.id, !inTower); // in the tower: the floor ends as a loss
    if ('error' in res) { showToast(c.error); return; }
    setView(res); setShown(parseShown(res.shown)); setKnown(parseKnown(res.known)); setPending(new Map()); queue.current = [];
    finished(res);
  };

  // A 맵 뺏기 run whose score passes the holder's is over: ask the server (it ends the run) once the clock gets there.
  const pastLimit = !!view && !view.over && view.kind === 'beat' && view.limitMs !== null && now > 0
    && Math.max(0, now + offset - view.startedAt) + FOG_MISTAKE_MS * view.mistakes + FOG_HINT_MS * view.hints >= view.limitMs;
  useEffect(() => {
    if (!pastLimit || !view) return;
    let live = true;
    void fogView(view.id).then((v) => {
      if (!live || 'error' in v || !v.over) return;
      setView(v); setShown(parseShown(v.shown)); setPending(new Map()); queue.current = [];
      finished(v);
    });
    return () => { live = false; };
  }, [pastLimit]); // eslint-disable-line react-hooks/exhaustive-deps

  const share = async () => {
    if (!view) return;
    const url = `https://puzzlthink.com/${locale}/fog-slither`;
    const text = shareText(view, en, url);
    try {
      if (navigator.share && window.matchMedia?.('(pointer: coarse)').matches) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
    } catch { /* cancelled */ }
  };

  // ── derived ──
  const elapsed = view ? (view.over ? view.ms : now ? Math.max(0, now + offset - view.startedAt) : 0) : 0;
  const over = !!view?.over;
  const cleared = view?.result === 'clear';
  const failed = view?.result === 'fail';
  const fogLeft = useMemo(() => shown.filter((x) => x === -2).length, [shown]);

  // ── look ──
  const ink = night ? 'text-[#e6ecf5]' : 'text-[#1d2a3a]';
  const muted = night ? 'text-white/55' : 'text-[#1d2a3a]/55';
  const panel = night ? 'border-white/10 bg-[#0d1828]/70' : 'border-[#1d2a3a]/10 bg-white/70';
  const chip = night ? 'border-white/12 bg-white/[0.06]' : 'border-[#1d2a3a]/12 bg-white/70';
  const amber = night ? 'text-[#ffd38a]' : 'text-[#9a4f05]';
  const primary = 'flex items-center justify-center gap-2 rounded-full bg-[#ffb547] px-5 py-3 text-sm font-black text-[#1a1206] shadow-[0_0_30px_rgba(255,181,71,0.35)] transition hover:brightness-105 active:scale-[0.98] disabled:opacity-50';
  const ghost = `flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-black ring-1 ${night ? 'ring-white/20 hover:bg-white/[0.06]' : 'ring-[#1d2a3a]/15 hover:bg-white'}`;
  const toolBtn = (on: boolean) => `flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl border px-1.5 py-2 transition active:scale-[0.97] ${on
    ? 'border-[#ffb547]/70 bg-[#ffb547]/18 text-[#ffd38a] shadow-[0_0_24px_rgba(255,181,71,0.25)]'
    : night ? 'border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/[0.08]' : 'border-[#1d2a3a]/10 bg-white/70 text-[#1d2a3a]/75 hover:bg-white'}`;
  const toolOnDawn = (on: boolean) => (on && !night ? '!text-[#9a4f05]' : '');

  const header = (
    <header className={`relative z-10 flex min-h-14 items-center justify-between gap-2 border-b px-3 py-2 backdrop-blur md:px-6 ${night ? 'border-white/10 bg-[#070c17]/60' : 'border-[#1d2a3a]/10 bg-white/55'}`}>
      <div className="flex min-w-[17px] shrink-[1000] items-center gap-2.5 overflow-hidden">
        <TowerBackLink><GameBackLink href="/fog-slither" className={`flex shrink-0 items-center gap-2 text-sm font-bold ${muted} hover:opacity-100`}><ArrowLeft size={17} /><span className="hidden sm:inline">PUZZLTHINK</span></GameBackLink></TowerBackLink>
        <span className={`h-5 w-px shrink-0 ${night ? 'bg-white/15' : 'bg-black/10'}`} />
        <div className="min-w-0 truncate">
          <TowerTitle /><FogWordmark en={en} night={night} className="text-[19px]" />
          <span className={`ml-2 hidden text-[9px] font-bold tracking-[0.16em] sm:inline ${night ? 'text-[#ffb547]/70' : 'text-[#9a4f05]/70'}`}>{c.subtitle}</span>
        </div>
      </div>
      {/* 퍼즐의 탑: the actions give way to the floor's clock */}
      <TowerActions><div className="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <GameUpdates game="fog_slither" /><BugReport dark={night} />
        <GameMusic game="fog_slither" playing={phase === 'play' && !!view && !view.over} timed={view?.mode === 'map'} dark={night} />
        <button type="button" aria-label={c.sound} title={c.sound} onClick={() => { const on = !sound; setSound(on); setFogSound(on); if (on) { unlockFogAudio(); playLamp(4); } }}
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${chip} ${muted}`}>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />}</button>
        <button type="button" aria-label={c.look(night)} title={c.look(night)} onClick={() => setLook(night ? 'dawn' : 'night')}
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${chip} ${muted}`}>{night ? <Sunrise size={15} /> : <Moon size={15} />}</button>
        <LanguageSwitcher compact dark={night} />
      </div></TowerActions>
    </header>
  );

  const tabs = (
    <div role="tablist" className={`mx-auto mb-5 flex w-full max-w-md rounded-full border p-1 backdrop-blur ${chip}`}>
      {(['challenge', 'beat', 'practice'] as Mode[]).map((m) => (
        <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-2 text-[12.5px] font-black transition ${mode === m ? 'bg-[#ffb547] text-[#1a1206] shadow-[0_0_18px_rgba(255,181,71,0.35)]' : `${muted} hover:opacity-100`}`}>
          {m === 'challenge' ? <Sparkles size={14} /> : m === 'beat' ? <Swords size={14} /> : <RotateCcw size={14} />}{c.modes[m]}
        </button>
      ))}
    </div>
  );

  const sizes = mode !== 'practice' && (
    <div role="radiogroup" aria-label={c.sizePick} className="mx-auto mb-4 grid w-full max-w-md grid-cols-3 gap-2" data-fog-sizes>
      {FOG_MAP_SIZES.map((n) => (
        <button key={n} type="button" role="radio" aria-checked={size === n} onClick={() => showSize(n)}
          className={`rounded-2xl border px-2 py-2 text-center backdrop-blur transition ${size === n ? `border-[#ffb547] bg-[#ffb547]/15 ${ink}` : `${panel} ${muted} hover:border-[#ffb547]/50`}`}>
          <span className="block font-mono text-[17px] font-black tracking-[-0.03em]">{c.size(n)}</span>
          <span className="block break-keep text-[10.5px] font-bold">{c.mapSizeDesc[n]}</span>
        </button>
      ))}
    </div>
  );

  const rankingPanel = mode !== 'practice' && !inTower && (
    <section className={`rounded-[18px] border p-4 backdrop-blur ${panel}`}>
      <div className="flex items-center justify-between">
        <h3 className={`flex items-center gap-1.5 text-[13px] font-black ${ink}`}><Trophy size={15} className="text-[#ffb547]" />{c.ranking(board)}</h3>
        {user && <span className={`text-[11px] font-bold ${muted}`}>{me ? c.me(me.maps, me.rank, me.total) : c.meNone}</span>}
      </div>
      <div role="tablist" aria-label={c.rankPick} className={`mt-3 grid grid-cols-4 gap-1 rounded-full p-1 ${night ? 'bg-black/25' : 'bg-[#1d2a3a]/[.07]'}`} data-fog-boards>
        {FOG_RANK_BOARDS.map((n) => (
          <button key={n} type="button" role="tab" aria-selected={board === n} onClick={() => showBoard(n)}
            className={`min-h-9 rounded-full text-[12.5px] font-black tracking-[-0.02em] transition ${board === n ? 'bg-[#ffb547] text-[#1a1206]' : `${muted} hover:opacity-100`}`}>{c.rankBoard(n)}</button>
        ))}
      </div>
      {ranking === null ? <p className={`mt-3 text-xs ${muted}`}><Loader2 size={13} className="mr-1 inline animate-spin" /></p>
        : !ranking.length ? <p className={`mt-3 break-keep text-xs leading-5 ${muted}`}>{c.rankingEmpty}</p>
        : <ol className="mt-3 space-y-1">
          {ranking.map((r) => (
            <li key={`${r.rank}-${r.nickname}`} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] ${r.is_me ? 'bg-[#ffb547]/15 ring-1 ring-[#ffb547]/40' : ''}`}>
              <span className={`w-6 text-right font-mono text-[11px] font-black ${r.rank <= 3 ? amber : muted}`}>{r.rank}</span>
              {r.rank === 1 && <Crown size={13} className="shrink-0 text-[#ffb547]" />}
              <span className="min-w-0 flex-1">
                <span className={`block truncate font-bold ${ink}`}>{r.nickname}</span>
                {!!(r.n9 || r.n10) && <span className={`block truncate font-mono text-[10.5px] font-bold ${muted}`}>{FOG_MAP_SIZES.map((n) => [n, r[`n${n}`] ?? 0]).filter(([, k]) => k).map(([n, k]) => `${n}×${n} ${k}`).join(' · ')}</span>}
              </span>
              <span className={`font-mono text-[12px] font-black ${ink}`}>{c.maps(r.maps)}</span>
              {!r.is_me && r.map && (
                <button type="button" disabled={r.tried || !user || starting} onClick={() => startMap(r.map!)}
                  className={`shrink-0 rounded-md px-2 py-1 text-[10.5px] font-black transition disabled:opacity-35 ${night ? 'bg-white/10 text-white/80 hover:bg-[#ffb547] hover:text-[#1a1206]' : 'bg-[#1d2a3a]/8 text-[#1d2a3a]/80 hover:bg-[#ffb547]'}`}>
                  {r.tried ? c.beatTried : c.beatGo}
                </button>
              )}
            </li>
          ))}
        </ol>}
      <p className={`mt-3 text-[10.5px] ${muted}`}>{c.penalty} · {c.clockNote}</p>
    </section>
  );

  const tips = (
    <section className={`rounded-[18px] border p-4 backdrop-blur ${panel}`}>
      <h3 className={`text-[13px] font-black ${ink}`}>{c.tipsTitle}</h3>
      <ul className="mt-2 space-y-1.5">
        {c.tips.map((t) => <li key={t} className={`flex gap-2 break-keep text-[12.5px] leading-5 ${muted}`}><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[#ffb547]" />{t}</li>)}
      </ul>
    </section>
  );

  // ── screens ──
  let body: React.ReactNode;
  if (phase === 'loading') {
    body = <div className={`flex min-h-[60vh] flex-col items-center justify-center gap-3 ${muted}`}><Keeper size={84} /><p className="text-sm font-bold">{c.loading}</p></div>;
  } else if (phase === 'error') {
    body = <div className={`mx-auto flex min-h-[60vh] max-w-sm flex-col items-center justify-center gap-4 text-center ${ink}`}>
      <Keeper size={84} lit={false} />
      <p className="break-keep text-sm font-bold">{c.error}</p>
    </div>;
  } else if (phase === 'lobby') {
    const openCard = openRun && (
      <section className={`fog-rise rounded-[22px] border border-[#ffb547]/40 p-5 backdrop-blur ${panel} ${ink}`}>
        <p className={`text-[10px] font-black tracking-[0.18em] ${amber}`}>{openRun.kind === 'beat' ? c.openBeat(openRun.holder ?? '') : c.openNew}</p>
        <h2 className="mt-1 text-lg font-black tracking-[-0.03em]">{c.openTitle}</h2>
        <div className="mt-3 flex gap-2">
          <button type="button" onClick={resumeOpen} className={`${primary} flex-1`}><Play size={15} />{c.openResume}</button>
          <button type="button" onClick={dropOpen} className={ghost}><Flag size={14} />{c.openDrop}</button>
        </div>
        <p className={`mt-2 break-keep text-[11px] leading-5 ${muted}`}>{c.openNote}</p>
      </section>
    );
    const signIn = !user && (
      <section className={`fog-rise flex flex-col items-center gap-3 rounded-[22px] border p-6 text-center backdrop-blur ${panel} ${ink}`}>
        <Keeper size={84} />
        <h2 className="text-lg font-black tracking-[-0.03em]">{c.signInTitle}</h2>
        <p className={`break-keep text-[13px] leading-6 ${muted}`}>{c.signInLead}</p>
        <AuthButton full source="fog_slither" />
        <button type="button" onClick={() => setMode('practice')} className={`text-sm font-black underline-offset-4 hover:underline ${amber}`}>{c.tryPractice} →</button>
      </section>
    );
    const link = linked && fogMapSize(linked.n) === size ? linked : null;
    const rows = (maps ?? []).filter((m) => m.id !== link?.id);
    const mapRow = (m: FogMapRow) => (
      <MapRow key={m.id} m={m} c={c} night={night} signedIn={!!user} busy={starting} focus={m.id === focusMap} onGo={() => startMap(m.id)} onFocus={() => setFocusMap(m.id === focusMap ? null : m.id)} />
    );
    const main = mode === 'challenge' ? (
      <section className={`fog-rise relative overflow-hidden rounded-[22px] border p-6 backdrop-blur ${panel} ${ink}`}>
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-[radial-gradient(circle,rgba(255,181,71,0.28),transparent_70%)]" />
        <div className="relative flex items-start gap-4">
          <Keeper size={76} className="shrink-0" />
          <div className="min-w-0">
            <p className={`text-[10px] font-black tracking-[0.2em] ${amber}`}>{c.newKicker(size)}</p>
            <h2 className="mt-1 text-2xl font-black tracking-[-0.04em]">{c.newTitle}</h2>
            <p className={`mt-2 break-keep text-[13px] leading-6 ${muted}`}>{c.newLead}</p>
          </div>
        </div>
        {user && <button type="button" disabled={starting} onClick={() => startMap()} className={`${primary} relative mt-5 w-full py-3.5 text-[15px]`}>
          {starting ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}{c.newStart}</button>}
        <p className={`relative mt-3 break-keep text-[11px] leading-5 ${muted}`}>{c.fairNote}</p>
      </section>
    ) : (
      <section className={`fog-rise rounded-[22px] border p-5 backdrop-blur ${panel} ${ink}`}>
        <h2 className="flex items-center gap-2 text-lg font-black tracking-[-0.03em]"><Swords size={18} className="text-[#ffb547]" />{c.beatTitle}</h2>
        <p className={`mt-1 break-keep text-[12.5px] leading-5 ${muted}`}>{c.beatLead}</p>
        {link && <ul className="mt-4">{mapRow(link)}</ul>}
        {maps === null ? <p className={`mt-4 text-xs ${muted}`}><Loader2 size={13} className="mr-1 inline animate-spin" /></p>
          : !maps.length ? <div className={`mt-4 rounded-xl border border-dashed p-6 text-center ${night ? 'border-white/15' : 'border-[#1d2a3a]/15'}`}>
            <p className={`break-keep text-xs leading-5 ${muted}`}>{c.beatEmpty}</p>
            <button type="button" onClick={() => setMode('challenge')} className={`${primary} mt-3 px-5 py-2 text-[12.5px]`}><Sparkles size={14} />{c.modes.challenge}</button>
          </div>
          : <SlideList name="fog_slither" order={rows.map((m) => m.id).join()} className={`${link ? 'mt-2' : 'mt-4'} space-y-2`}>{rows.map(mapRow)}</SlideList>}
        {user && <MyMapsFold game="fog_slither" size={size} stamp={listTick} className="mt-4" listClassName="space-y-2" row={mapRow} />}
      </section>
    );
    body = <div className="relative mx-auto w-full max-w-[1060px]">
      {tabs}
      {sizes}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">{openCard}{signIn}{main}</div>
        {user && <PuzzleLobbyAd mobile={mode === 'challenge'} tone={night ? 'dark' : 'light'} />}
        <aside className="space-y-4">{rankingPanel}{tips}</aside>
      </div>
    </div>;
  } else if (phase === 'pick') {
    body = <div className="mx-auto max-w-3xl px-1">
      {tabs}
      <div className={`fog-rise flex items-center gap-3 ${ink}`}>
        <Keeper size={60} />
        <div><h2 className="text-xl font-black tracking-[-0.03em]">{c.pickTitle}</h2><p className={`break-keep text-[13px] ${muted}`}>{c.pickLead}</p></div>
      </div>
      {savedRun && <button type="button" onClick={resumePractice} className={`${primary} mt-4 w-full`}><RotateCcw size={15} />{c.resume}</button>}
      <ul className="mt-4 grid gap-3 sm:grid-cols-3">
        {FOG_SIZES.map((s, i) => (
          <li key={s} className="fog-rise" style={{ animationDelay: `${80 + i * 70}ms` }}>
            <button type="button" onClick={() => startPractice(s)} className={`group flex w-full flex-col items-start gap-1 rounded-[20px] border p-4 text-left backdrop-blur transition hover:-translate-y-0.5 hover:border-[#ffb547]/60 ${panel} ${ink}`}>
              <span className="flex w-full items-center justify-between">
                <span className="font-mono text-2xl font-black tracking-[-0.04em]">{c.size(s)}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${night ? 'bg-[#ffb547]/15 text-[#ffb547]' : 'bg-[#ffb547]/25 text-[#9a4f05]'}`}>{c.levels[s === 5 ? 'easy' : s === 7 ? 'normal' : 'hard']}</span>
              </span>
              <span className={`break-keep text-[12.5px] ${muted}`}>{c.sizeDesc[s]}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-6">{tips}</div>
    </div>;
  } else if (view) {
    const lamps = Array.from({ length: view.maxLives }, (_, i) => i < view.lives);
    const windLeft = view.maxHints - view.hints;
    const score = elapsed + FOG_MISTAKE_MS * view.mistakes + FOG_HINT_MS * view.hints;
    const label = tower ? (en ? `Puzzle Tower · ${tower.floor}F` : `퍼즐의 탑 · ${tower.floor}층`)
      : view.mode === 'practice' ? `${c.practice} · ${c.levels[view.level]}` : view.kind === 'beat' ? c.beatPlaying(view.holder ?? '') : c.newPlaying;
    body = <div className="mx-auto grid w-full max-w-[1100px] gap-4 lg:grid-cols-[minmax(0,620px)_320px] lg:justify-center">
      <div className="min-w-0">
        {/* status: lamps · mode · clock */}
        <div className={`mb-2.5 flex items-center justify-between gap-2 ${ink}`}>
          <div className="flex items-center gap-0.5" aria-label={`${c.lives} ${view.lives}/${view.maxLives}`}>
            {lamps.map((on, i) => <Lamp key={`${i}-${on}`} out={!on} size={24} className={!on && i === lampOut ? 'fog-lamp-out' : ''} />)}
          </div>
          <div className="min-w-0 text-center">
            <p className={`truncate text-[11px] font-black tracking-[0.06em] ${amber}`}>{label}</p>
            <p className={`text-[10.5px] font-bold ${muted}`}>{c.size(view.n)} · {en ? `${fogLeft} in fog` : `안개 ${fogLeft}칸`}</p>
          </div>
          {/* a tower run counts down its own limit (limitMs); other runs count up */}
          <div className={`min-w-[72px] rounded-xl border px-2.5 py-1.5 text-center font-mono text-[15px] font-black tabular-nums ${chip}`}>{fmtClock(inTower && view.limitMs !== null ? Math.max(0, view.limitMs - elapsed) : elapsed)}</div>
        </div>
        {view.kind === 'beat' && view.limitMs !== null && !over && (
          <div className={`mb-2.5 overflow-hidden rounded-full border ${chip}`} aria-label={`${c.target} ${fmtClock(view.limitMs)}`}>
            <div className="relative h-6">
              <div className="absolute inset-y-0 left-0 bg-[linear-gradient(90deg,rgba(255,181,71,0.35),rgba(255,181,71,0.65))] transition-[width] duration-700" style={{ width: `${Math.min(100, (score / view.limitMs) * 100)}%` }} />
              <p className={`relative flex h-full items-center justify-between px-3 font-mono text-[11px] font-black tabular-nums ${ink}`}>
                <span>{fmtClock(score)}</span><span className={amber}>{c.target} {fmtClock(view.limitMs)}</span>
              </p>
            </div>
          </div>
        )}

        <div key={shake} className={shake ? 'fog-shake' : ''}>
          <div className="relative">
            <FogBoard
              n={view.n} shown={shown} known={known} pending={pending} pencil={pencil} scars={scars} tool={tool} look={look} safeTap={safeTap} candidates={cands} onCandidates={setCands}
              readOnly={over || towerOver} origin={origin} flash={flash} celebrate={cleared} failed={failed} answer={inTower ? null : view.answer} motion={motion}
              onCommit={commit} onPencil={onPencil} onWind={onWind} onTap={unlockFogAudio}
            />
            {/* a tower floor: the tower draws its own result (no again, no other size) */}
            {over && !inTower && <ResultCard view={view} c={c} night={night} />}
            {toast && <p className="pointer-events-none absolute inset-x-0 top-3 mx-auto w-fit max-w-[90%] rounded-full bg-black/75 px-4 py-2 text-center text-[12.5px] font-bold text-white shadow-lg">{toast}</p>}
            {tool === 'wind' && !over && <p className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-[#0b1426]/85 px-4 py-2 text-[12.5px] font-bold text-[#cfe0f5]"><Wind size={13} className="mr-1 inline" />{c.windPick}</p>}
          </div>
        </div>

        {/* under the board, with the card: the result's ad, then its buttons (owner, 12/20) */}
        {over && !inTower && <ResultBelow {...{ view, c, night, share, copied,
          again: () => startPractice(view.n as FogSize), pick: toLobby,
          newMap: () => { setMode('challenge'); setPhase('lobby'); void startMap(); }, toBeat: () => { setMode('beat'); setPhase('lobby'); setListTick((k) => k + 1); } }} />}
        {/* 두 번 눌러 확정: the candidates settle from here too (a drag only marks them) */}
        {safeTap && !over && !towerOver && tool !== 'wind' && <FogConfirmBar count={cands.length} mark={tool === 'cross' ? 'cross' : 'line'} dawn={!night}
          label={tool === 'cross' ? c.confirmCross : c.confirmLine} cancel={c.confirmCancel} hint={c.confirmHint} onCancel={() => setCands([])}
          onConfirm={() => { const list = cands; setCands([]); commit(list.map((e) => [e, tool === 'cross' ? 0 : 1])); }} />}
        {/* tools */}
        {!over && !towerOver && <div className="mt-3 flex gap-1.5">
          <button type="button" onClick={() => setTool('lamp')} className={`${toolBtn(tool === 'lamp')} ${toolOnDawn(tool === 'lamp')}`} aria-pressed={tool === 'lamp'}>
            <span className="flex h-5 items-center"><span className="block h-[3px] w-6 rounded-full bg-current shadow-[0_0_8px_currentColor]" /></span>
            <span className="text-[12px] font-black">{c.lamp}</span><span className="text-[9.5px] font-bold opacity-60">{c.lampHint}</span>
          </button>
          <button type="button" onClick={() => setTool('cross')} className={`${toolBtn(tool === 'cross')} ${toolOnDawn(tool === 'cross')}`} aria-pressed={tool === 'cross'}>
            <X size={20} strokeWidth={3} /><span className="text-[12px] font-black">{c.cross}</span><span className="text-[9.5px] font-bold opacity-60">{c.crossHint}</span>
          </button>
          <button type="button" onClick={() => setTool('pencil')} className={`${toolBtn(tool === 'pencil')} ${toolOnDawn(tool === 'pencil')}`} aria-pressed={tool === 'pencil'}>
            <Pencil size={18} /><span className="text-[12px] font-black">{c.pencil}</span><span className="text-[9.5px] font-bold opacity-60">{c.pencilHint}</span>
          </button>
          {!inTower && <button type="button" disabled={windLeft <= 0} onClick={() => setTool(tool === 'wind' ? 'lamp' : 'wind')} className={`${toolBtn(tool === 'wind')} ${toolOnDawn(tool === 'wind')} disabled:opacity-35`} aria-pressed={tool === 'wind'}>
            <Wind size={18} /><span className="text-[12px] font-black">{c.wind} {windLeft}</span><span className="text-[9.5px] font-bold opacity-60">{c.windHint}</span>
          </button>}
        </div>}
        {!over && !towerOver && <div className={`mt-2 flex items-center justify-between gap-2 text-[11.5px] font-bold ${muted}`}>
          <button type="button" onClick={() => { const on = !safeTap; setSafeTap(on); try { localStorage.setItem(SAFE_KEY, on ? '1' : '0'); } catch { /* optional */ } }} className="flex items-center gap-1.5">
            <Hand size={13} />{c.safeTap} <span className={safeTap ? amber : ''}>{safeTap ? c.safeTapOn : c.safeTapOff}</span>
          </button>
          <button type="button" onClick={giveUp} className={`text-right ${confirmGiveUp ? 'text-[#ef7a6a]' : ''}`}>
            {/* in the tower giving up ends the floor and shows no answer */}
            {inTower ? (confirmGiveUp ? (en ? 'Tap again: this floor fails' : '한 번 더 누르면 이 층은 실패') : (en ? 'Give up this floor' : '이 층 포기하기'))
              : view.mode === 'practice' ? (confirmGiveUp ? c.giveUpSure : c.giveUp) : (confirmGiveUp ? c.giveUpMapSure : c.giveUpMap)}
          </button>
        </div>}
        {!over && view.mode === 'map' && <p className={`mt-1 text-[10.5px] font-bold ${muted}`}>{c.penalty} · {c.clockNote}</p>}
      </div>
      <PlayAreaAd grid tone={night ? 'dark' : 'light'} />
      <aside className="space-y-4">
        {rankingPanel}
        {tips}
      </aside>
    </div>;
  }

  return (
    <div className={`relative min-h-screen overflow-hidden ${ink}`} style={{ ['--accent' as string]: FOG_ACCENT }}>
      <FogSky look={look} sunrise={cleared} />
      <div className="relative z-10">
        {header}
        <main className="relative px-3 py-4 sm:px-5 sm:py-6">{body}</main>
        {phase !== 'play' && toast && <p className="pointer-events-none fixed inset-x-0 bottom-6 z-50 mx-auto w-fit max-w-[90%] rounded-full bg-black/80 px-4 py-2 text-center text-[12.5px] font-bold text-white shadow-lg">{toast}</p>}
      </div>
    </div>
  );
}

/** One map in the 맵 뺏기 list: holder, record, tries; its record history folds out. */
function MapRow({ m, c, night, signedIn, busy, focus, onGo, onFocus }: {
  m: FogMapRow; c: FogCopy; night: boolean; signedIn: boolean; busy: boolean; focus: boolean; onGo: () => void; onFocus: () => void;
}) {
  const [hist, setHist] = useState<FogHistoryRow[] | null>(null);
  useEffect(() => {
    if (!focus || hist) return;
    let live = true;
    void fogMapHistory(m.id).then((h) => { if (live) setHist(h ?? []); });
    return () => { live = false; };
  }, [focus]); // eslint-disable-line react-hooks/exhaustive-deps
  const muted = night ? 'text-white/50' : 'text-[#1d2a3a]/55';
  return (
    <li data-map={m.id} className={`overflow-hidden rounded-2xl border transition-colors ${focus ? 'border-[#ffb547]/50' : night ? 'border-white/10' : 'border-[#1d2a3a]/10'} ${night ? 'bg-white/[0.03]' : 'bg-white/60'}`}>
      <div className="flex items-center gap-3 px-3 py-2.5">
        <MapSeal id={m.id} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 truncate text-[13.5px] font-black">{m.mine && <Crown size={13} className="shrink-0 text-[#ffb547]" />}{m.holder}<span className={`font-mono text-[12.5px] ${night ? 'text-[#ffb547]' : 'text-[#9a4f05]'}`}>{fmtClock(m.holder_ms)}</span></p>
          <p className={`truncate text-[11px] font-bold ${muted}`}>{c.mapLine(m.attempts, m.takeovers)} · {c.first(m.first_name)}</p>
        </div>
        <button type="button" onClick={onFocus} aria-label={c.history} aria-expanded={focus} className={`shrink-0 rounded-md p-1.5 ${muted} hover:opacity-100`}><History size={15} /></button>
        <button type="button" disabled={m.tried || m.mine || !signedIn || busy} onClick={onGo}
          className="shrink-0 rounded-full bg-[#ffb547] px-3.5 py-1.5 text-[12px] font-black text-[#1a1206] transition hover:brightness-105 disabled:bg-transparent disabled:text-current disabled:opacity-45 disabled:ring-1 disabled:ring-white/25">
          {m.mine ? c.beatMine : m.tried ? c.beatTried : c.beatGo}
        </button>
      </div>
      {focus && (
        <div className={`border-t px-3 py-2.5 ${night ? 'border-white/10' : 'border-[#1d2a3a]/10'}`}>
          <p className={`mb-1.5 flex items-center gap-1 text-[10px] font-black uppercase tracking-wider ${muted}`}><ChevronDown size={12} />{c.history}</p>
          {hist === null ? <Loader2 size={13} className={`animate-spin ${muted}`} />
            : !hist.length ? <p className={`text-[11.5px] ${muted}`}>{c.historyEmpty}</p>
            : <ol className="space-y-1">{hist.map((h) => (
              <li key={h.nth} className={`flex items-center gap-2 text-[12px] ${h.is_me ? 'font-black' : 'font-bold'}`}>
                <span className={`w-5 text-right font-mono text-[10.5px] ${muted}`}>{h.nth}</span>
                <span className={`rounded px-1.5 py-px text-[9.5px] font-black ${h.took ? (night ? 'bg-[#ffb547]/20 text-[#ffb547]' : 'bg-[#ffb547]/25 text-[#9a4f05]') : night ? 'bg-white/10' : 'bg-[#1d2a3a]/8'}`}>{h.kind === 'new' ? c.historyNew : h.took ? c.historyBeat : c.historyClear}</span>
                <span className="min-w-0 flex-1 truncate">{h.nickname}</span>
                <span className="font-mono">{fmtClock(h.ms)}</span>
              </li>
            ))}</ol>}
          {!m.tried && !m.mine && signedIn && <button type="button" disabled={busy} onClick={onGo} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#ffb547] py-2 text-[12.5px] font-black text-[#1a1206]"><Swords size={14} />{c.beatStart(fmtClock(m.holder_ms))}</button>}
        </div>
      )}
    </li>
  );
}

/** A small mark per map, drawn from its id (no board in it): a ring of lamps around a stone. */
function MapSeal({ id }: { id: string }) {
  const h = Array.from(id).reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const lit = Array.from({ length: 8 }, (_, i) => ((h >> i) & 1) === 1);
  return (
    <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden className="shrink-0">
      <circle cx="20" cy="20" r="19" fill="#0e1b2d" stroke="#2a3d58" />
      {lit.map((on, i) => {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        return <circle key={i} cx={20 + Math.cos(a) * 13} cy={20 + Math.sin(a) * 13} r={on ? 2.6 : 1.6} fill={on ? '#ffcf7a' : '#4a5a74'} />;
      })}
      <circle cx="20" cy="20" r="6.5" fill="#15181e" stroke="#3a4250" />
      <circle cx="18" cy="18" r="2" fill="rgba(255,255,255,0.18)" />
    </svg>
  );
}

/** The result shows a beat after the end (the clear's light-up plays first); the card on the board and the ad and
 *  buttons under it (ResultBelow) mount together, so they come up together. */
function useShowAfter(ms: number) {
  const [show, setShow] = useState(false);
  useEffect(() => { const t = window.setTimeout(() => setShow(true), ms); return () => window.clearTimeout(t); }, [ms]);
  return show;
}
const resultDelay = (view: FogView) => (view.result === 'clear' ? 2300 : 1300);

/** The result on the board's bottom edge: headline and numbers (its buttons are under the board, ResultBelow). */
function ResultCard({ view, c, night }: { view: FogView; c: FogCopy; night: boolean }) {
  const clear = view.result === 'clear';
  const show = useShowAfter(resultDelay(view));
  if (!show) return null;
  const o = view.outcome;
  const map = view.mode === 'map';
  const won = !!o?.won;
  let title: string, lead: string;
  if (!map) { title = clear ? c.clearTitle : view.ended === 'giveup' ? c.giveUpTitle : c.failTitle; lead = clear ? c.clearLead : c.failPractice; }
  else if (clear && won) { title = view.kind === 'beat' ? c.tookTitle : c.claimTitle; lead = view.kind === 'beat' ? c.tookLead(o?.rival ?? null) : c.claimLead; }
  else if (clear) { title = c.clearNoTake; lead = c.clearNoTakeLead(o?.holder ?? null, o?.holderMs ? fmtClock(o.holderMs) : null); }
  else if (view.ended === 'slow') { title = c.slowTitle; lead = c.slowLead(view.holder, fmtClock(view.limitMs ?? 0)); }
  else if (view.ended === 'giveup') { title = c.giveUpTitle; lead = c.giveUpLead; }
  else { title = c.failTitle; lead = c.failMap; }
  const card = night ? 'bg-[#0b1426]/88 text-[#e6ecf5] ring-white/15' : 'bg-white/90 text-[#1d2a3a] ring-[#1d2a3a]/10';
  const sub = night ? 'text-white/60' : 'text-[#1d2a3a]/60';
  return (
    <div className="fog-rise absolute inset-x-3 bottom-3 rounded-[22px] p-4 shadow-[0_20px_60px_rgba(0,0,0,0.45)] ring-1 backdrop-blur-md sm:inset-x-8 sm:p-5">
      <div className={`absolute inset-0 -z-10 rounded-[22px] ${card}`} />
      <div className={`flex items-start gap-3 ${night ? 'text-[#e6ecf5]' : 'text-[#1d2a3a]'}`}>
        <Keeper size={56} lit={clear} />
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1.5 text-[19px] font-black tracking-[-0.03em]">{won && <Crown size={19} className="text-[#ffb547]" />}{title}</h3>
          <p className={`break-keep text-[12.5px] leading-5 ${sub}`}>{lead}</p>
        </div>
        {map && o && o.maps > 0 && <span className="shrink-0 rounded-full bg-[#ffb547] px-2.5 py-1 text-[12px] font-black text-[#1a1206]">{c.myMaps(o.maps, o.rank)}</span>}
      </div>
      <dl className={`mt-3 grid grid-cols-4 gap-1.5 text-center ${night ? 'text-[#e6ecf5]' : 'text-[#1d2a3a]'}`}>
        {[[c.time, fmtClock(view.ms)], [c.mistakes, String(view.mistakes)], [c.hints, String(view.hints)], [c.score, clear && view.scoreMs !== null ? fmtClock(view.scoreMs) : '—']].map(([k, v]) => (
          <div key={k} className={`rounded-xl px-1 py-2 ${night ? 'bg-white/[0.06]' : 'bg-[#1d2a3a]/[0.05]'}`}><dt className={`text-[10px] font-bold ${sub}`}>{k}</dt><dd className="font-mono text-[15px] font-black">{v}</dd></div>
        ))}
      </dl>
    </div>
  );
}

/** Under the board when a run ends: the result's medium ad in 다시 하기's place, the buttons under it (owner, 12/20). */
function ResultBelow({ view, c, night, share, copied, again, pick, newMap, toBeat }: {
  view: FogView; c: FogCopy; night: boolean; share: () => void; copied: boolean;
  again: () => void; pick: () => void; newMap: () => void; toBeat: () => void;
}) {
  const clear = view.result === 'clear';
  const map = view.mode === 'map';
  const show = useShowAfter(resultDelay(view));
  if (!show) return null;
  const ring = night ? 'ring-white/20' : 'ring-[#1d2a3a]/15';
  return (
    <div className="fog-rise mt-1">
      <ResultAd placement="puzzle" tone={night ? 'dark' : 'light'} />
      <div className={`flex flex-wrap gap-2 ${night ? 'text-[#e6ecf5]' : 'text-[#1d2a3a]'}`}>
        {map ? <>
          {clear && <button type="button" onClick={share} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#ffb547] py-2.5 text-[13px] font-black text-[#1a1206]">{copied ? <Check size={15} /> : <Copy size={14} />}{copied ? c.copied : c.share}</button>}
          <button type="button" onClick={newMap} className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-black ${clear ? `ring-1 ${ring}` : 'bg-[#ffb547] text-[#1a1206]'}`}><Sparkles size={14} />{c.newAgain}</button>
          <button type="button" onClick={toBeat} className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-black ring-1 ${ring}`}><Swords size={14} />{c.toBeat}</button>
        </> : <>
          <button type="button" onClick={again} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#ffb547] py-2.5 text-[13px] font-black text-[#1a1206]"><RotateCcw size={14} />{c.again}</button>
          <button type="button" onClick={pick} className={`flex-1 rounded-full py-2.5 text-[13px] font-black ring-1 ${ring}`}>{c.otherSize}</button>
        </>}
      </div>
      {clear && !map && <GuestMapCard game="fog_slither" onStart={newMap} className="mt-4" />}
      <GuideNudge path="/fog-slither" className="mt-2" lost={view.result === 'fail'}
        clear={clear && !(view.kind === 'beat' && view.outcome?.won) ? { game: 'fog_slither', level: view.mode === 'map' && view.n > 8 ? `${view.level}${view.n}` : view.level, ms: view.ms } : null} />
      <GameReviews game="fog_slither" tone={night ? 'dark' : 'light'} className="mt-4" />
    </div>
  );
}
