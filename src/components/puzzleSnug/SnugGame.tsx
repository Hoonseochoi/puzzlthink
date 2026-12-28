"use client";

// 퍼즐 스너그 — fit every planet-ball piece into the outline; one way works.
//   챌린지: 30 maps a day. The fastest verified clear owns a map; a faster clear steals it. One try per map: the clock
//           starts when the board appears (the server's clock, not this page's), and leaving or starting another map
//           ends the try. The server sends the board only at the start and replays the placement log at the end.
//   연습: random boards from small to full size, hints and the easy-mode ghost, best times kept in this browser.
//   튜토리얼: four little boards (SnugTutorial).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft, Check, Crown, Eye, EyeOff, Flag, GraduationCap, Lightbulb, List, Loader2, Play, RotateCcw, Sparkles, Swords, Timer, TrendingDown, TrendingUp, Trophy,
  Music2, Volume2, VolumeX, X,
} from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import GameBackLink from '@/components/ui/GameBackLink';
import ResultAd from '@/components/ResultAd';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import { MomentCard } from '@/components/MomentShare';
import PlayAreaAd from '@/components/PlayAreaAd';
import SideStickyAd from '@/components/SideStickyAd';
import { Stone } from '@/components/StoneAvatar';
import { checkNewIcons } from '@/components/IconUnlock';
import { useFocusPlay } from '@/components/focus/focusStore';
import { announceGameFinished } from '@/lib/gameFinished';
import { offerPush } from '@/lib/push/offer';
import { cellsOf, fmtMs, orientBoard, type Letter, type Step } from '@/lib/snug';
import {
  EASY_KEY, PRACTICE_LEVELS, TUTORIAL_KEY, countSnugPlay, readBest, saveBest, snugFinish, snugGiveup, snugLobby, snugPractice, snugRanking, snugStart,
  type PracticeLevel, type SnugLobby as Lobby, type SnugMap, type SnugOutcome, type SnugRankRow, type SnugRun,
} from '@/lib/snugApi';
import SnugLobby from './SnugLobby';
import SnugPlay, { type SnugCtl } from './SnugPlay';
import SnugTutorial from './SnugTutorial';
import { LOOK, SnugSky } from './SnugArt';
import { setSnugSound, sfx, snugSoundOn } from './snugSound';
import { PsIconStone } from './SnugIcons';
import { SnugHelp } from './SnugTutorial';
import { SnugMusicToggle, useSnugMusic } from './snugMusic';

type Tab = 'challenge' | 'practice' | 'tutorial';
type Practice = { level: PracticeLevel; n: number; shape: string; board: string; pieces: string; answer: string };
type Phase = 'idle' | 'loading' | 'play' | 'sending' | 'done';
const RANK_KEY = 'puzzlthink_snug_rank';
// Read in event handlers only, never while drawing.
const clockNow = () => performance.now();
const roll = (n: number) => Math.floor(Math.random() * n);
const LEVEL_KEY = 'puzzlthink_snug_level';
const readLs = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const writeLs = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* optional */ } };
const modeOf = (m: string | null): Tab => (m === 'practice' ? 'practice' : m === 'tutorial' ? 'tutorial' : 'challenge');

export default function SnugGame() {
  const t = useTranslations('PuzzleSnug');
  const tc = useTranslations('Common');
  const ts = useTranslations('ShareEvent');
  const en = useLocale() === 'en';
  const params = useSearchParams();
  const { user, ready: authReady } = useAuth();
  const [tab, setTab] = useState<Tab>(modeOf(params.get('mode')));
  const [sound, setSound] = useState(true);
  const [easy, setEasy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // challenge
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [selected, setSelected] = useState<number | null>(() => Number(params.get('map')) || null); // ?map=: one map's card (a notification)
  const [confirm, setConfirm] = useState<SnugMap | null>(null);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<SnugRun | null>(null);
  const [skew, setSkew] = useState(0);
  const [outcome, setOutcome] = useState<SnugOutcome | null>(null);
  const [ranking, setRanking] = useState<SnugRankRow[] | null>(null);
  const [prevRank, setPrevRank] = useState<number | null>(null);
  const [holeIntro, setHoleIntro] = useState(false);
  // practice
  const [level, setLevel] = useState<PracticeLevel>('intro');
  const [practice, setPractice] = useState<Practice | null>(null);
  const [hints, setHints] = useState(0);
  const [best, setBest] = useState<Partial<Record<PracticeLevel, number>>>({});
  const [newBest, setNewBest] = useState(false);
  // shared play state
  const [phase, setPhase] = useState<Phase>('idle');
  const [clock, setClock] = useState(0);
  const [round, setRound] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [placed, setPlaced] = useState(0);
  const [doneMs, setDoneMs] = useState(0);
  const ctl = useRef<SnugCtl>(null);
  const finishing = useRef(false);
  const music = useSnugMusic('calm');

  const inChallenge = tab === 'challenge' && !!run;
  const inPractice = tab === 'practice' && !!practice;
  const playing = phase === 'play' && (inChallenge || inPractice);
  useFocusPlay(playing && placed > 0, false);

  useEffect(() => {
    setSound(snugSoundOn()); // eslint-disable-line react-hooks/set-state-in-effect
    setEasy(readLs(EASY_KEY) === '1');
    setBest(readBest());
    const r = Number(readLs(RANK_KEY));
    setPrevRank(Number.isFinite(r) && r > 0 ? r : null);
    const lv = readLs(LEVEL_KEY);
    if (lv && (PRACTICE_LEVELS as string[]).includes(lv)) setLevel(lv as PracticeLevel);
    // first visit with no mode asked for: the tutorial first
    if (!params.get('mode') && !readLs(TUTORIAL_KEY)) setTab('tutorial');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const showToast = useCallback((text: string) => { setToast(text); window.setTimeout(() => setToast((x) => (x === text ? null : x)), 2800); }, []);
  const errText = useCallback((e: string) => (e.includes('pool_empty') ? t('poolEmpty') : e.includes('rate') ? t('rate') : e.includes('mine') ? t('errMine')
    : e.includes('tried') ? t('errTried') : e.includes('sign_in') ? t('signInLead') : e === 'network' || e === 'offline' ? t('offline') : t('error')), [t]);

  // ── the lobby and the ranking ──
  const loadLobby = useCallback(async () => {
    const r = await snugLobby();
    if (r.data) setLobby(r.data);
    else if (r.error) showToast(errText(r.error));
  }, [errText, showToast]);
  const loadRanking = useCallback(async () => { const r = await snugRanking(20); setRanking(r.data ?? []); }, []);
  useEffect(() => {
    if (!authReady) return;
    void loadLobby(); // eslint-disable-line react-hooks/set-state-in-effect
    void loadRanking();
  }, [authReady, user?.id, loadLobby, loadRanking]);
  // the rank I last saw, for the arrow next to it
  useEffect(() => {
    const r = lobby?.me?.rank;
    if (!r || run) return;
    const id = window.setTimeout(() => writeLs(RANK_KEY, String(r)), 4000);
    return () => window.clearTimeout(id);
  }, [lobby?.me?.rank, run]);

  // ── the clock: the server's for a challenge run, this page's for practice ──
  useEffect(() => {
    if (phase !== 'play') return;
    const tick = () => setElapsed(run && tab === 'challenge' ? Math.max(0, Date.now() + skew - run.startedAt) : clockNow() - clock);
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [phase, run, skew, clock, tab]);

  const switchTab = (m: Tab) => {
    setTab(m);
    const u = new URL(window.location.href);
    u.searchParams.set('mode', m); u.searchParams.delete('map');
    window.history.replaceState(null, '', u);
    if (m === 'practice' && !practice) void newPractice(level);
  };

  // ── challenge ──
  const begin = async (m: SnugMap) => {
    if (!user) { showToast(t('signInLead')); return; }
    setConfirm(null); setBusy(true); setPhase('loading'); setOutcome(null); setPlaced(0);
    const r = await snugStart(m.id);
    setBusy(false);
    if (!r.data) { setPhase('idle'); showToast(errText(r.error ?? '')); void loadLobby(); return; }
    const v = r.data;
    if (v.over) { setPhase('idle'); showToast(t('errTried')); void loadLobby(); return; }
    setSkew(v.now - Date.now());
    setRun(v); setSelected(v.map.id); setClock(clockNow()); setRound((x) => x + 1); setPhase('play');
    finishing.current = false;
    countSnugPlay();
    if (v.hole) { setHoleIntro(true); window.setTimeout(() => setHoleIntro(false), 2600); if (sound) sfx('steal'); }
  };
  const ask = (m: SnugMap) => { if (m.myResult === 'open') void begin(m); else setConfirm(m); };

  /** Notifications: this map if it is mine now, or, after the day's last map, the next day's. */
  const askPush = (won: boolean) => {
    const last = !!lobby?.maps.some((m) => m.id === run?.map.id) && lobby.maps.every((m) => m.tried || m.mine || m.id === run?.map.id);
    offerPush([...(won ? ['map-taken' as const] : []), ...(last ? ['maps-done' as const] : [])], 600);
  };

  const onSolvedChallenge = async (steps: Step[]) => {
    if (!run || finishing.current) return;
    finishing.current = true;
    setDoneMs(Math.max(0, Date.now() + skew - run.startedAt));
    setPhase('sending');
    const r = await snugFinish(run.id, steps);
    const o = r.data;
    if (o && !o.ok && o.why === 'unsolved') { finishing.current = false; setPhase('play'); showToast(t('unsolved')); return; }
    setOutcome(o ?? { ok: false, why: r.error ?? 'network' });
    setPhase('done');
    if (o?.ok) {
      setDoneMs(o.ms);
      if (o.won && sound) sfx(o.stolen ? 'steal' : 'win'); else if (sound) sfx('win');
      if (o.badges.length) checkNewIcons(2200);
      announceGameFinished(o.won ? 'win' : 'loss', 600);
    }
    askPush(!!o?.ok && o.won);
    void loadLobby(); void loadRanking();
  };

  const giveUp = async () => {
    if (!run) return;
    setBusy(true);
    const r = await snugGiveup(run.id);
    setBusy(false);
    setOutcome({ ok: false, why: 'giveup' });
    setDoneMs(r.data?.ms ?? elapsed);
    setPhase('done');
    announceGameFinished('loss', 300);
    askPush(false);
    void loadLobby();
  };
  const toLobby = () => { setRun(null); setOutcome(null); setPhase('idle'); void loadLobby(); };

  // ── practice ──
  const newPractice = async (lv: PracticeLevel) => {
    setLevel(lv); writeLs(LEVEL_KEY, lv);
    setPhase('loading'); setPractice(null); setHints(0); setNewBest(false); setPlaced(0);
    const r = await snugPractice(lv);
    if (!r.data) { setPhase('idle'); showToast(errText(r.error ?? '')); return; }
    const sym = roll(8);
    const p = r.data;
    setPractice({ level: p.level, n: p.n, shape: p.shape, board: orientBoard(p.board, sym), pieces: p.pieces, answer: orientBoard(p.answer, sym) });
    setClock(clockNow()); setRound((x) => x + 1); setPhase('play');
    countSnugPlay();
  };
  const restartPractice = () => { setHints(0); setPlaced(0); setClock(clockNow()); setRound((x) => x + 1); setPhase('play'); setNewBest(false); };
  const onSolvedPractice = () => {
    const ms = clockNow() - clock;
    setDoneMs(ms); setPhase('done');
    if (sound) sfx('win');
    if (!hints && practice) { const nb = saveBest(practice.level, Math.round(ms)); setNewBest(nb); if (nb) setBest(readBest()); }
    announceGameFinished('win', 500);
  };
  const hint = () => { if (ctl.current?.hint()) setHints((h) => h + 1); };

  // ── what is drawn ──
  const ink = 'text-[#eef0ff]';
  const muted = 'text-white/55';
  const chip = 'border-white/12 bg-white/[0.05]';
  const card = 'border-white/10 bg-[#0a0d2c]/80';
  const btn = `flex flex-1 items-center justify-center gap-1.5 rounded-2xl border py-3 text-[13px] font-black transition active:scale-[0.97] disabled:opacity-35 ${chip}`;
  const cta = 'ps-cta flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-[13.5px] font-black text-[#140f33] transition active:scale-[0.97]';
  const labels = useMemo(() => ({ tray: t('trayLabel'), board: t('boardLabel'), piece: (p: Letter) => t('pieceLabel', { name: en ? LOOK[p].en : LOOK[p].ko, n: cellsOf(p, 0).length }) }), [t, en]);

  const header = (
    <header className="relative z-10 flex min-h-14 items-center justify-between gap-2 border-b border-white/10 bg-[#050822]/70 px-3 py-2 backdrop-blur md:px-6">
      <div className="flex min-w-[17px] shrink-[1000] items-center gap-2.5 overflow-hidden">
        <GameBackLink href="/puzzle-snug" className={`flex shrink-0 items-center gap-2 text-sm font-bold ${muted} hover:opacity-100`}><ArrowLeft size={17} /><span className="hidden sm:inline">PUZZLTHINK</span></GameBackLink>
        <span className="h-5 w-px shrink-0 bg-white/15" />
        <h1 className={`min-w-0 truncate text-[18px] font-black tracking-[-0.04em] ${ink}`}>
          <span className="mr-1.5 inline-flex h-6 w-6 translate-y-[-1px] items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff6c8,#ffc23d_45%,#b04f00)] align-middle shadow-[0_0_12px_rgba(255,194,61,0.5)]" aria-hidden />{t('title')}
        </h1>
      </div>
      <div className="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <SnugHelp t={t} en={en} sound={sound} />
        <GameUpdates game="puzzle_snug" /><BugReport dark />
        <SnugMusicToggle music={music} labels={{ on: t('musicOn'), off: t('musicOff') }} />
        <button type="button" aria-label={t(sound ? 'soundOff' : 'soundOn')} title={t(sound ? 'soundOff' : 'soundOn')} aria-pressed={sound}
          onClick={() => { const v = !sound; setSound(v); setSnugSound(v); if (v) sfx('snap'); }}
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${chip} ${muted}`}>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />}</button>
        <LanguageSwitcher compact dark />
      </div>
    </header>
  );

  const tabs = (
    <div className={`mb-3 grid grid-cols-3 gap-1 rounded-2xl border p-1 ${chip}`} role="tablist">
      {(['challenge', 'practice', 'tutorial'] as Tab[]).map((m) => {
        const on = tab === m;
        const Icon = m === 'challenge' ? Swords : m === 'practice' ? Sparkles : GraduationCap;
        return (
          <button key={m} type="button" role="tab" aria-selected={on} onClick={() => switchTab(m)}
            className={`flex min-w-0 items-center justify-center gap-1 rounded-xl px-1 py-2 text-[12.5px] font-black tracking-[-0.02em] transition ${on ? 'bg-[linear-gradient(90deg,#b49bff,#7fd8ff)] text-[#140f33] shadow-[0_6px_22px_rgba(150,120,255,0.3)]' : muted}`}>
            <Icon size={14} className="hidden shrink-0 min-[400px]:block" /><span className="truncate">{t(`tab.${m}`)}</span>
          </button>
        );
      })}
    </div>
  );

  const meCard = user && lobby?.me ? (
    <div className={`mb-3 flex items-center gap-3 rounded-[20px] border px-3.5 py-3 ${card}`}>
      <Trophy size={20} className="shrink-0 text-[#ffd23e]" />
      <div className="min-w-0 flex-1">
        <p className={`text-[10.5px] font-bold ${muted}`}>{t('myScore')}</p>
        <p className="flex items-baseline gap-2"><span className="font-mono text-[22px] font-black leading-7 text-white">{lobby.me.points}</span><span className={`text-[12px] font-bold ${muted}`}>{t('pt')} · {t('mapsN', { n: lobby.me.maps })}{lobby.me.holes ? ` · ${t('holesN', { n: lobby.me.holes })}` : ''}</span></p>
      </div>
      <div className="text-right">
        <p className="font-mono text-[18px] font-black text-[#b49bff]">{t('rankN', { n: lobby.me.rank })}</p>
        {prevRank !== null && prevRank !== lobby.me.rank
          ? <p className={`flex items-center justify-end gap-0.5 text-[10.5px] font-black ${prevRank > lobby.me.rank ? 'text-[#7bff9e]' : 'text-[#ff5c7a]'}`}>{prevRank > lobby.me.rank ? <TrendingUp size={11} /> : <TrendingDown size={11} />}{t('rankFrom', { n: prevRank })}</p>
          : <p className={`text-[10.5px] font-bold ${muted}`}>{t('ofN', { n: lobby.players })}</p>}
      </div>
    </div>
  ) : null;

  const signIn = authReady && !user && (
    <div className={`flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${card}`}>
      <Swords size={18} className="shrink-0 text-[#b49bff]" />
      <p className={`min-w-0 flex-1 text-[12px] font-bold leading-5 ${ink}`}>{t('signInLead')}</p>
      <AuthButton source="puzzle_snug" />
    </div>
  );

  // the strip over a board: which map, the clock, the time to beat
  const holderMs = run?.map.holderMs ?? null;
  const behind = inChallenge && holderMs !== null && !run?.map.mine && (phase === 'done' ? doneMs : elapsed) >= holderMs;
  const strip = (inChallenge && run) ? (
    <div className="mb-2.5 flex items-center gap-2">
      <button type="button" onClick={phase === 'done' ? toLobby : () => showToast(t('leaveNote'))} className={`flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-black ${chip} ${muted}`}><List size={13} />{t('toMaps')}</button>
      <p className="min-w-0 flex-1 truncate text-[12px] font-black text-[#cfc4ff]">{run.hole ? t('holeName') : t('mapKicker')} · #{run.map.slot}{run.shape ? ` · ${t(`shape.${run.shape}`)}` : ''}</p>
      <div className="text-right font-mono leading-4">
        <p className={`text-[18px] font-black ${behind ? 'text-[#ff7a92]' : 'text-white'}`}><Timer size={13} className="mr-1 inline -translate-y-px" />{fmtMs(phase === 'done' ? doneMs : elapsed)}</p>
        <p className="text-[10.5px] font-bold text-white/50">{holderMs !== null ? t('toBeatShort', { time: fmtMs(holderMs) }) : t('firstClaim')}</p>
      </div>
    </div>
  ) : inPractice && practice ? (
    <div className="mb-2.5 flex items-center gap-2">
      <p className="min-w-0 flex-1 truncate text-[12px] font-black text-[#cfc4ff]">{t('practice')} · {t(`level.${practice.level}`)} · {t(`shape.${practice.shape}`)}</p>
      <div className="text-right font-mono leading-4">
        <p className="text-[18px] font-black text-white"><Timer size={13} className="mr-1 inline -translate-y-px" />{fmtMs(phase === 'done' ? doneMs : elapsed)}</p>
        <p className="text-[10.5px] font-bold text-white/50">{best[practice.level] ? t('bestShort', { time: fmtMs(best[practice.level]!) }) : t('noBest')}</p>
      </div>
    </div>
  ) : null;

  const board = inChallenge && run ? (
    <div className="relative">
      <SnugPlay key={`c${run.id}-${round}`} board={run.board} pieces={run.pieces} clock={clock} sound={sound} locked={phase !== 'play'} gid="psc"
        onSolved={(s) => void onSolvedChallenge(s)} onPlaced={(k) => setPlaced(k)} labels={labels} />
      {phase === 'sending' && <div className="pointer-events-none absolute inset-x-0 top-2 mx-auto flex w-fit items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-[12.5px] font-bold text-white"><Loader2 size={14} className="animate-spin" />{t('checking')}</div>}
      {holeIntro && (
        <div className="ps-hole-intro pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-[28px]">
          <PsIconStone id="psintro" name={t('holeName')} size={96} tier="hole" />
          <p className="mt-2 text-[24px] font-black tracking-[-0.04em] text-white">{t('holeFound')}</p>
          <p className="text-[12.5px] font-bold text-[#e6d2ff]">{t('holeFoundLead')}</p>
        </div>
      )}
    </div>
  ) : inPractice && practice ? (
    <SnugPlay key={`p${round}`} board={practice.board} pieces={practice.pieces} answer={practice.answer} easy={easy} clock={clock} sound={sound} locked={phase !== 'play'} ctl={ctl} gid="psq"
      onSolved={onSolvedPractice} onPlaced={(k) => setPlaced(k)} labels={labels} />
  ) : null;

  const controls = phase === 'play' && inChallenge ? (
    <div className="mt-3 flex gap-1.5">
      <button type="button" onClick={() => ctl.current?.clear()} className={btn}><RotateCcw size={14} />{t('clearBoard')}</button>
      <button type="button" disabled={busy} onClick={() => { if (window.confirm(t('giveupConfirm'))) void giveUp(); }} className={btn}><Flag size={14} />{t('giveup')}</button>
    </div>
  ) : phase === 'play' && inPractice ? (
    <div className="mt-3 flex flex-wrap gap-1.5">
      <button type="button" onClick={hint} className={btn}><Lightbulb size={14} />{t('hint')}{hints ? ` ${hints}` : ''}</button>
      <button type="button" onClick={() => { ctl.current?.clear(); }} className={btn}><RotateCcw size={14} />{t('clearBoard')}</button>
      <button type="button" aria-pressed={easy} onClick={() => { const v = !easy; setEasy(v); writeLs(EASY_KEY, v ? '1' : '0'); }} className={`${btn} ${easy ? 'border-[#b49bff]/60 text-[#e2d8ff]' : ''}`}>{easy ? <Eye size={14} /> : <EyeOff size={14} />}{t('easyMode')}</button>
      <button type="button" onClick={() => void newPractice(level)} className={btn}><Sparkles size={14} />{t('newBoard')}</button>
    </div>
  ) : null;

  const result = phase === 'done' ? (
    inChallenge ? <ChallengeResult t={t} outcome={outcome} ms={doneMs} prevRank={prevRank} cta={cta} btn={btn} chip={chip} card={card} muted={muted} onList={toLobby} />
      : inPractice && practice ? (
        <div className={`ps-rise mt-3 rounded-[22px] border p-4 ${card}`}>
          <div className="flex items-start gap-3">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${newBest ? 'bg-[#ffd23e] text-[#1d1606]' : 'bg-[#b49bff] text-[#140f33]'}`}>{newBest ? <Trophy size={22} /> : <Check size={22} />}</div>
            <div className="min-w-0 flex-1">
              <h3 className="text-[18px] font-black tracking-[-0.03em] text-white">{newBest ? t('resBest') : t('resSnug')}</h3>
              <p className={`mt-0.5 break-keep text-[12.5px] leading-5 ${muted}`}>{hints ? t('resHinted', { n: hints }) : t('resPracticeLead', { time: fmtMs(doneMs) })}</p>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-1.5 text-center">
            {[[t('statTime'), fmtMs(doneMs)], [t('statPieces'), String(practice.pieces.length)], [t('statBest'), best[practice.level] ? fmtMs(best[practice.level]!) : '—']].map(([k, v]) => (
              <div key={k} className={`rounded-xl border px-1 py-2 ${chip}`}><dt className={`text-[10px] font-bold ${muted}`}>{k}</dt><dd className="font-mono text-[16px] font-black text-white">{v}</dd></div>
            ))}
          </dl>
          <ResultAd placement="puzzle" className="mt-1" />
          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={() => void newPractice(level)} className={cta}><Sparkles size={15} />{t('newBoard')}</button>
            <button type="button" onClick={restartPractice} className={btn}><RotateCcw size={14} />{t('again')}</button>
          </div>
          {level !== 'hard' && !hints && <button type="button" onClick={() => void newPractice(PRACTICE_LEVELS[PRACTICE_LEVELS.indexOf(level) + 1])} className="mt-2 w-full text-center text-[12px] font-black text-[#b49bff]">{t('levelUp', { level: t(`level.${PRACTICE_LEVELS[PRACTICE_LEVELS.indexOf(level) + 1]}`) })}</button>}
          <GameReviews game="puzzle_snug" className="mt-4" />
          {/* 「SNS에 공유해 주세요!」 below the ad and the buttons (MomentShare): a new best, or a clear */}
          <MomentCard className="mt-4" moment={newBest
            ? { kind: 'record', game: 'puzzle-snug', url: `/${en ? 'en' : 'ko'}/puzzle-snug`, text: ts('momentRecord', { game: `${tc('puzzleSnug')} ${t(`level.${practice.level}`)}`, score: fmtMs(doneMs) }) }
            : { kind: 'clear', game: 'puzzle-snug', url: `/${en ? 'en' : 'ko'}/puzzle-snug`, text: ts('momentTimed', { game: tc('puzzleSnug'), detail: t(`level.${practice.level}`), time: fmtMs(doneMs) }) }} />
        </div>
      ) : null
  ) : null;

  const levelPicker = tab === 'practice' && (
    <div className="mb-3 grid grid-cols-4 gap-1">
      {PRACTICE_LEVELS.map((lv) => (
        <button key={lv} type="button" onClick={() => void newPractice(lv)} aria-pressed={level === lv}
          className={`rounded-xl border px-1 py-1.5 text-center transition ${level === lv ? 'border-[#b49bff]/70 bg-[#b49bff]/15' : chip}`}>
          <span className={`block text-[12px] font-black ${level === lv ? 'text-white' : 'text-white/70'}`}>{t(`level.${lv}`)}</span>
          <span className="block font-mono text-[9.5px] font-bold text-white/40">{t(`levelSize.${lv}`)}{best[lv] ? ` · ${fmtMs(best[lv]!)}` : ''}</span>
        </button>
      ))}
    </div>
  );

  const rankingPanel = (
    <section className={`rounded-[22px] border p-4 ${card}`}>
      <h2 className="mb-2.5 flex items-center gap-1.5 text-[14px] font-black text-white"><Crown size={15} className="text-[#ffd23e]" />{t('rankingTitle')}</h2>
      <p className={`-mt-1.5 mb-2.5 text-[11px] leading-4 ${muted}`}>{t('rankingNote')}</p>
      {!ranking ? <p className={`py-3 text-center text-[12px] ${muted}`}>…</p> : ranking.length === 0 ? <p className={`py-3 text-center text-[12px] ${muted}`}>{t('rankingEmpty')}</p> : (
        <ol className="space-y-1">
          {ranking.map((r) => (
            <li key={r.nickname} className={`flex items-center gap-2 rounded-xl px-2 py-1.5 ${r.is_me ? 'bg-[#b49bff]/15' : ''}`}>
              <span className={`w-5 text-center font-mono text-[12px] font-black ${r.rank <= 3 ? 'text-[#ffd23e]' : 'text-white/50'}`}>{r.rank}</span>
              <Stone name={r.nickname} size={22} stone={r.stone} />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-white">{r.nickname}</span>
              <span className="font-mono text-[12px] font-black text-[#cfc4ff]">{r.points}{t('pt')}</span>
              <span className="w-11 text-right font-mono text-[10.5px] text-white/40">{t('mapsN', { n: r.maps })}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  const tips = (
    <section className={`rounded-[22px] border p-4 ${card}`}>
      <h2 className="mb-2 text-[14px] font-black text-white">{t('tipsTitle')}</h2>
      <ul className="space-y-1.5 text-[12px] leading-5 text-white/65">
        {(['t1', 't2', 't3', 't4', 't5', 't6'] as const).map((k) => <li key={k} className="flex gap-1.5"><span className="text-[#b49bff]">✦</span><span className="break-keep">{t(`tips.${k}`)}</span></li>)}
      </ul>
      <p className="mt-3 flex items-center gap-1.5 border-t border-white/10 pt-2.5 text-[11px] text-white/40"><Music2 size={12} />{t('musicCredit')}</p>
    </section>
  );

  const openBanner = lobby?.open && !run && tab === 'challenge' && (
    <button type="button" onClick={() => { const m = lobby.maps.find((x) => x.id === lobby.open!.map); if (m) void begin(m); else setSelected(lobby.open!.map); }}
      className="ps-pop mb-3 flex w-full items-center gap-3 rounded-[18px] border border-[#45d6f5]/40 bg-[#0b2a44]/70 px-3.5 py-3 text-left">
      <Play size={18} className="shrink-0 fill-[#45d6f5] text-[#45d6f5]" />
      <span className="min-w-0 flex-1"><span className="block text-[13px] font-black text-white">{t('openTitle')}</span><span className="block text-[11.5px] text-white/55">{t('openLead')}</span></span>
    </button>
  );

  const body = tab === 'tutorial' ? (
    <SnugTutorial t={t} en={en} sound={sound} onPractice={() => switchTab('practice')} onChallenge={() => switchTab('challenge')} />
  ) : (inChallenge || inPractice) ? (
    <>{strip}{board}{controls}{result}</>
  ) : phase === 'loading' ? (
    <div className={`flex aspect-square items-center justify-center rounded-[28px] border ${card}`}><div className="ps-orbit-loader" /></div>
  ) : tab === 'practice' ? (
    <div className={`flex aspect-square flex-col items-center justify-center gap-3 rounded-[28px] border ${card}`}>
      <p className={`text-[13px] ${muted}`}>{t('practicePick')}</p>
      <button type="button" onClick={() => void newPractice(level)} className="ps-cta rounded-2xl px-6 py-3 text-[14px] font-black text-[#140f33]">{t('newBoard')}</button>
    </div>
  ) : (
    <>{meCard}{openBanner}<SnugLobby t={t} lobby={lobby} signedIn={!!user} busy={busy} selected={selected} onSelect={setSelected} onStart={ask} signIn={signIn} /></>
  );

  return (
    <div className={`relative min-h-screen overflow-hidden ${ink}`}>
      <SnugSky />
      <div className="relative z-10">
        {header}
        <main className="relative px-3 py-4 sm:px-5 sm:py-6">
          <div className="relative mx-auto grid w-full max-w-[1100px] gap-4 lg:grid-cols-[minmax(0,560px)_340px] lg:justify-center">
            {/* the map list on desktop: an ad in the empty right margin. Gone while a board is open; the other tabs open one. */}
            {tab === 'challenge' && !run && user && <SideStickyAd clear />}
            <div className="min-w-0">
              {tabs}
              {levelPicker}
              {body}
            </div>
            <PlayAreaAd grid tone="dark" bar="#070d26" />
            <aside className="space-y-4">{rankingPanel}{tips}</aside>
          </div>
        </main>
      </div>
      {confirm && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label={t('confirmTitle')} onClick={() => setConfirm(null)}>
          <div className="ps-rise w-full max-w-[400px] rounded-[26px] border border-[#b49bff]/35 bg-[#100d36] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <h2 className="text-[19px] font-black tracking-[-0.03em] text-white">{t('confirmTitle')}</h2>
              <button type="button" onClick={() => setConfirm(null)} aria-label={t('close')} className="text-white/45"><X size={18} /></button>
            </div>
            <ul className="mt-3 space-y-2 text-[13px] leading-5 text-white/75">
              <li className="flex gap-2"><Timer size={15} className="mt-0.5 shrink-0 text-[#b49bff]" /><span className="break-keep">{t('confirmClock')}</span></li>
              <li className="flex gap-2"><Flag size={15} className="mt-0.5 shrink-0 text-[#b49bff]" /><span className="break-keep">{t('confirmOnce')}</span></li>
              <li className="flex gap-2"><Crown size={15} className="mt-0.5 shrink-0 text-[#ffd23e]" /><span className="break-keep">{confirm.holder ? t('confirmSteal', { name: confirm.holder, time: fmtMs(confirm.holderMs ?? 0) }) : t('confirmClaim')}</span></li>
              {lobby?.open && lobby.open.map !== confirm.id && <li className="flex gap-2 text-[#ff9db0]"><X size={15} className="mt-0.5 shrink-0" /><span className="break-keep">{t('confirmLeaves')}</span></li>}
            </ul>
            <button type="button" disabled={busy} onClick={() => void begin(confirm)} className="ps-cta mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-[#140f33]"><Play size={17} className="fill-current" />{t('confirmGo')}</button>
          </div>
        </div>
      )}
      {toast && <p className="pointer-events-none fixed inset-x-0 bottom-6 z-[95] mx-auto w-fit max-w-[90%] rounded-full bg-black/85 px-4 py-2 text-center text-[12.5px] font-bold text-white shadow-lg">{toast}</p>}
    </div>
  );
}

type T = ReturnType<typeof useTranslations<'PuzzleSnug'>>;

/** Under the board once a challenge run is over: what the server made of it. */
function ChallengeResult({ t, outcome, ms, prevRank, cta, btn, chip, card, muted, onList }: {
  t: T; outcome: SnugOutcome | null; ms: number; prevRank: number | null; cta: string; btn: string; chip: string; card: string; muted: string; onList: () => void;
}) {
  const o = outcome && outcome.ok ? outcome : null;
  const why = outcome && !outcome.ok ? outcome.why : null;
  let title: string, lead: string, tone: 'gold' | 'win' | 'plain' | 'bad' = 'plain';
  if (why === 'giveup') { title = t('resGiveup'); lead = t('resGiveupLead'); tone = 'bad'; }
  else if (!o) { title = t('resRejected'); lead = why === 'network' || why === 'offline' ? t('offline') : t('resRejectedLead'); tone = 'bad'; }
  else if (o.flag) { title = t('resFlagged'); lead = t('resFlaggedLead'); tone = 'bad'; }
  else if (o.won && o.stolen) { title = t('resStolen', { name: o.rival ?? '' }); lead = t('resStolenLead', { time: fmtMs(o.ms), prev: fmtMs(o.prevMs ?? 0), p: o.points }); tone = o.hole ? 'gold' : 'win'; }
  else if (o.won) { title = o.hole ? t('resHoleClaim') : t('resClaim'); lead = t('resClaimLead', { time: fmtMs(o.ms), p: o.points }); tone = o.hole ? 'gold' : 'win'; }
  else if (o.prevMs !== null && o.prevMs === o.ms) { title = t('resTie'); lead = t('resTieLead', { time: fmtMs(o.ms) }); }
  else { title = t('resSlower'); lead = t('resSlowerLead', { time: fmtMs(o.ms), holder: o.map?.holder ?? '', h: fmtMs(o.prevMs ?? 0) }); }
  const rankMoved = !!o?.won && !!o.rank && (prevRank ?? o.prevRank) !== o.rank;
  const from = prevRank ?? o?.prevRank ?? null;
  return (
    <div className={`ps-rise mt-3 rounded-[22px] border p-4 ${tone === 'gold' ? 'ps-hole-card border-transparent' : card}`}>
      <div className="flex items-start gap-3">
        {o?.won ? <PsIconStone id="psres" name={title} size={52} tier={o.hole ? 'hole' : o.ms < 60_000 ? 'flash' : '1'} /> : (
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone === 'bad' ? 'bg-[#ff2d55]/20 text-[#ff7a92]' : 'bg-white/10 text-white'}`}>{tone === 'bad' ? <Flag size={20} /> : <Check size={22} />}</div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="break-keep text-[18px] font-black tracking-[-0.03em] text-white">{title}</h3>
          <p className={`mt-0.5 break-keep text-[12.5px] leading-5 ${muted}`}>{lead}</p>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-1.5 text-center">
        {[[t('statTime'), fmtMs(o?.ms ?? ms)], [t('statBeat'), o?.prevMs ? fmtMs(o.prevMs) : '—'], [t('statPoints'), o ? `${o.myPoints}` : '—']].map(([k, v]) => (
          <div key={k} className={`rounded-xl border px-1 py-2 ${chip}`}><dt className={`text-[10px] font-bold ${muted}`}>{k}</dt><dd className="font-mono text-[16px] font-black text-white">{v}</dd></div>
        ))}
      </dl>
      <ResultAd placement="puzzle" className="mt-1" />
      <div className="flex flex-wrap gap-1.5">
        <button type="button" onClick={onList} className={o?.won ? cta : btn}><List size={15} />{t('toMaps')}</button>
      </div>
      <GuideNudge path="/puzzle-snug" className="mt-2" lost={why === 'giveup'} clear={o && !o.flag && !o.stolen ? { game: 'puzzle_snug', level: o.hole ? 'hole' : 'normal', ms: o.ms } : null} />
      {o && o.maps > 0 && (
        <p className="mt-2 flex items-center justify-center gap-2 text-center text-[11.5px] font-black text-[#cfc4ff]">
          {t('resStanding', { p: o.myPoints, maps: o.maps })}
          {rankMoved ? <span className="inline-flex items-center gap-0.5 rounded-full bg-[#7bff9e]/15 px-2 py-0.5 text-[#7bff9e]"><TrendingUp size={11} />{from ? t('rankMove', { from, to: o.rank ?? 0 }) : t('rankNew', { to: o.rank ?? 0 })}</span>
            : o.rank ? <span className="text-white/50">{t('rankN', { n: o.rank })}</span> : null}
        </p>
      )}
      {o && o.badges.length > 0 && <p className="ps-pop mt-2 text-center text-[12px] font-black text-[#ffd76a]">{t('resBadges', { n: o.badges.length })}</p>}
      <GameReviews game="puzzle_snug" className="mt-4" />
    </div>
  );
}
