"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft, Check, ChevronLeft, ChevronRight, Copy, Crown, Flag, Lightbulb, List, Loader2, Lock, Pause, Play, RotateCcw, Skull, Sparkles, Star, Swords, Target, Timer,
  TrendingDown, TrendingUp, Trophy, Undo2, Volume2, VolumeX, X,
} from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import GameMusic from '@/components/gameMusic';
import GameBackLink from '@/components/ui/GameBackLink';
import ResultAd from '@/components/ResultAd';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import PlayAreaAd from '@/components/PlayAreaAd';
import SideStickyAd from '@/components/SideStickyAd';
import { Stone } from '@/components/StoneAvatar';
import { checkNewIcons } from '@/components/IconUnlock';
import { useFocusPlay } from '@/components/focus/focusStore';
import { announceGameFinished } from '@/lib/gameFinished';
import { offerPush } from '@/lib/push/offer';
import { LEVELS, apply, firstCell, hint as bestMove, isSolved, replay as replayLog, stars as starsFor, type Level, type Move, type Step, type Vehicle } from '@/lib/parking';
import {
  countParkPlay, fmtClock, loadPractice, parkClaim, parkDrop, parkFinish, parkList, parkLobby, parkLot, parkNew, parkRanking, parkHells, parkStart, parkSteps,
  readStars, saveStars, whenLabel, type ParkFilter, type ParkLobby, type ParkLot, type ParkOutcome, type ParkRankRow, type ParkRun, type ParkHellRow, type PracticeSet,
  SOLO_PAGE, soloFinish, soloList, soloMe, soloRanking, soloStart, type SoloCell, type SoloOutcome, type SoloRankRow, type SoloStand,
} from '@/lib/parkingApi';
import { setSoundOn, sfx, soundOn, type Sfx } from '@/lib/parkingSound';
import ParkingBoard from './ParkingBoard';
import ParkingLobby, { levelTone, useCountdown } from './ParkingLobby';
import ParkingSolo from './ParkingSolo';
import { Hypercar, ParkDefs } from './VehicleArt';
import { PkIconStone } from './ParkingIcons';
import { Confetti, ExpiredNotice, LockStamp, HellIntro, StealBanner } from './ParkingFx';

const LEVEL_KEY = 'puzzlthink_parking_level';
const LOST_KEY = 'puzzlthink_parking_lost_seen';
const RANK_KEY = 'puzzlthink_parking_rank';
type Tab = 'lots' | 'solo' | 'practice';
const TAB_MODE: Record<Tab, string> = { lots: 'lots', solo: 'solo-challenge', practice: 'practice' };

/** What is in front of the player: a lot (with the server's run, or none for a guest), a 솔로 챌린지 board (a member's
 *  run on the server) or a practice board. */
type Source = { kind: 'lot'; lot: ParkLot; run: string | null; runKind: ParkRun['kind'] | null }
  | { kind: 'solo'; no: number; run: string | null; best: number | null; total: number }
  | { kind: 'practice'; level: Level; idx: number };
type Phase = 'idle' | 'loading' | 'play' | 'exiting' | 'done' | 'expired';
type Replay = { start: string; path: Move[]; at: number; playing: boolean; who: string; moves: number };

/** Boards after each move of a path (index 0 = the start). */
function framesOf(start: string, path: Move[]) {
  const out = [start];
  for (const m of path) out.push(apply(out[out.length - 1], m) ?? out[out.length - 1]);
  return out;
}

const readLs = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const writeLs = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* optional */ } };

export default function ParkingGame() {
  const t = useTranslations('Parking');
  const locale = useLocale();
  const en = locale === 'en';
  const params = useSearchParams();
  const { user, ready: authReady } = useAuth();
  const [motion, setMotion] = useState(true);
  const [sound, setSound] = useState(true);
  const [tab, setTab] = useState<Tab>(params.get('mode') === 'practice' || params.get('mode') === 'solo' ? 'practice' : params.get('mode') === 'solo-challenge' ? 'solo' : 'lots');
  // the lobby
  const [lobby, setLobby] = useState<ParkLobby | null>(null);
  const [filter, setFilter] = useState<ParkFilter>('all');
  const [lots, setLots] = useState<ParkLot[] | null>(null);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const [skew, setSkew] = useState(0);
  const [lostSeen, setLostSeen] = useState<string>('');
  const [prevRank, setPrevRank] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  // the lot in play
  const [source, setSource] = useState<Source | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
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
  const [hells, setHells] = useState<ParkHellRow[] | null>(null);
  const [replay, setReplay] = useState<Replay | null>(null);
  // 솔로 챌린지
  const [soloStand, setSoloStand] = useState<SoloStand | null>(null);
  const [soloCells, setSoloCells] = useState<SoloCell[] | null>(null);
  const [soloOffset, setSoloOffset] = useState<number | null>(null);
  const [soloTotal, setSoloTotal] = useState(0);
  const [soloRank, setSoloRank] = useState<SoloRankRow[] | null>(null);
  const [soloOut, setSoloOut] = useState<SoloOutcome | null>(null);
  const soloFinishing = useRef<Promise<SoloOutcome | null> | null>(null);
  const [intro, setIntro] = useState<{ lot: ParkLot; go: () => void } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const steps = useRef<Step[]>([]);
  const t0 = useRef(0);
  const finishing = useRef<Promise<ParkOutcome | null> | null>(null);
  const lostRang = useRef(false);

  const moves = history.length;
  const playing = phase === 'play' && !replay;
  const inPlay = source !== null && phase !== 'idle';
  useFocusPlay(playing && moves > 0, false);

  useEffect(() => {
    setMotion(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches); // eslint-disable-line react-hooks/set-state-in-effect
    setSound(soundOn());
    setStars(readStars());
    setLostSeen(readLs(LOST_KEY) ?? '');
    const r = Number(readLs(RANK_KEY));
    setPrevRank(Number.isFinite(r) && r > 0 ? r : null);
    const lv = readLs(LEVEL_KEY);
    if (lv && (LEVELS as readonly string[]).includes(lv)) setLevel(lv as Level);
  }, []);

  const play = useCallback((k: Sfx) => { if (sound) sfx(k); else if (k !== 'tick') { try { navigator.vibrate?.(k === 'grab' || k === 'drop' ? 5 : 12); } catch { /* optional */ } } }, [sound]);
  const showToast = useCallback((text: string) => { setToast(text); window.setTimeout(() => setToast((x) => (x === text ? null : x)), 2800); }, []);
  const errText = useCallback((e: string) => (e.includes('pool_empty') ? t('poolEmpty') : e.includes('rate') ? t('rate') : e.includes('held') ? t('heldByOther')
    : e.includes('sign_in') ? t('signInLead') : e === 'network' || e === 'offline' ? t('offline') : t('error')), [t]);

  // ── the lobby: standing, new lots left today, my claim, lost lots, and the list ──
  const loadLobby = useCallback(async () => {
    const r = await parkLobby();
    if (r.data) { setLobby(r.data); setSkew(new Date(r.data.now).getTime() - Date.now()); }
  }, []);
  const loadList = useCallback(async (f: ParkFilter, more = false) => {
    if (!more) setLots(null);
    const r = await parkList(f, null, 60, more ? lots?.length ?? 0 : 0);
    if (r.data) { setTotal(r.data.total); setLots((old) => (more && old ? [...old, ...r.data!.lots] : r.data!.lots)); }
    else if (!more) setLots([]);
  }, [lots?.length]);
  useEffect(() => {
    if (!authReady || tab !== 'lots') return;
    const id = window.setTimeout(() => { void loadLobby(); }, 0);
    return () => window.clearTimeout(id);
  }, [authReady, tab, user?.id, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!authReady || tab !== 'lots') return;
    const id = window.setTimeout(() => { void loadList(filter); }, 0);
    return () => window.clearTimeout(id);
  }, [authReady, tab, filter, user?.id, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    let live = true;
    void parkRanking(10).then((r) => { if (live) setRanking(r.data ?? []); });
    void parkHells(8).then((r) => { if (live) setHells(r.data ?? []); });
    return () => { live = false; };
  }, [user?.id, tick]);

  // 솔로 챌린지: my record, the page of the list (first the page with my next board), the ranking
  useEffect(() => {
    if (!authReady || tab !== 'solo') return;
    let live = true;
    void (async () => {
      const me = user ? (await soloMe()).data ?? null : null;
      if (!live) return;
      setSoloStand(me);
      const off = soloOffset ?? (me?.next ? Math.floor((me.next - 1) / SOLO_PAGE) * SOLO_PAGE : 0);
      if (soloOffset === null) setSoloOffset(off);
      const r = await soloList(off);
      if (!live) return;
      if (r.data) { setSoloCells(r.data.boards); setSoloTotal(r.data.total); } else setSoloCells([]);
    })();
    void soloRanking(10).then((r) => { if (live) setSoloRank(r.data ?? []); });
    return () => { live = false; };
  }, [authReady, tab, user?.id, tick, soloOffset]); // eslint-disable-line react-hooks/exhaustive-deps
  const soloPage = (off: number) => { setSoloCells(null); setSoloOffset(Math.max(0, off)); };

  const lostNew = useMemo(() => (lobby?.lost ?? []).filter((l) => !lostSeen || l.at > lostSeen), [lobby?.lost, lostSeen]);
  useEffect(() => {
    if (lostNew.length && !lostRang.current && !inPlay) { lostRang.current = true; play('lost'); }
  }, [lostNew.length, inPlay, play]);
  const seeLost = () => { const now = new Date().toISOString(); setLostSeen(now); writeLs(LOST_KEY, now); };

  // ── putting a board in front of the player ──
  const lay = useCallback((b: string, fewest: number) => {
    setStart(b); setBoard(b); setMin(fewest); setHistory([]); setHintMove(null); setHints(0); setOutcome(null); setSoloOut(null); setReplay(null); setConfirmRestart(false);
    steps.current = []; finishing.current = null; soloFinishing.current = null;
    t0.current = performance.now();
    setPhase('play');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);
  const enterRun = useCallback((r: ParkRun) => {
    setSkew(new Date(r.now).getTime() - Date.now());
    setSource({ kind: 'lot', lot: r.lot, run: r.run, runKind: r.kind });
    lay(r.lot.board, r.lot.min);
    countParkPlay();
  }, [lay]);
  const enterWithIntro = useCallback((r: ParkRun) => {
    if (r.kind === 'claim' && r.lot.hell) {
      play('hell');
      setIntro({ lot: r.lot, go: () => { setIntro(null); enterRun(r); } });
    } else enterRun(r);
  }, [enterRun, play]);

  const openLot = async (lot: ParkLot) => {
    if (!user) {                               // a guest plays it for fun: nothing is recorded
      setSource({ kind: 'lot', lot, run: null, runKind: null });
      lay(lot.board, lot.min);
      countParkPlay();
      return;
    }
    setPhase('loading');
    setSource({ kind: 'lot', lot, run: null, runKind: null });
    const r = !lot.holder && !lot.myClaim ? await parkClaim(lot.id) : await parkStart(lot.id);
    if (r.data && r.data.ok) { enterWithIntro(r.data); return; }
    if (r.data && !r.data.ok && r.data.why === 'claim_open') { showToast(t('claimOpen')); setPhase('idle'); setSource(null); return; }
    showToast(errText(r.error ?? 'error'));
    setPhase('idle'); setSource(null);
  };
  const openLotId = async (id: number) => {
    const r = await parkLot(id);
    if (r.data?.lot) void openLot(r.data.lot);
    else showToast(t('error'));
  };
  const newLot = async () => {
    if (!user) { showToast(t('signInLead')); return; }
    setBusy(true);
    const r = await parkNew();
    setBusy(false);
    if (!r.data) { showToast(errText(r.error ?? 'error')); return; }
    if (r.data.ok) { enterWithIntro(r.data); return; }
    if (r.data.why === 'sold_out') { showToast(t('soldOutToast')); setTick((k) => k + 1); return; }
    if (r.data.why === 'claim_open' && r.data.lot) { showToast(t('claimOpen')); void openLot(r.data.lot); }
  };

  /** 솔로 챌린지 board #no: a run on the server (members only). */
  const openSolo = async (no: number) => {
    if (!user) { showToast(t('soloSignIn')); return; }
    setPhase('loading');
    setSource({ kind: 'solo', no, run: null, best: null, total: soloTotal });
    const r = await soloStart(no);
    if (!r.data?.ok) { showToast(errText(r.error ?? 'error')); setPhase('idle'); setSource(null); return; }
    setSource({ kind: 'solo', no: r.data.no, run: r.data.run, best: r.data.best, total: r.data.total });
    lay(r.data.board, r.data.min);
    countParkPlay();
  };

  const openPractice = useCallback(async (lv: Level, idx?: number) => {
    setPhase('loading');
    const set = practiceSet ?? await loadPractice();
    setPracticeSet(set);
    const list = set[lv];
    const all = readStars();
    const pick = idx ?? Math.max(0, list.findIndex((_, i) => (all[`${lv}:${i}`] ?? 0) < 3));
    const i = Math.min(pick, list.length - 1);
    setLevel(lv);
    writeLs(LEVEL_KEY, lv);
    setSource({ kind: 'practice', level: lv, idx: i });
    lay(list[i].board, list[i].min);
    countParkPlay();
  }, [practiceSet, lay]);

  // a lot from the address (?lot=12), or the practice tab
  useEffect(() => {
    if (!authReady) return;
    const id = window.setTimeout(() => {
      const lotId = Number(params.get('lot'));
      if (tab === 'practice') void openPractice(level);
      else if (lotId > 0) void openLotId(lotId);
    }, 0);
    return () => window.clearTimeout(id);
  }, [authReady, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const toList = () => {
    const solo = source?.kind === 'solo' || (tab === 'solo' && !source);
    setSource(null); setPhase('idle'); setReplay(null); setOutcome(null); setSoloOut(null);
    if (solo) { if (tab !== 'solo') setTab('solo'); setTick((k) => k + 1); return; }
    if (tab !== 'lots') setTab('lots');
    setTick((k) => k + 1);
    try { const url = new URL(window.location.href); url.searchParams.delete('lot'); url.searchParams.delete('mode'); window.history.replaceState(window.history.state, '', url); } catch { /* optional */ }
  };
  const switchTab = (next: Tab) => {
    if (next === tab && !inPlay) return;
    setTab(next);
    if (next === 'practice') void openPractice(level);
    else if (next === 'solo') { setSource(null); setPhase('idle'); setReplay(null); setOutcome(null); setSoloOut(null); setTick((k) => k + 1); }
    else toList();
    try { const url = new URL(window.location.href); url.searchParams.set('mode', TAB_MODE[next]); url.searchParams.delete('lot'); window.history.replaceState(window.history.state, '', url); } catch { /* optional */ }
  };
  const drop = async () => {
    const r = await parkDrop();
    if (r.data?.ok) showToast(t('dropped'));
    setTick((k) => k + 1);
  };

  const stamp = () => Math.max(0, Math.round(performance.now() - t0.current));

  // ── the hypercar is out: drive it off, then the result (a member's run is settled by the server meanwhile) ──
  const solvedNow = useCallback((count: number) => {
    setPhase('exiting');
    const took = stamp();
    setLocalMs(took);
    play('exit');
    if (source?.kind === 'lot' && source.run) {
      const id = source.run;
      setSource({ ...source, run: null });
      finishing.current = parkFinish(id, steps.current).then((r) => r.data ?? (r.error ? { ok: false, why: r.error } as ParkOutcome : null));
    }
    if (source?.kind === 'solo' && source.run) {
      const id = source.run;
      setSource({ ...source, run: null });
      soloFinishing.current = soloFinish(id, steps.current).then((r) => r.data ?? (r.error ? { ok: false, why: r.error } as SoloOutcome : null));
    }
    if (source?.kind === 'practice') {
      saveStars(`${source.level}:${source.idx}`, hints ? 1 : starsFor(count, min));
      setStars(readStars());
    }
    window.setTimeout(async () => {
      const so = soloFinishing.current ? await soloFinishing.current : null;
      if (so) {
        setSoloOut(so);
        if (so.ok) {
          setSoloStand({ mins: so.mins, clears: so.clears, rank: so.rank, players: so.players, total: so.total, next: so.next });
          setSource((s) => (s && s.kind === 'solo' ? { ...s, best: so.best } : s));
          if (so.newMin) play('lock'); else if (so.improved) play('claim');
        }
      }
      const o = finishing.current ? await finishing.current : null;
      setOutcome(o);
      if (o && o.ok) {
        setSource((s) => (s && s.kind === 'lot' ? { ...s, lot: o.lot } : s));
        if (o.locked) play('lock'); else if (o.won && o.stolen) play('steal'); else if (o.won) play('claim'); else if (o.expired) play('expire');
        if (o.badges.length) { window.setTimeout(() => play('badge'), 1300); checkNewIcons(2200); }
        if (o.rank) writeLs(RANK_KEY, String(o.rank));
      }
      setPhase('done');
      announceGameFinished('win', 400);
      if (o?.ok && o.won && !o.locked) offerPush('map-taken', 400);
    }, motion ? 1250 : 200);
  }, [source, hints, min, motion, play]);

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
    play('undo');
  };
  const restart = () => {
    if (phase !== 'play' || !history.length) return;
    if (!confirmRestart && history.length > 3) { setConfirmRestart(true); return; }
    steps.current.push([-2, 0, stamp()]);
    setBoard(start);
    setHistory([]);
    setHintMove(null);
    setConfirmRestart(false);
    play('undo');
  };
  const askHint = () => {
    if (phase !== 'play' || source?.kind !== 'practice') return;
    const m = bestMove(board);
    if (!m) return;
    setHintMove(m);
    setHints((n) => n + 1);
  };
  const again = () => {
    if (!source) return;
    if (source.kind === 'practice') void openPractice(source.level, source.idx);
    else if (source.kind === 'solo') void openSolo(source.no);
    else void openLot(source.lot);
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

  // the claim's 30 minutes
  const claiming = source?.kind === 'lot' && source.runKind === 'claim' && (phase === 'play' || phase === 'loading');
  const claimLeft = useCountdown(claiming && source?.kind === 'lot' ? source.lot.expiresAt : null, skew, () => {
    setPhase((p) => (p === 'play' ? 'expired' : p));
    play('expire');
  });

  // ── replay (the owner's run once locked, or my own best) ──
  const openReplay = async (mine: boolean) => {
    if (source?.kind !== 'lot') return;
    const r = await parkSteps(source.lot.id, mine);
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
    if (!outcome || !outcome.ok || source?.kind !== 'lot') return;
    const mark = outcome.locked ? '🔒' : outcome.won ? '👑' : '🚗';
    const text = t('shareText', { id: source.lot.id, level: outcome.lot.hell ? t('hell') : t(`level.${source.lot.level}`), moves: outcome.moves, min: outcome.min, mark })
      + `\nhttps://puzzlthink.com${en ? '/en' : ''}/parking?lot=${source.lot.id}`;
    try { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { showToast(text); }
  };

  // my rank as last seen (the rank change shows once)
  const seenRank = lobby?.me?.rank ?? 0;
  useEffect(() => {
    if (seenRank && !inPlay) { const id = window.setTimeout(() => writeLs(RANK_KEY, String(seenRank)), 4000); return () => window.clearTimeout(id); }
  }, [seenRank, inPlay]);

  // ── drawing ──
  const muted = 'text-white/55';
  const ink = 'text-[#eef1f7]';
  const card = 'border-white/10 bg-[#0c0f18]/90';
  const chip = 'border-white/12 bg-white/[0.05]';
  const btn = `flex flex-1 items-center justify-center gap-1.5 rounded-2xl border py-3 text-[13px] font-black transition active:scale-[0.97] disabled:opacity-35 disabled:active:scale-100 ${chip}`;
  const accentBtn = 'flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-[13px] font-black text-[#04131a] transition active:scale-[0.97]';

  const shownBoard = replay ? frames[Math.min(replay.at, frames.length - 1)] ?? replay.start : board;
  const lot = source?.kind === 'lot' ? source.lot : null;
  const hell = !!lot?.hell;
  const hellTone = !!intro || (inPlay && hell);
  const vehicleLabel = (v: Vehicle) => (v.id === 'a' ? t('carRed') : v.len === 1 ? t('carScooter') : v.len === 3 ? t('carBig') : t('carCar')) + ' · ' + (v.horiz ? t('axisH') : t('axisV'));

  const header = (
    <header className="relative z-10 flex min-h-14 items-center justify-between gap-2 border-b border-white/10 bg-[#07080d]/75 px-3 py-2 backdrop-blur md:px-6">
      <div className="flex min-w-[17px] shrink-[1000] items-center gap-2.5 overflow-hidden">
        <GameBackLink href="/parking" className={`flex shrink-0 items-center gap-2 text-sm font-bold ${muted} hover:opacity-100`}><ArrowLeft size={17} /><span className="hidden sm:inline">PUZZLTHINK</span></GameBackLink>
        <span className="h-5 w-px shrink-0 bg-white/15" />
        <h1 className={`min-w-0 truncate text-[18px] font-black tracking-[-0.04em] ${ink}`}>
          <span className="mr-1.5 inline-flex h-6 w-6 translate-y-[-1px] items-center justify-center rounded-md bg-[linear-gradient(135deg,#ff4fd8,#3ee8ff)] align-middle text-[14px] font-black text-[#07080d]">P</span>{t('title')}
        </h1>
      </div>
      <div className="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <GameUpdates game="parking" /><BugReport dark />
        <GameMusic game="parking" playing={playing} timed={source?.kind === 'lot'} />
        <button type="button" aria-label={t(sound ? 'soundOff' : 'soundOn')} title={t(sound ? 'soundOff' : 'soundOn')} aria-pressed={sound}
          onClick={() => { const v = !sound; setSound(v); setSoundOn(v); if (v) sfx('grab'); }}
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${chip} ${muted}`}>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />}</button>
        <LanguageSwitcher compact dark />
      </div>
    </header>
  );

  const tabs = (
    <div className={`mb-3 grid grid-cols-3 gap-1 rounded-2xl border p-1 ${chip}`} role="tablist">
      {(['lots', 'solo', 'practice'] as Tab[]).map((m) => {
        const on = tab === m;
        return (
          <button key={m} type="button" role="tab" aria-selected={on} onClick={() => switchTab(m)}
            className={`flex min-w-0 items-center justify-center gap-1 rounded-xl px-1 py-2 text-[12.5px] font-black tracking-[-0.02em] transition ${on ? 'bg-[linear-gradient(90deg,#3ee8ff,#a98bff)] text-[#07080d] shadow-[0_6px_22px_rgba(62,232,255,0.25)]' : muted}`}>
            {m === 'lots' ? <Swords size={14} className="hidden shrink-0 min-[400px]:block" /> : m === 'solo' ? <Target size={14} className="hidden shrink-0 min-[400px]:block" /> : <Sparkles size={14} className="hidden shrink-0 min-[400px]:block" />}
            <span className="truncate">{t(m === 'lots' ? 'tabLots' : m === 'solo' ? 'tabSolo' : 'tabPractice')}</span>
          </button>
        );
      })}
    </div>
  );

  // my standing (with the rank change since I last looked)
  const meCard = user && lobby?.me ? (
    <div className={`flex items-center gap-3 rounded-[20px] border px-3.5 py-3 ${card}`}>
      <Trophy size={20} className="shrink-0 text-[#ffd23e]" />
      <div className="min-w-0 flex-1">
        <p className={`text-[10.5px] font-bold ${muted}`}>{t('myScore')}</p>
        <p className="flex items-baseline gap-2"><span className="font-mono text-[22px] font-black leading-7 text-white">{lobby.me.points}</span><span className={`text-[12px] font-bold ${muted}`}>{t('pt')} · {t('lotsN', { n: lobby.me.lots })}{lobby.me.locks ? ` · 🔒${lobby.me.locks}` : ''}</span></p>
      </div>
      <div className="text-right">
        <p key={lobby.me.rank} className="pk-rank-up font-mono text-[18px] font-black text-[#3ee8ff]">{t('rankN', { n: lobby.me.rank })}</p>
        {prevRank !== null && prevRank !== lobby.me.rank
          ? <p className={`flex items-center justify-end gap-0.5 text-[10.5px] font-black ${prevRank > lobby.me.rank ? 'text-[#7bff9e]' : 'text-[#ff5c7a]'}`}>{prevRank > lobby.me.rank ? <TrendingUp size={11} /> : <TrendingDown size={11} />}{t('rankFrom', { n: prevRank })}</p>
          : <p className={`text-[10.5px] font-bold ${muted}`}>{t('ofN', { n: lobby.players })}</p>}
      </div>
    </div>
  ) : null;

  const signIn = authReady && !user && (
    <div className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${card}`}>
      <Swords size={18} className="shrink-0 text-[#ff4fd8]" />
      <p className={`min-w-0 flex-1 text-[12px] font-bold leading-5 ${ink}`}>{t('signInLead')}</p>
      <AuthButton source="parking" />
    </div>
  );

  // the strip over the lot: which lot, my count, the owner, the fewest (and the claim's clock)
  const tone = lot ? levelTone(lot.level) : null;
  const strip = (
    <div className="mb-2.5">
      <div className="flex items-center gap-2">
        {(source?.kind === 'lot' || source?.kind === 'solo') && <button type="button" onClick={toList} className={`flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-black ${chip} ${muted}`}><List size={13} />{t('backToList')}</button>}
        <p className="min-w-0 truncate text-[12px] font-black tracking-[-0.01em]" style={{ color: tone?.c ?? '#3ee8ff' }}>
          {source?.kind === 'practice' ? `${t('practice')} · ${t(`level.${source.level}`)} · #${source.idx + 1}`
            : source?.kind === 'solo' ? <span className="text-[#7bff9e]"><Target size={12} className="mr-1 inline" />{t('soloStrip', { no: source.no })}</span>
            : lot ? <>{hell && <Skull size={12} className="mr-1 inline" />}#{lot.id} · {hell ? t('hellTitle') : t(`level.${lot.level}`)} · {t('ptN', { n: lot.points })}</> : ''}
        </p>
      </div>
      <div className="mt-1.5 flex gap-1.5">
        <div className={`w-[78px] shrink-0 rounded-2xl border px-3 py-2 ${chip}`}>
          <p className={`text-[10.5px] font-bold ${muted}`}>{t('myMoves')}</p>
          <p key={moves} className={`pk-bump font-mono text-[22px] font-black leading-6 tabular-nums ${ink}`}>{replay ? replay.at : moves}</p>
        </div>
        {lot && (claiming ? (
          <div className={`min-w-0 flex-[1.35] rounded-2xl border px-3 py-2 ${claimLeft !== null && claimLeft < 300_000 ? 'border-[#ff2d55]/50 bg-[#ff2d55]/10' : 'border-[#3ee8ff]/40 bg-[#3ee8ff]/[0.07]'}`}>
            <p className={`flex items-center gap-1 text-[10.5px] font-bold ${muted}`}><Timer size={11} className="text-[#3ee8ff]" />{t('timeLeft')}</p>
            <p className={`font-mono text-[20px] font-black leading-6 tabular-nums ${claimLeft !== null && claimLeft < 300_000 ? 'pk-countdown-low text-[#ff5c7a]' : 'text-white'}`}>{claimLeft === null ? '30:00' : fmtClock(claimLeft)}</p>
          </div>
        ) : (
          <div className={`min-w-0 flex-[1.35] rounded-2xl border px-3 py-2 ${lot.locked ? 'border-[#ffd23e]/50 bg-[#ffd23e]/10' : chip}`}>
            <p className={`flex items-center gap-1 truncate text-[10.5px] font-bold ${muted}`}>
              {lot.locked ? <Lock size={11} className="text-[#ffd23e]" /> : <Crown size={11} className="text-[#ffd23e]" />}
              {lot.holder ? (lot.locked ? t('holderLocked') : lot.mine ? t('holderMe') : t('toBeat', { n: Math.max(1, (lot.holderMoves ?? 1) - 1) })) : t('holderNone')}
            </p>
            <p className={`flex items-center gap-1.5 truncate text-[15px] font-black leading-6 ${ink}`}>
              {lot.holder ? <><Stone name={lot.holder} size={18} stone={lot.stone} /><span className="truncate">{lot.holder}</span> <span className="font-mono text-[#ffd23e]">{t('movesN', { n: lot.holderMoves ?? 0 })}</span></> : <span className={muted}>{t('holderEmpty')}</span>}
            </p>
          </div>
        ))}
        {source?.kind === 'solo' && (
          <div className={`min-w-0 flex-[1.35] rounded-2xl border px-3 py-2 ${source.best !== null && source.best <= min ? 'border-[#ffd23e]/50 bg-[#ffd23e]/10' : chip}`}>
            <p className={`flex items-center gap-1 truncate text-[10.5px] font-bold ${muted}`}><Trophy size={11} className="text-[#ffd23e]" />{t('soloBest')}</p>
            <p className={`truncate font-mono text-[18px] font-black leading-6 ${source.best !== null ? 'text-[#ffd23e]' : muted}`}>
              {source.best !== null ? t('movesN', { n: source.best }) : <span className="font-sans text-[14px]">{t('soloFirst')}</span>}
            </p>
          </div>
        )}
        <div className={`w-[66px] shrink-0 rounded-2xl border px-3 py-2 ${chip}`}>
          <p className={`text-[10.5px] font-bold ${muted}`}>{t('fewest')}</p>
          <p className={`font-mono text-[18px] font-black leading-6 tabular-nums ${ink}`}>{min || '—'}</p>
        </div>
      </div>
    </div>
  );

  const won = !!outcome && outcome.ok && outcome.won;
  const lockedNow = !!outcome && outcome.ok && outcome.locked;
  const stolen = !!outcome && outcome.ok && outcome.stolen;
  const claimedNow = !!outcome && outcome.ok && outcome.won && outcome.kind === 'claim';
  const soloNewMin = !!soloOut && soloOut.ok && soloOut.newMin;

  const controls = replay ? (
    <div className={`mt-3 rounded-2xl border p-2.5 ${card}`}>
      <div className="flex items-center justify-between gap-2">
        <p className={`min-w-0 truncate text-[12.5px] font-black ${ink}`}><Play size={12} className="mr-1 inline text-[#3ee8ff]" />{t('replayOf', { name: replay.who, n: replay.moves })}</p>
        <button type="button" onClick={() => setReplay(null)} aria-label={t('close')} className={`rounded-lg p-1.5 ${muted}`}><X size={16} /></button>
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        <button type="button" className={btn} disabled={replay.at === 0} onClick={() => setReplay({ ...replay, at: replay.at - 1, playing: false })} aria-label={t('stepBack')}><ChevronLeft size={18} /></button>
        <button type="button" className={`${accentBtn} bg-[#3ee8ff]`} onClick={() => setReplay({ ...replay, playing: !replay.playing, at: replay.at >= replay.path.length ? 0 : replay.at })}>
          {replay.playing ? <Pause size={16} /> : <Play size={16} />}{replay.playing ? t('pause') : t('play')}
        </button>
        <button type="button" className={btn} disabled={replay.at >= replay.path.length} onClick={() => setReplay({ ...replay, at: replay.at + 1, playing: false })} aria-label={t('stepFwd')}><ChevronRight size={18} /></button>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#3ee8ff] transition-[width] duration-300" style={{ width: `${(replay.at / Math.max(1, replay.path.length)) * 100}%` }} /></div>
    </div>
  ) : phase === 'play' && (
    <>
      <div className="mt-3 flex gap-1.5">
        <button type="button" className={btn} disabled={!moves} onClick={undo}><Undo2 size={16} />{t('undo')}</button>
        <button type="button" className={`${btn} ${confirmRestart ? 'border-[#ff5c7a]/60 text-[#ff5c7a]' : ''}`} disabled={!moves} onClick={restart}><RotateCcw size={15} />{confirmRestart ? t('restartSure') : t('restart')}</button>
        {source?.kind === 'practice'
          ? <button type="button" className={btn} onClick={askHint}><Lightbulb size={16} className="text-[#ffd23e]" />{t('hint')}{hints > 0 && <span className={`font-mono text-[11px] ${muted}`}>{hints}</span>}</button>
          : lot?.replay && <button type="button" className={btn} onClick={() => void openReplay(false)}><Play size={15} className="text-[#ffd23e]" />{t('replayHolder')}</button>}
      </div>
      <p className={`mt-2 text-center text-[11px] font-bold ${muted}`}>
        {source?.kind === 'practice' ? t('practiceNote', { n: min })
          : source?.kind === 'solo' ? (source.best !== null && source.best <= min ? t('soloNoteDone') : t('soloNote', { n: min }))
          : !user ? t('guestNote')
          : source?.kind === 'lot' && source.runKind === 'claim' ? t('claimNote')
          : lot?.locked ? t('lockedNote') : lot?.mine ? t('mineNote') : t('stealNote', { n: Math.max(1, (lot?.holderMoves ?? 1) - 1) })}
      </p>
    </>
  );

  const result = phase === 'done' && source && <ResultPanel {...{ t, outcome, soloOut, source, moves, min, ms: localMs, hints, signedIn: !!user, copied, accentBtn, btn, chip, card, muted, ink,
    onAgain: again, onList: toList,
    onNext: source.kind === 'practice' && practiceSet ? () => void openPractice(source.level, Math.min(source.idx + 1, practiceSet[source.level].length - 1))
      : source.kind === 'solo' && source.no < source.total ? () => void openSolo(source.no + 1) : null,
    onReplay: (mine: boolean) => void openReplay(mine), onShare: share }} />;

  const levelPicker = tab === 'practice' && (
    <div className="mb-3 grid grid-cols-3 gap-1.5">
      {LEVELS.map((lv) => {
        const list = practiceSet?.[lv] ?? [];
        const got = list.reduce((s, _, i) => s + (stars[`${lv}:${i}`] ?? 0), 0);
        const on = source?.kind === 'practice' && source.level === lv;
        return (
          <button key={lv} type="button" onClick={() => void openPractice(lv)} aria-pressed={on}
            className={`rounded-xl border px-1 py-1.5 text-center transition ${on ? 'border-[#3ee8ff] bg-[#3ee8ff]/12' : chip}`}>
            <span className="block text-[12.5px] font-black" style={{ color: levelTone(lv).c }}>{t(`level.${lv}`)}</span>
            <span className={`flex items-center justify-center gap-0.5 font-mono text-[10px] font-bold ${muted}`}><Star size={9} className="fill-[#ffd23e] text-[#ffd23e]" />{got}/{list.length * 3 || '—'}</span>
          </button>
        );
      })}
    </div>
  );

  const rankingPanel = (
    <section className={`rounded-[20px] border p-4 ${card}`}>
      <h2 className={`flex items-center gap-2 text-[14px] font-black ${ink}`}><Trophy size={15} className="text-[#ffd23e]" />{t('rankTitle')}</h2>
      <p className={`mt-0.5 text-[11px] font-bold leading-4 ${muted}`}>{t('rankDesc')}</p>
      {ranking === null ? <Loader2 size={15} className={`mt-3 animate-spin ${muted}`} />
        : !ranking.length ? <p className={`mt-3 text-[12px] ${muted}`}>{t('rankEmpty')}</p>
        : <ol className="mt-2 space-y-1">{ranking.map((r) => (
          <li key={`${r.rank}-${r.nickname}`} className={`flex items-center gap-2 rounded-lg px-1.5 py-1 text-[12.5px] ${r.is_me ? 'bg-[#3ee8ff]/10 font-black' : 'font-bold'} ${ink}`}>
            <span className={`w-5 text-right font-mono text-[11px] ${r.rank <= 3 ? 'text-[#ffd23e]' : muted}`}>{r.rank}</span>
            <Stone name={r.nickname} size={20} stone={r.stone} />
            <span className="min-w-0 flex-1 truncate">{r.nickname}</span>
            {r.hells > 0 && <span className="flex items-center gap-0.5 font-mono text-[10px] text-[#ff3355]"><Skull size={11} />{r.hells > 1 ? r.hells : ''}</span>}
            <span className="font-mono text-[12px] text-[#3ee8ff]">{r.points}{t('pt')}</span>
            <span className={`w-9 text-right font-mono text-[10.5px] ${muted}`}>{t('lotsShort', { n: r.lots })}</span>
          </li>
        ))}</ol>}
    </section>
  );

  const hellsPanel = (
    <section className="pk-hell-card rounded-[20px] p-4">
      <h2 className={`flex items-center gap-2 text-[14px] font-black ${ink}`}><Skull size={15} className="text-[#ff3355]" />{t('hellRecTitle')}</h2>
      <p className={`mt-0.5 text-[11px] font-bold ${muted}`}>{t('hellRecDesc')}</p>
      {hells === null ? <Loader2 size={15} className={`mt-3 animate-spin ${muted}`} />
        : !hells.length ? <p className={`mt-3 text-[12px] ${muted}`}>{t('hellRecEmpty')}</p>
        : <ul className="mt-2 space-y-1">{hells.map((s) => (
          <li key={`${s.lot}-${s.at}`} className={`flex items-center gap-2 text-[12px] font-bold ${ink}`}>
            <Stone name={s.nickname} size={20} stone={s.stone} />
            <span className="min-w-0 flex-1 truncate">{s.nickname}</span>
            <span className="font-mono text-[11px] text-[#ff6b84]">{t('movesN', { n: s.moves })}</span>
            <span className={`font-mono text-[10px] ${muted}`}>{whenLabel(s.at)}</span>
          </li>
        ))}</ul>}
    </section>
  );

  const soloRankPanel = (
    <section className={`rounded-[20px] border p-4 ${card}`}>
      <h2 className={`flex items-center gap-2 text-[14px] font-black ${ink}`}><Target size={15} className="text-[#7bff9e]" />{t('soloRankTitle')}</h2>
      <p className={`mt-0.5 text-[11px] font-bold leading-4 ${muted}`}>{t('soloRankDesc')}</p>
      {soloRank === null ? <Loader2 size={15} className={`mt-3 animate-spin ${muted}`} />
        : !soloRank.length ? <p className={`mt-3 text-[12px] ${muted}`}>{t('soloRankEmpty')}</p>
        : <ol className="mt-2 space-y-1">{soloRank.map((r) => (
          <li key={`${r.rank}-${r.nickname}`} className={`flex items-center gap-2 rounded-lg px-1.5 py-1 text-[12.5px] ${r.is_me ? 'bg-[#7bff9e]/10 font-black' : 'font-bold'} ${ink}`}>
            <span className={`w-5 text-right font-mono text-[11px] ${r.rank <= 3 ? 'text-[#ffd23e]' : muted}`}>{r.rank}</span>
            <Stone name={r.nickname} size={20} stone={r.stone} />
            <span className="min-w-0 flex-1 truncate">{r.nickname}</span>
            <span className="font-mono text-[12px] text-[#ffd23e]">{t('soloRankUnit', { n: r.mins })}</span>
          </li>
        ))}</ol>}
    </section>
  );

  const soloTips = (
    <section className={`rounded-[20px] border p-4 text-[12px] leading-5 ${card} ${muted}`}>
      <h2 className={`mb-1.5 text-[13px] font-black ${ink}`}>{t('soloHowTitle')}</h2>
      <ul className="space-y-1">{[t('soloHow1'), t('soloHow2'), t('soloHow3'), t('soloHow4')].map((x) => <li key={x} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[#7bff9e]" />{x}</li>)}</ul>
    </section>
  );

  const tips = (
    <section className={`rounded-[20px] border p-4 text-[12px] leading-5 ${card} ${muted}`}>
      <h2 className={`mb-1.5 text-[13px] font-black ${ink}`}>{t('howTitle')}</h2>
      <ul className="space-y-1">{[t('how1'), t('how2'), t('how3'), t('how4'), t('how5')].map((s) => <li key={s} className="flex gap-2"><span className="mt-[7px] h-1.5 w-1.5 shrink-0 rotate-45 bg-[#3ee8ff]" />{s}</li>)}</ul>
    </section>
  );

  const boardBox = (
    <>
      {strip}
      <div className={`relative rounded-[28px] border border-white/10 bg-[#0a0c13] p-2 shadow-[0_24px_60px_rgba(0,0,0,0.5)] ${lockedNow ? 'pk-locked-ring' : hell ? 'pk-hell-ring' : ''}`}>
        <ParkingBoard board={shownBoard} motion={motion} hell={hell} onSfx={play} readOnly={phase !== 'play' || !!replay} onMove={onMove}
          hint={hintMove} exiting={phase === 'exiting' || (phase === 'done' && !replay)} label={t('boardLabel')} vehicleLabel={vehicleLabel} />
        {phase === 'done' && !replay && (won || lockedNow || soloNewMin) && motion && <Confetti gold={lockedNow || soloNewMin} />}
        {phase === 'done' && !replay && soloNewMin && <LockStamp text={t('soloStamp')} sub={t('soloStampSub', { n: soloOut?.ok ? soloOut.mins : 0 })} />}
        {phase === 'done' && !replay && lockedNow && <LockStamp text={t('stampMin')} sub={t('stampMinSub')} />}
        {phase === 'done' && !replay && won && !lockedNow && <StealBanner text={stolen ? t('stampSteal') : claimedNow ? t('stampClaim') : t('stampBetter')} sub={stolen && outcome?.ok ? t('stampStealSub', { name: outcome.rival ?? '' }) : t('stampClaimSub', { n: outcome?.ok ? outcome.points : 0 })} />}
        {phase === 'expired' && <ExpiredNotice title={t('expiredTitle')} lead={t('expiredLead')} back={t('backToList')} onBack={toList} />}
        {toast && <p className="pointer-events-none absolute inset-x-0 top-4 z-40 mx-auto w-fit max-w-[90%] rounded-full bg-black/85 px-4 py-2 text-center text-[12.5px] font-bold text-white shadow-lg">{toast}</p>}
      </div>
      {controls}
      {result}
    </>
  );

  return (
    <div className={`relative min-h-screen overflow-hidden bg-[#06070c] ${ink}`} data-hell={hellTone ? '1' : undefined}>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background:
        'radial-gradient(ellipse 70% 40% at 50% 0%, rgba(255,79,216,0.12), transparent 70%), radial-gradient(ellipse 60% 40% at 50% 100%, rgba(62,232,255,0.12), transparent 70%)' }} />
      {/* 히든 스테이지 : 헬모드 — the whole page turns to the site's hell tone while the hidden stage is in front */}
      <div aria-hidden className={`pk-hell-tone pointer-events-none absolute inset-0 hell-surface ${hellTone ? 'opacity-100' : 'opacity-0'}`} />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.35]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 4px)' }} />
      <div className="relative z-10">
        {header}
        <main className="relative px-3 py-4 sm:px-5 sm:py-6">
          <div className="relative mx-auto grid w-full max-w-[1100px] gap-4 lg:grid-cols-[minmax(0,560px)_340px] lg:justify-center">
            {/* the lobby on desktop: an ad in the empty right margin, gone while a board is open */}
            {!inPlay && user && <SideStickyAd clear />}
            <div className="min-w-0">
              {tabs}
              {levelPicker}
              {inPlay ? (phase === 'loading' || !board ? (
                <div className={`flex aspect-square items-center justify-center rounded-[28px] border ${card}`}><Loader2 className={`animate-spin ${muted}`} /></div>
              ) : boardBox) : tab === 'solo' ? (
                <>
                  <ParkingSolo stand={soloStand} cells={soloCells} offset={soloOffset ?? 0} total={soloTotal} signedIn={!!user} onPage={soloPage} onOpen={(no) => void openSolo(no)}
                    signIn={authReady && !user && (
                      <div className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${card}`}>
                        <Target size={18} className="shrink-0 text-[#7bff9e]" />
                        <p className={`min-w-0 flex-1 text-[12px] font-bold leading-5 ${ink}`}>{t('soloSignIn')}</p>
                        <AuthButton source="parking" />
                      </div>
                    )} />
                  {toast && <p className="pointer-events-none fixed inset-x-0 bottom-6 z-40 mx-auto w-fit max-w-[90%] rounded-full bg-black/85 px-4 py-2 text-center text-[12.5px] font-bold text-white shadow-lg">{toast}</p>}
                </>
              ) : tab === 'lots' ? (
                <>
                  {meCard && <div className="mb-3">{meCard}</div>}
                  <ParkingLobby lobby={lobby} lots={lots} total={total} filter={filter} signedIn={!!user} busy={busy} skew={skew} lostNew={lostNew}
                    onFilter={setFilter} onNew={() => void newLot()} onOpen={(l) => void openLot(l)}
                    onResume={() => { if (lobby?.claim) void openLot(lobby.claim); }} onDrop={() => void drop()} onLostSeen={seeLost}
                    onTakeBack={(id) => { seeLost(); void openLotId(id); }} onMore={lots && lots.length < total ? () => void loadList(filter, true) : null} signIn={signIn} />
                  {toast && <p className="pointer-events-none fixed inset-x-0 bottom-6 z-40 mx-auto w-fit max-w-[90%] rounded-full bg-black/85 px-4 py-2 text-center text-[12.5px] font-bold text-white shadow-lg">{toast}</p>}
                </>
              ) : (
                <div className={`flex aspect-square items-center justify-center rounded-[28px] border ${card}`}><Loader2 className={`animate-spin ${muted}`} /></div>
              )}
            </div>
            <PlayAreaAd grid tone="dark" bar="#07080d" />
            <aside className="space-y-4">
              {tab === 'solo' ? <>{soloRankPanel}{soloTips}</> : <>{rankingPanel}{hellsPanel}{tips}</>}
            </aside>
          </div>
        </main>
      </div>
      {intro && (
        <HellIntro kicker={t('hellKicker')} on={t('hellOn')} title={t('hellTitle')} guide={t('hellGuide')} guideNote={t('hellGuideNote', { min: intro.lot.min })}
          next={t('hellNext')} popTitle={t('hellPopTitle')} popLead={t('hellPopLead')} popNote={t('hellPopNote')} pts={t('hellPts')} start={t('hellStart')}
          onStart={intro.go}
          icon={<PkIconStone id="pk-intro" name={t('hellTitle')} size={92} tier="hell" />}>
          <svg viewBox="-30 -30 260 160" className="w-full" aria-hidden><ParkDefs /><Hypercar hell still={!motion} /></svg>
        </HellIntro>
      )}
    </div>
  );
}

type T = ReturnType<typeof useTranslations<'Parking'>>;

/** Under the lot once the hypercar is out: what the clear did, and what next. */
function ResultPanel({ t, outcome, soloOut, source, moves, min, ms, hints, signedIn, copied, accentBtn, btn, chip, card, muted, ink, onAgain, onList, onNext, onReplay, onShare }: {
  t: T; outcome: ParkOutcome | null; soloOut: SoloOutcome | null; source: Source; moves: number; min: number; ms: number; hints: number; signedIn: boolean; copied: boolean;
  accentBtn: string; btn: string; chip: string; card: string; muted: string; ink: string;
  onAgain: () => void; onList: () => void; onNext: (() => void) | null; onReplay: (mine: boolean) => void; onShare: () => void;
}) {
  const o = outcome && outcome.ok ? outcome : null;
  const so = soloOut && soloOut.ok ? soloOut : null;
  const count = o?.moves ?? so?.moves ?? moves;
  const atMin = count <= min;
  let title: string, lead: string;
  if (source.kind === 'practice') {
    const s = hints ? 1 : starsFor(count, min);
    title = atMin && !hints ? t('resPerfect') : t('resClear');
    lead = hints ? t('resHinted', { n: hints }) : atMin ? t('resPerfectLead', { n: count }) : t('resClearLead', { n: count, min, more: count - min, stars: s });
  } else if (source.kind === 'solo') {
    if (!so) { title = t('resClear'); lead = soloOut && !soloOut.ok ? t('resRejected') : t('resOffline'); }
    // 'below_min': fewer moves than the board's exact fewest — the server could not trust the count
    else if (so.flag) { title = t('resFlagged'); lead = so.flag === 'below_min' ? t('resRejected') : t('resFlaggedLead'); }
    else if (so.newMin) { title = t('soloResMin'); lead = t('soloResMinLead', { n: so.moves, mins: so.mins }); }
    else if (so.atMin) { title = t('resPerfect'); lead = t('soloResMinAgain', { n: so.moves }); }
    else if (so.improved && so.prevBest !== null) { title = t('resBetter'); lead = t('soloResBetter', { n: so.moves, prev: so.prevBest, min: so.min, more: so.moves - so.min }); }
    else if (so.improved) { title = t('resClear'); lead = t('soloResClearLead', { n: so.moves, min: so.min, more: so.moves - so.min }); }
    else { title = t('resClear'); lead = t('soloResSame', { n: so.moves, best: so.best ?? 0, min: so.min }); }
  } else if (!signedIn) {
    title = atMin ? t('resPerfect') : t('resClear'); lead = t('resGuest', { n: count });
  } else if (!o) {
    title = t('resClear'); lead = outcome && !outcome.ok ? t('resRejected') : t('resOffline');
  } else if (o.flag) {
    title = t('resFlagged'); lead = t('resFlaggedLead');
  } else if (o.expired) {
    title = t('expiredTitle'); lead = t('resExpiredLead');
  } else if (o.won && o.locked) {
    title = t('resLocked'); lead = o.stolen ? t('resLockedSteal', { name: o.rival ?? '', n: o.moves, p: o.points }) : t('resLockedLead', { n: o.moves, p: o.points });
  } else if (o.won && o.stolen) {
    title = t('resStolen', { name: o.rival ?? '' }); lead = t('resStolenLead', { n: o.moves, p: o.points, min: o.min });
  } else if (o.won && o.kind === 'claim') {
    title = t('resClaim'); lead = t('resClaimLead', { n: o.moves, p: o.points, min: o.min });
  } else if (o.won) {
    title = t('resBetter'); lead = t('resBetterLead', { n: o.moves, min: o.min });
  } else if (o.lot.mine) {
    title = t('resClear'); lead = t('resMineSame', { n: o.moves, h: o.lot.holderMoves ?? 0 });
  } else if (o.lot.locked) {
    title = o.atMin ? t('resMinLate') : t('resClear'); lead = o.atMin ? t('resMinLateLead') : t('resLockedPlay', { n: o.moves, min: o.min });
  } else if (o.moves === o.lot.holderMoves) {
    title = t('resTie'); lead = t('resTieLead', { n: o.moves, need: o.moves - 1 });
  } else {
    title = t('resShort'); lead = t('resShortLead', { n: o.moves, holder: o.lot.holder ?? '', h: o.lot.holderMoves ?? 0, need: (o.lot.holderMoves ?? 1) - 1 });
  }
  const s = source.kind === 'practice' ? (hints ? 1 : starsFor(count, min)) : null;
  const rankMoved = !!o && o.won && !!o.rank && o.prevRank !== o.rank;
  const soloRankMoved = !!so && !!so.rank && so.prevRank !== so.rank;
  return (
    <div className={`pk-rise mt-3 rounded-[22px] border p-4 ${o?.hell ? 'pk-hell-card border-transparent' : card}`}>
      <div className="flex items-start gap-3">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${o?.hell ? 'bg-[linear-gradient(135deg,#e8213f,#c4128a)] text-white shadow-[0_0_18px_rgba(255,36,72,0.5)]' : o?.locked || (so?.atMin && !so.flag) ? 'bg-[#ffd23e] text-[#1d1606]' : o?.won ? 'bg-[#ff2d55] text-white' : o?.expired ? 'bg-[#ff2d55]/20 text-[#ff5c7a]' : 'bg-white/10'}`}>
          {o?.hell ? <Skull size={22} /> : o?.locked ? <Lock size={22} /> : so?.atMin && !so.flag ? <Target size={22} /> : o?.won ? <Crown size={22} /> : o?.expired ? <Timer size={22} /> : o?.flag || so?.flag ? <Flag size={20} /> : <Check size={22} />}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className={`break-keep text-[18px] font-black tracking-[-0.03em] ${ink}`}>{title}</h3>
          <p className={`mt-0.5 break-keep text-[12.5px] leading-5 ${muted}`}>{lead}</p>
        </div>
      </div>
      {o?.hell && <p className="pk-pop mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-[linear-gradient(90deg,rgba(232,33,63,0.22),rgba(196,18,138,0.22))] py-2 text-[12.5px] font-black text-[#ff8aa0]"><Skull size={14} />{t('resHell')}</p>}
      {s !== null && (
        <div className="mt-3 flex justify-center gap-1.5" aria-label={t('starsN', { n: s })}>
          {[1, 2, 3].map((k) => <Star key={k} size={30} className={`pk-star ${k <= s ? 'fill-[#ffd23e] text-[#ffd23e]' : 'text-white/15'}`} style={{ animationDelay: `${k * 0.12}s` }} />)}
        </div>
      )}
      <dl className="mt-3 grid grid-cols-3 gap-1.5 text-center">
        {[[t('statMoves'), String(count)], [t('statFewest'), String(o?.min ?? so?.min ?? min)], [t('statTime'), fmtClock(o?.ms ?? so?.ms ?? ms)]].map(([k, v]) => (
          <div key={k} className={`rounded-xl border px-1 py-2 ${chip}`}><dt className={`text-[10px] font-bold ${muted}`}>{k}</dt><dd className={`font-mono text-[16px] font-black ${ink}`}>{v}</dd></div>
        ))}
      </dl>
      {/* the result's ad in 다음 / 다시 하기's place, the buttons under it (owner, 12/20); the standing (it loads late) after them */}
      <ResultAd placement="puzzle" className="mt-1" />
      <div className="flex flex-wrap gap-1.5">
        {onNext && <button type="button" onClick={onNext} className={`${accentBtn} bg-[#3ee8ff]`}><ChevronRight size={16} />{t('next')}</button>}
        {(source.kind === 'lot' || source.kind === 'solo') && <button type="button" onClick={onList} className={o?.won || o?.expired ? `${accentBtn} bg-[#3ee8ff]` : btn}><List size={15} />{t('backToList')}</button>}
        {!o?.expired && <button type="button" onClick={onAgain} className={onNext || o?.won || source.kind === 'lot' || source.kind === 'solo' ? btn : `${accentBtn} bg-[#3ee8ff]`}><RotateCcw size={14} />{t('again')}</button>}
        {o && !o.expired && <button type="button" onClick={onShare} className={btn}>{copied ? <Check size={15} /> : <Copy size={14} />}{copied ? t('copied') : t('share')}</button>}
      </div>
      <GuideNudge path="/parking" className="mt-2" clear={o && !o.flag && !o.expired && !o.stolen ? { game: 'parking', level: o.lot.level, ms: o.ms } : null} />
      {source.kind === 'lot' && signedIn && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          <button type="button" onClick={() => onReplay(true)} className={btn}><Play size={14} />{t('replayMine')}</button>
          {o?.lot.replay && !o.lot.mine && <button type="button" onClick={() => onReplay(false)} className={btn}><Crown size={14} className="text-[#ffd23e]" />{t('replayHolder')}</button>}
        </div>
      )}
      {o && o.lots > 0 && (
        <p className="mt-2 flex items-center justify-center gap-2 text-center text-[11.5px] font-black text-[#3ee8ff]">
          {t('resStanding', { p: o.myPoints, lots: o.lots })}
          {rankMoved ? <span className="pk-rank-up inline-flex items-center gap-0.5 rounded-full bg-[#7bff9e]/15 px-2 py-0.5 text-[#7bff9e]"><TrendingUp size={11} />{o.prevRank ? t('rankMove', { from: o.prevRank, to: o.rank ?? 0 }) : t('rankNew', { to: o.rank ?? 0 })}</span>
            : o.rank ? <span className={muted}>{t('rankN', { n: o.rank })}</span> : null}
        </p>
      )}
      {so && (
        <p className="mt-2 flex items-center justify-center gap-2 text-center text-[11.5px] font-black text-[#ffd23e]">
          {t('soloStanding', { mins: so.mins, clears: so.clears })}
          {soloRankMoved ? <span className="pk-rank-up inline-flex items-center gap-0.5 rounded-full bg-[#7bff9e]/15 px-2 py-0.5 text-[#7bff9e]"><TrendingUp size={11} />{so.prevRank ? t('rankMove', { from: so.prevRank, to: so.rank ?? 0 }) : t('rankNew', { to: so.rank ?? 0 })}</span>
            : so.rank ? <span className={muted}>{t('rankN', { n: so.rank })}</span> : null}
        </p>
      )}
      {source.kind === 'lot' && !signedIn && <div className="mt-3 flex justify-center"><AuthButton full source="parking" /></div>}
      <GameReviews game="parking" className="mt-4" />
    </div>
  );
}
