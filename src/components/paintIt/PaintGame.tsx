"use client";

// Paint it — push the painter; they slide until a wall stops them and every cell on the way takes the paint. Paint it all.
//   챌린지: 33 maps every KST day (30 어려움 + 3 은하), the same for everybody, shown as a road of stars. The best score owns a
//           map (time + 5 s per push over the target); a better one takes it. A member's record on a map is their first
//           completed run: the server starts the clock when the map is first shown and it keeps running if they leave.
//           After that the map can be played again for fun. Past days stay open, unranked.
//   연습: endless boards of four levels made in this browser, no sign-in, best scores kept here.
//   튜토리얼: five little boards (PaintTutorial).
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft, CalendarDays, Check, CircleAlert, Clock, Crown, Flag, GraduationCap, Loader2, Play, RotateCcw, Sparkles, Swords, Timer, TrendingUp,
  Trophy, Undo2, Volume2, VolumeX, Waypoints, X, Music, Music2,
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
import { Stone } from '@/components/StoneAvatar';
import { MomentCard } from '@/components/MomentShare';
import PlayAreaAd from '@/components/PlayAreaAd';
import SideStickyAd from '@/components/SideStickyAd';
import { checkNewIcons } from '@/components/IconUnlock';
import { useFocusPlay } from '@/components/focus/focusStore';
import { announceGameFinished } from '@/lib/gameFinished';
import { offerPush } from '@/lib/push/offer';
import { scoreOf, type Board } from '@/lib/paint/engine';
import { makePractice } from '@/lib/paint/practice';
import {
  PRACTICE_LEVELS, TUTORIAL_KEY, countPaintPlay, dayLabel, fmtMs, paintDays, paintFinish, paintLobby, paintStart, readBest, saveBest,
  type PaintDay, type PaintLobby as Lobby, type PaintMap, type PaintOutcome, type PaintRun, type PracticeLevel,
} from '@/lib/paintApi';
import PaintStage, { type PaintCtl } from './PaintStage';
import PaintRoute from './PaintRoute';
import PaintTutorial, { PaintHelp } from './PaintTutorial';
import { PaIconStone } from './PaintIcons';
import { PaintSky } from './PaintSky';
import { usePaintMusic } from './paintMusic';
import { painterSvg, toDataUrl } from './look';
import { paintSoundOn, play, setPaintSound, wakePaintSound } from './paintSound';
import type { Push, StageInfo } from './stage';

type Tab = 'challenge' | 'practice' | 'tutorial';
type Phase = 'idle' | 'loading' | 'play' | 'sending' | 'done';
type Practice = { level: PracticeLevel; board: Board; target: number };
const LEVEL_KEY = 'puzzlthink_paint_level';
const readLs = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const writeLs = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* optional */ } };
const modeOf = (m: string | null): Tab => (m === 'practice' ? 'practice' : m === 'tutorial' ? 'tutorial' : 'challenge');
const clockNow = () => performance.now();
const PAINTER = toDataUrl(painterSvg({ eyes: 'happy', p: 'ttl' }));
const LOST = toDataUrl(painterSvg({ eyes: 'worry', color: '#8a95d6', p: 'lst' }));
const EMPTY: StageInfo = { pushes: 0, left: 0, total: 0, done: false, stuck: false, brush: 0 };

export default function PaintGame() {
  const t = useTranslations('PaintIt');
  const tc = useTranslations('Common');
  const ts = useTranslations('ShareEvent');
  const en = useLocale() === 'en';
  const params = useSearchParams();
  const { user, ready: authReady } = useAuth();
  const [tab, setTab] = useState<Tab>(modeOf(params.get('mode')));
  const [sound, setSound] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  // challenge
  const [day, setDay] = useState<string | null>(null);      // null = today
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [lobbyErr, setLobbyErr] = useState<string | null>(null);   // the road could not be read: said in its place, with a button
  const [days, setDays] = useState<PaintDay[] | null>(null);
  const [linkMap] = useState(() => Number(params.get('map')) || null); // ?map=: one stop of today's road (a notification)
  const [confirm, setConfirm] = useState<PaintMap | null>(null);
  const [busy, setBusy] = useState(false);
  const [run, setRun] = useState<PaintRun | null>(null);
  // the server's clock for this run: its elapsed time when paint_start answered, and when that was here (performance.now)
  const [base, setBase] = useState({ ms: 0, at: 0 });
  const [outcome, setOutcome] = useState<PaintOutcome | null>(null);
  const [fun, setFun] = useState(false);                     // a finished map played again for fun
  // practice
  const [level, setLevel] = useState<PracticeLevel>('easy');
  const [practice, setPractice] = useState<Practice | null>(null);
  const [best, setBest] = useState<Partial<Record<PracticeLevel, number>>>({});
  const [newBest, setNewBest] = useState(false);
  const making = useRef<{ cancelled: boolean } | null>(null);
  // play
  const [phase, setPhase] = useState<Phase>('idle');
  const [clock, setClock] = useState(0);
  const [round, setRound] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [info, setInfo] = useState<StageInfo>(EMPTY);
  const [shown, setShown] = useState(false);                 // the picture's celebration has played: the result may come up
  const [helping, setHelping] = useState(false);             // the help window is open: its boards take the keys
  const [doneMs, setDoneMs] = useState(0);
  const [donePushes, setDonePushes] = useState(0);
  const ctl = useRef<PaintCtl>(null);
  const finishing = useRef(false);
  const rankRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const playRef = useRef<HTMLDivElement>(null);

  const inChallenge = tab === 'challenge' && !!run;
  const inPractice = tab === 'practice' && !!practice;
  const playing = phase === 'play' && (inChallenge || inPractice);
  const music = usePaintMusic(playing, !shown && (phase === 'sending' || phase === 'done'));
  useFocusPlay(playing && info.pushes > 0, false);

  useEffect(() => {
    setSound(paintSoundOn()); // eslint-disable-line react-hooks/set-state-in-effect
    setBest(readBest());
    const lv = readLs(LEVEL_KEY);
    if (lv && (PRACTICE_LEVELS as string[]).includes(lv)) setLevel(lv as PracticeLevel);
    if (!params.get('mode') && !readLs(TUTORIAL_KEY)) setTab('tutorial');
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const showToast = useCallback((text: string) => { setToast(text); window.setTimeout(() => setToast((x) => (x === text ? null : x)), 2800); }, []);
  const errText = useCallback((e: string) => (e.includes('rate') ? t('errRate') : e.includes('sign_in') ? t('signInLead') : e.includes('not_found') ? t('errNotFound')
    : e.includes('not_ready') ? t('errNotReady') : e === 'network' || e === 'offline' ? t('offline') : t('error')), [t]);

  // ── the lobby ──
  const loadLobby = useCallback(async (d: string | null) => {
    const r = await paintLobby(d);
    if (r.data) { setLobby(r.data); setLobbyErr(null); }
    else if (r.error) { setLobbyErr(errText(r.error)); showToast(errText(r.error)); }
  }, [errText, showToast]);
  useEffect(() => {
    if (!authReady) return;
    void loadLobby(day); // eslint-disable-line react-hooks/set-state-in-effect
  }, [authReady, user?.id, day, loadLobby]);
  const finished = lobby?.maps.filter((m) => m.my?.state === 'done').length ?? 0;
  useEffect(() => {
    if (!authReady || tab !== 'challenge') return;
    void paintDays().then((r) => setDays(r.data ?? []));
  }, [authReady, user?.id, tab, lobby?.cleared, finished]);

  // ── the clock: the server's for a challenge run (it keeps running while away), this page's for practice ──
  useEffect(() => {
    if (phase !== 'play') return;
    const tick = () => setElapsed(run && tab === 'challenge' && !fun ? base.ms + clockNow() - base.at : clockNow() - clock);
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [phase, run, base, clock, tab, fun]);

  // a board opened from far down the road (or from the result card) must be on screen at once: its clock is running
  useEffect(() => {
    const el = playRef.current;
    if (!el || round === 0) return;
    const r = el.getBoundingClientRect();
    // from the page's top (the header, the banner) when the whole board shows from there; else just as far down as it takes
    const from = r.top + window.scrollY, over = r.bottom + window.scrollY + 8 - window.innerHeight;
    window.scrollTo({ top: Math.max(0, Math.min(over, from - 12)), behavior: 'instant' });
  }, [round]);

  // once the celebration on the board has played, bring the result card up
  const ended = phase === 'done' && shown;
  useEffect(() => {
    if (!ended) return;
    const id = window.setTimeout(() => {
      // just far enough to read the card: the finished picture, the prize, stays at least half on screen
      const top = resultRef.current?.getBoundingClientRect().top, pic = playRef.current?.getBoundingClientRect();
      if (top === undefined || !pic) return;
      const by = Math.min(top - window.innerHeight * 0.42, pic.bottom - pic.height * 0.5);
      if (by > 0) window.scrollBy({ top: by, behavior: 'smooth' });
    }, 350);
    return () => window.clearTimeout(id);
  }, [ended]);

  const switchTab = (m: Tab) => {
    setTab(m);
    const u = new URL(window.location.href);
    u.searchParams.set('mode', m); u.searchParams.delete('map');
    window.history.replaceState(null, '', u);
    if (m === 'practice' && !practice) void newPractice(level);
  };

  // ── challenge ──
  const begin = async (m: PaintMap) => {
    if (!user) { showToast(t('signInLead')); return; }
    setConfirm(null); setBusy(true); setPhase('loading'); setOutcome(null); setFun(false);
    const r = await paintStart(m.id);
    setBusy(false);
    if (!r.data) { setPhase('idle'); showToast(errText(r.error ?? '')); void loadLobby(day); return; }
    const v = r.data;
    setBase({ ms: Math.max(0, v.now - v.startedAt), at: clockNow() });
    setRun(v); setFun(v.over); setClock(clockNow()); setRound((x) => x + 1); setInfo(EMPTY); setShown(false); setPhase('play');
    finishing.current = false;
    if (!v.over && !m.my) countPaintPlay();
    if (v.over) showToast(t('funNote'));
  };
  const ask = (m: PaintMap) => { if (m.my) void begin(m); else if (!user) showToast(t('signInLead')); else setConfirm(m); };

  // called at the last push itself: the clock stops and the run is sent while the picture celebrates
  const onSolvedChallenge = async (pushes: Push[]) => {
    if (!run || finishing.current) return;
    finishing.current = true;
    setDonePushes(pushes.length);
    if (fun) { setDoneMs(clockNow() - clock); setPhase('done'); announceGameFinished('win', 2400); return; }
    setDoneMs(base.ms + clockNow() - base.at);
    await send(pushes);
  };
  const unsent = useRef<Push[]>([]);
  const send = async (pushes: Push[]) => {
    if (!run) return;
    unsent.current = pushes;
    setPhase('sending');
    let r = await paintFinish(run.id, pushes);
    // a dropped connection must not lose the run: the server takes the same finish only once
    for (let k = 0; k < 4 && r.error && !/rate|sign_in|not_found|not_ready/.test(r.error); k++) {
      await new Promise((ok) => window.setTimeout(ok, 700 * (k + 1)));
      r = await paintFinish(run.id, pushes);
    }
    const o = r.data;
    setOutcome(o ?? { ok: false, why: r.error ?? 'network' });
    setPhase('done');
    if (o?.ok) {
      setDoneMs(o.ms);
      if (o.badges.length) checkNewIcons(3600);
      announceGameFinished(o.won ? 'win' : 'loss', 2600);
      // the day's last map: whether to be told when the next ones open
      const last = !!lobby && lobby.maps.every((m) => m.my || m.id === run.map.id);
      offerPush([...(o.won ? ['map-taken' as const] : []), ...(last ? ['maps-done' as const] : [])], 2600);
    }
    void loadLobby(day);
  };
  const toLobby = () => { setRun(null); setOutcome(null); setPhase('idle'); setFun(false); void loadLobby(day); };
  const nextMap = () => {
    if (!lobby) return toLobby();
    const i = lobby.maps.findIndex((m) => m.id === run?.map.id);
    const after = [...lobby.maps.slice(i + 1), ...lobby.maps.slice(0, i)].find((m) => !m.my);
    if (after) { setRun(null); setOutcome(null); setConfirm(after); setPhase('idle'); } else toLobby();
  };

  // ── practice ──
  const newPractice = async (lv: PracticeLevel) => {
    setLevel(lv); writeLs(LEVEL_KEY, lv);
    if (making.current) making.current.cancelled = true;
    const stop = { cancelled: false };
    making.current = stop;
    setPhase('loading'); setPractice(null); setNewBest(false);
    const p = await makePractice(lv, undefined, stop);
    if (stop.cancelled) return;
    if (!p) { setPhase('idle'); showToast(t('error')); return; }
    setPractice({ level: lv, board: p.board, target: p.target });
    setClock(clockNow()); setRound((x) => x + 1); setInfo(EMPTY); setShown(false); setPhase('play');
    countPaintPlay();
  };
  const onSolvedPractice = (pushes: Push[]) => {
    const ms = clockNow() - clock;
    setDoneMs(ms); setDonePushes(pushes.length); setPhase('done');
    if (practice) { const sc = scoreOf(ms, pushes.length, practice.target); const nb = saveBest(practice.level, Math.round(sc)); setNewBest(nb); if (nb) setBest(readBest()); }
    announceGameFinished('win', 2400);
  };
  const again = () => { setClock(clockNow()); setRound((x) => x + 1); setInfo(EMPTY); setShown(false); setPhase('play'); setNewBest(false); finishing.current = false; };

  // ── what is drawn ──
  const muted = 'text-white/60';
  const chip = 'border-white/12 bg-white/[0.06]';
  const card = 'border-white/10 bg-[#0d1233]/80';
  const btn = `flex flex-1 items-center justify-center gap-1.5 rounded-2xl border py-3 text-[13px] font-black text-white transition active:scale-[0.97] disabled:opacity-35 ${chip}`;
  const cta = 'pa-cta flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-[14px] font-black text-white transition active:scale-[0.97]';

  const header = (
    <header className="relative z-10 flex min-h-14 items-center justify-between gap-2 border-b border-white/10 bg-[#070a24]/75 px-3 py-2 backdrop-blur md:px-6">
      <div className="flex min-w-[92px] shrink-[1000] items-center gap-2 overflow-hidden">
        <GameBackLink href="/paint-it" className={`flex shrink-0 items-center gap-2 text-sm font-bold ${muted} hover:opacity-100`}><ArrowLeft size={17} /><span className="hidden sm:inline">PUZZLTHINK</span></GameBackLink>
        <span className="hidden h-5 w-px shrink-0 bg-white/15 sm:block" />
        <h1 className="min-w-0 truncate text-[16px] font-black tracking-[-0.04em] text-white sm:text-[18px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={PAINTER} alt="" aria-hidden className={`mr-1.5 inline-block ${inChallenge || inPractice ? 'max-[359px]:hidden' : 'max-[429px]:hidden'} h-[30px] w-[23px] -translate-y-[3px] align-middle`} />{t('title')}
        </h1>
      </div>
      <div className="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <PaintHelp t={t} onOpen={setHelping} />
        <GameUpdates game="paint_it" /><BugReport dark />
        <button type="button" aria-label={t(sound ? 'soundOff' : 'soundOn')} title={t(sound ? 'soundOff' : 'soundOn')} aria-pressed={sound}
          onClick={() => { const v = !sound; setSound(v); setPaintSound(v); wakePaintSound(); if (v) play('nudge'); }}
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${chip} ${muted}`}>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />}</button>
        <button type="button" data-music-toggle aria-label={t(music.on ? 'musicOff' : 'musicOn')} title={`${t(music.on ? 'musicOff' : 'musicOn')} · ${t('musicCredit')}`} aria-pressed={music.on} onClick={music.toggle}
          className={`relative flex h-8 w-8 items-center justify-center rounded-lg border ${chip} ${music.on ? 'text-[#cfc4ff]' : 'text-white/35'}`}>
          {music.on ? <Music2 size={15} /> : <Music size={15} />}{!music.on && <span aria-hidden className="absolute h-[1.5px] w-5 rotate-45 rounded bg-white/45" />}
        </button>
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
            className={`flex min-w-0 items-center justify-center gap-1 rounded-xl px-1 py-2 text-[12.5px] font-black tracking-[-0.02em] transition ${on ? 'pa-tab-on text-white' : muted}`}>
            <Icon size={14} className="hidden shrink-0 min-[400px]:block" /><span className="truncate">{t(`tab.${m}`)}</span>
          </button>
        );
      })}
    </div>
  );

  // ── the strip over a board ──
  const target = inChallenge ? run!.target : practice?.target ?? 0;
  const shownMs = phase === 'done' ? doneMs : elapsed;
  const over = Math.max(0, info.pushes - target);
  const mapName = (m: PaintMap) => (m.level === 'galaxy' ? t('galaxyN', { n: m.slot - (lobby?.maps.filter((x) => x.level === 'hard').length || 30) }) : t('mapName', { n: m.slot }));
  const toBeat = inChallenge && !fun ? (run!.map.holderScore !== null && !run!.map.mine ? t('toBeat', { s: fmtMs(run!.map.holderScore) }) : run!.map.holder ? '' : t('firstOwner'))
    : inPractice && best[practice!.level] ? t('bestShort', { s: fmtMs(best[practice!.level]!) }) : '';
  const strip = (inChallenge || inPractice) ? (
    <div className="mb-2">
      <div className="flex min-h-[28px] items-center gap-2">
        {inChallenge && <button type="button" onClick={toLobby} className={`flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-black ${chip} ${muted}`}><Waypoints size={13} />{t('toRoute')}</button>}
        <p className="min-w-0 flex-1 truncate text-[12.5px] font-black text-white/85">
          {inChallenge ? `${mapName(run!.map)} · ${dayLabel(run!.map.day)}${fun ? ` · ${t('funTag')}` : ''}` : `${t('practice')} · ${t(`level.${practice!.level}`)}`}
        </p>
        {toBeat && <p className="shrink-0 font-mono text-[11px] font-bold text-white/55">{toBeat}</p>}
      </div>
      {/* what is left to paint, large; the rest small beside it */}
      <div className="mt-1 flex items-end gap-4">
        <p className="flex items-baseline gap-1.5"><span className={`font-mono text-[28px] font-black leading-8 ${info.left > 0 && info.left <= 3 ? 'text-[#ffd76a]' : 'text-white'}`}>{info.total ? info.left : ''}</span><span className="text-[11.5px] font-bold text-white/60">{t('cellsLeft')}</span></p>
        <p className="pb-[3px] text-[12px] font-bold text-white/60">{t('pushes')} <b className={`font-mono text-[15px] ${over ? 'text-[#ff9fcb]' : 'text-white'}`}>{info.pushes}</b><span className="font-mono">/{target}</span>{over ? <span className="ml-1 text-[#ff9fcb]">+{over * 5}{t('sec')}</span> : null}</p>
        <p className="ml-auto flex items-center gap-1 font-mono text-[19px] font-black leading-7 text-white"><Timer size={14} className="text-white/55" />{fmtMs(shownMs)}</p>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden><div className="h-full origin-left rounded-full bg-[linear-gradient(90deg,#79ecff,#cbaaff,#ff9ed2)] transition-transform duration-200" style={{ transform: `scaleX(${info.total ? 1 - info.left / info.total : 0})` }} /></div>
    </div>
  ) : null;

  const board = inChallenge ? (
    <div className="relative">
      <PaintStage key={`c${run!.id}-${round}`} ref={ctl} board={run!.board} live={phase === 'play'} keys={!helping} clock={() => (fun ? clockNow() - clock : base.ms + clockNow() - base.at)}
        onChange={setInfo} onSolved={(p) => void onSolvedChallenge(p)} onDone={() => setShown(true)} label={t('boardLabel')} />
      {phase === 'sending' && shown && <div className="pointer-events-none absolute inset-x-0 top-3 mx-auto flex w-fit items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-[12.5px] font-bold text-white"><Loader2 size={14} className="animate-spin" />{t('checking')}</div>}
    </div>
  ) : inPractice ? (
    <PaintStage key={`p${round}`} ref={ctl} board={practice!.board} live={phase === 'play'} keys={!helping} clock={() => clockNow() - clock}
      onChange={setInfo} onSolved={onSolvedPractice} onDone={() => setShown(true)} label={t('boardLabel')} />
  ) : null;

  const controls = (inChallenge || inPractice) && !ended ? (
    <>
      <div className="mt-3 flex gap-1.5">
        <button type="button" onClick={() => { wakePaintSound(); ctl.current?.undo(); }} disabled={info.pushes === 0 || phase !== 'play'} className={`${btn} ${info.stuck ? 'pa-nudge !border-[#ffd76a] !bg-[#ffd76a]/15' : ''}`}><Undo2 size={15} />{t('undo')}</button>
        <button type="button" onClick={() => { wakePaintSound(); ctl.current?.restart(); }} disabled={info.pushes === 0 || phase !== 'play'} className={btn}><RotateCcw size={14} />{t('restart')}</button>
        {inPractice && <button type="button" onClick={() => void newPractice(level)} disabled={phase !== 'play'} className={btn}><Sparkles size={14} />{t('newBoard')}</button>}
      </div>
      <p role="status" className="mt-2 flex min-h-[20px] items-center justify-center gap-1.5 text-center text-[12.5px] font-bold text-[#ffd98a]">{info.stuck && phase === 'play' && <><CircleAlert size={14} className="shrink-0" />{t('stuck')}</>}</p>
    </>
  ) : null;
  const keysHint = phase === 'play' && (inChallenge || inPractice) && <p className="mt-1 hidden text-center text-[11px] text-white/40 md:block">{t('keysHint')}</p>;

  const result = ended ? (
    inChallenge ? (
      <ChallengeResult t={t} outcome={fun ? null : outcome} fun={fun} ms={doneMs} pushes={donePushes} target={target} cta={cta} btn={btn} chip={chip} card={card} muted={muted}
        onResend={() => void send(unsent.current)} onRoute={toLobby} onNext={nextMap} onAgain={() => { setFun(true); again(); }}
        share={(o) => ({ kind: 'clear' as const, game: 'paint-it', url: `/${en ? 'en' : 'ko'}/paint-it`, text: ts('momentTimed', { game: tc('paintIt'), detail: mapName(run!.map), time: fmtMs(o.score) }) })} />
    ) : inPractice ? (
      <div className={`pa-rise mt-3 rounded-[22px] border p-4 ${card}`}>
        <div className="flex items-start gap-3">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${newBest ? 'bg-[#ffd23e] text-[#1d1606]' : 'bg-[#8f6bff] text-white'}`}>{newBest ? <Trophy size={22} /> : <Check size={22} />}</div>
          <div className="min-w-0 flex-1">
            <h3 className="text-[18px] font-black tracking-[-0.03em] text-white">{newBest ? t('resBest') : donePushes <= target ? t('resPerfect') : t('resDone')}</h3>
            <p className={`mt-0.5 break-keep text-[12.5px] leading-5 ${muted}`}>{donePushes <= target ? t('resPerfectLead', { n: target }) : t('resOverLead', { n: donePushes, target, s: (donePushes - target) * 5 })}</p>
          </div>
        </div>
        <ScoreGrid t={t} ms={doneMs} pushes={donePushes} target={target} chip={chip} muted={muted} extra={[t('statBest'), best[practice!.level] ? fmtMs(best[practice!.level]!) : '—']} />
        <ResultAd placement="puzzle" className="mt-1" />
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => void newPractice(level)} className={cta}><Sparkles size={15} />{t('newBoard')}</button>
          <button type="button" onClick={again} className={btn}><RotateCcw size={14} />{t('again')}</button>
        </div>
        <GameReviews game="paint_it" className="mt-4" />
        <MomentCard className="mt-4" moment={newBest
          ? { kind: 'record', game: 'paint-it', url: `/${en ? 'en' : 'ko'}/paint-it`, text: ts('momentRecord', { game: `${tc('paintIt')} ${t(`level.${practice!.level}`)}`, score: fmtMs(scoreOf(doneMs, donePushes, target)) }) }
          : { kind: 'clear', game: 'paint-it', url: `/${en ? 'en' : 'ko'}/paint-it`, text: ts('momentTimed', { game: tc('paintIt'), detail: t(`level.${practice!.level}`), time: fmtMs(scoreOf(doneMs, donePushes, target)) }) }} />
      </div>
    ) : null
  ) : null;

  const levelPicker = tab === 'practice' && (
    <div className="mb-3 grid grid-cols-4 gap-1">
      {PRACTICE_LEVELS.map((lv) => (
        <button key={lv} type="button" onClick={() => void newPractice(lv)} aria-pressed={level === lv}
          className={`rounded-xl border px-1 py-1.5 text-center transition ${level === lv ? 'border-[#b79bff]/80 bg-[#8f6bff]/25' : chip}`}>
          <span className={`block text-[12px] font-black ${level === lv ? 'text-white' : 'text-white/70'}`}>{t(`level.${lv}`)}</span>
          <span className="block font-mono text-[9.5px] font-bold text-white/45">{t(`levelSize.${lv}`)}</span>
        </button>
      ))}
    </div>
  );

  // ── challenge lobby parts ──
  const opensLabel = lobby?.opensOn ? dayLabel(lobby.opensOn) : '';
  const viewing = lobby?.day ?? null;
  const isToday = !!lobby && lobby.day === lobby.today;
  const dayStrip = lobby?.open && days && days.length > 0 && (
    <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {days.map((d) => {
        const on = viewing === d.day;
        return (
          <button key={d.day} type="button" onClick={() => setDay(d.day === lobby.today ? null : d.day)} aria-pressed={on}
            className={`flex shrink-0 flex-col items-center rounded-xl border px-2.5 py-1 ${on ? 'border-[#b79bff]/70 bg-[#8f6bff]/18 text-white' : `${chip} text-white/70`}`}>
            <span className="text-[11.5px] font-black">{d.day === lobby.today ? t('today') : dayLabel(d.day)}</span>
            <span className="font-mono text-[9.5px] font-bold text-white/50">{d.done}/{d.maps}</span>
          </button>
        );
      })}
    </div>
  );

  const summary = lobby && (
    <div className={`mb-3 rounded-[22px] border p-3.5 ${card}`}>
      <div className="flex items-center gap-3">
        <CalendarDays size={18} className="shrink-0 text-[#b79bff]" />
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-black text-white">{!lobby.open ? t('notOpenTitle') : isToday ? t('todayRoute', { d: dayLabel(lobby.day) }) : t('pastRoute', { d: dayLabel(lobby.day) })}</p>
          <p className={`text-[11.5px] leading-4 ${muted}`}>{!lobby.open ? t('notOpenLead', { d: opensLabel }) : isToday ? <CloseClock t={t} at={lobby.closesAt} now={lobby.now} /> : t('pastLead')}</p>
        </div>
        {lobby.open && <div className="text-right"><p className="font-mono text-[18px] font-black text-white">{lobby.maps.filter((m) => m.my?.state === 'done').length}<span className="text-[12px] text-white/45">/{lobby.maps.length}</span></p><p className={`text-[10px] font-bold ${muted}`}>{t('myStars')}</p></div>}
      </div>
      {/* the day's ranking at a glance: top three and me */}
      {lobby.open && (
        <button type="button" onClick={() => rankRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} className="mt-3 flex w-full items-center gap-2 rounded-2xl bg-white/[0.05] px-2.5 py-2 text-left">
          <Trophy size={15} className="shrink-0 text-[#ffd23e]" />
          <span className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
            {lobby.ranking.slice(0, 3).map((r) => (
              <span key={r.rank + r.nickname} className="flex min-w-0 items-center gap-1">
                <span className={`font-mono text-[11px] font-black ${r.rank === 1 ? 'text-[#ffd23e]' : 'text-white/60'}`}>{r.rank}</span>
                <span className="min-w-0 max-w-[72px] truncate text-[11.5px] font-black text-white">{r.nickname}</span>
                <span className="font-mono text-[10.5px] font-bold text-[#d9c8ff]">{r.points}</span>
              </span>
            ))}
            {lobby.ranking.length === 0 && <span className={`text-[11.5px] ${muted}`}>{t('rankingEmpty')}</span>}
          </span>
          <span className="shrink-0 rounded-full bg-[#8f6bff]/20 px-2 py-0.5 text-[11px] font-black text-[#dcd0ff]">{lobby.me?.rank ? t('myRank', { n: lobby.me.rank, p: lobby.me.points }) : t('rankingAll')}</span>
        </button>
      )}
      {lobby.winner && isToday && (
        <p className="mt-2 flex items-center gap-1.5 text-[11.5px] font-bold text-white/70"><Crown size={13} className="text-[#ffd23e]" />{t('yesterdayWinner', { d: dayLabel(lobby.winner.day) })}<Stone name={lobby.winner.nickname} stone={lobby.winner.stone} size={18} /><span className="truncate font-black text-white">{lobby.winner.nickname}</span></p>
      )}
    </div>
  );

  const signIn = authReady && !user && (
    <div className={`mb-3 flex items-center gap-3 rounded-2xl border px-3 py-2.5 ${card}`}>
      <Swords size={18} className="shrink-0 text-[#b79bff]" />
      <p className="min-w-0 flex-1 text-[12px] font-bold leading-5 text-white">{t('signInLead')}</p>
      <AuthButton source="paint_it" />
    </div>
  );

  const rankingPanel = (
    <section ref={rankRef} className={`scroll-mt-4 rounded-[22px] border p-4 ${card}`}>
      <h2 className="mb-1 flex items-center gap-1.5 text-[14px] font-black text-white"><Crown size={15} className="text-[#ffd23e]" />{lobby && !isToday ? t('rankingPast', { d: dayLabel(lobby.day) }) : t('rankingTitle')}</h2>
      <p className={`mb-2.5 text-[11px] leading-4 ${muted}`}>{t('rankingNote')}</p>
      {!lobby ? <p className={`py-3 text-center text-[12px] ${muted}`}>…</p> : lobby.ranking.length === 0 ? <p className={`py-3 text-center text-[12px] ${muted}`}>{t('rankingEmpty')}</p> : (
        <ol className="space-y-1">
          {lobby.ranking.map((r) => (
            <li key={r.rank + r.nickname} className={`flex items-center gap-2 rounded-xl px-2 py-1.5 ${r.me ? 'bg-[#8f6bff]/15' : ''}`}>
              <span className={`w-5 text-center font-mono text-[12px] font-black ${r.rank <= 3 ? 'text-[#ffd23e]' : 'text-white/50'}`}>{r.rank}</span>
              <Stone name={r.nickname} stone={r.stone} size={22} />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-white">{r.nickname}</span>
              <span className="font-mono text-[12px] font-black text-[#d9c8ff]">{r.points}{t('pt')}</span>
              <span className="w-14 text-right font-mono text-[10.5px] text-white/40">{t('starsShort', { n: r.maps })}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3">
        <PaIconStone id="park1" tier="first" size={34} />
        <p className="min-w-0 flex-1 break-keep text-[11px] leading-4 text-white/65">{t('iconFirstNote')}</p>
      </div>
    </section>
  );

  const tips = (
    <section className={`rounded-[22px] border p-4 ${card}`}>
      <h2 className="mb-2 text-[14px] font-black text-white">{t('tipsTitle')}</h2>
      <ul className="space-y-1.5 text-[12px] leading-5 text-white/70">
        {(['t1', 't2', 't3', 't4', 't5'] as const).map((k) => <li key={k} className="flex gap-1.5"><span className="text-[#b79bff]">✦</span><span className="break-keep">{t(`tips.${k}`)}</span></li>)}
      </ul>
      <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-3">
        <PaIconStone id="paclr1" tier="clear" size={34} />
        <p className="min-w-0 flex-1 break-keep text-[11px] leading-4 text-white/65">{t('iconClearNote')}</p>
      </div>
      <p className="mt-3 text-[10.5px] leading-4 text-white/40">{t('musicCredit')}</p>
    </section>
  );

  const route = lobby && (
    <PaintRoute key={lobby.day} t={t} maps={lobby.open ? lobby.maps : []} preview={!lobby.open} show={linkMap} busy={busy} onPick={ask}
      onRanking={() => rankRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
  );

  const body = tab === 'tutorial' ? (
    <PaintTutorial t={t} onPractice={() => switchTab('practice')} onChallenge={() => switchTab('challenge')} />
  ) : (inChallenge || inPractice) ? (
    <><div ref={playRef} className="scroll-mt-3">{strip}{board}</div>{controls}{keysHint}<div ref={resultRef} className="scroll-mb-4">{result}</div></>
  ) : phase === 'loading' ? (
    <div className={`flex aspect-[8/9] flex-col items-center justify-center gap-3 rounded-[28px] border ${card}`}><div className="pa-loader" /><p className={`text-[12px] ${muted}`}>{tab === 'practice' ? t('making') : t('loading')}</p></div>
  ) : tab === 'practice' ? (
    <div className={`flex aspect-[8/9] flex-col items-center justify-center gap-3 rounded-[28px] border ${card}`}>
      <p className={`text-[13px] ${muted}`}>{t('practicePick')}</p>
      <button type="button" onClick={() => void newPractice(level)} className="pa-cta rounded-2xl px-6 py-3 text-[14px] font-black text-white">{t('newBoard')}</button>
    </div>
  ) : (
    <>{signIn}{summary}{dayStrip}{route ?? <div className={`flex aspect-[8/9] flex-col items-center justify-center gap-4 rounded-[28px] border px-6 ${card}`}>{!lobbyErr ? <div className="pa-loader" /> : <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOST} alt="" aria-hidden className="h-[92px] w-[72px]" />
      <p className="break-keep text-center text-[13.5px] font-bold leading-6 text-white/80">{lobbyErr}</p>
      <button type="button" onClick={() => { setLobbyErr(null); void loadLobby(day); }} className="pa-cta flex items-center gap-1.5 rounded-2xl px-6 py-3 text-[14px] font-black text-white"><RotateCcw size={15} />{t('reload')}</button>
    </>}</div>}</>
  );

  const showAside = !(inChallenge || inPractice) || ended;
  return (
    <div className="relative min-h-screen overflow-clip text-white">
      <PaintSky quiet={playing || phase === 'sending'} />
      <div className="relative z-10">
        {header}
        <main className="relative px-3 py-4 sm:px-5 sm:py-6">
          <div className="relative mx-auto grid w-full max-w-[1100px] grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,560px)_340px] lg:justify-center">
            {/* the map list on desktop: an ad in the empty right margin. Gone while a board is open; the other tabs open one. */}
            {tab === 'challenge' && !run && user && <SideStickyAd clear />}
            <div className="min-w-0">
              {/* never above an open challenge board: coming back with the result they would push the picture down */}
              {!inChallenge && tabs}
              {levelPicker}
              {body}
            </div>
            <PlayAreaAd grid tone="dark" />
            <aside className={`space-y-4 ${showAside ? '' : 'hidden lg:block'}`}>{tab === 'challenge' && rankingPanel}{tips}</aside>
          </div>
        </main>
      </div>
      {confirm && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-label={t('confirmTitle')} onClick={() => setConfirm(null)}>
          <div className="pa-rise w-full max-w-[410px] rounded-[26px] border border-[#b79bff]/35 bg-[#11163f] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-black text-[#ff9fcb]">{mapName(confirm)} · {t('targetN', { n: confirm.target })}</p>
                <h2 className="text-[19px] font-black tracking-[-0.03em] text-white">{t('confirmTitle')}</h2>
              </div>
              <button type="button" onClick={() => setConfirm(null)} aria-label={t('close')} className="text-white/45"><X size={18} /></button>
            </div>
            <ul className="mt-3 space-y-2 text-[13px] leading-5 text-white/80">
              <li className="flex gap-2"><Timer size={15} className="mt-0.5 shrink-0 text-[#b79bff]" /><span className="break-keep">{t('confirmClock')}</span></li>
              <li className="flex gap-2"><Clock size={15} className="mt-0.5 shrink-0 text-[#b79bff]" /><span className="break-keep">{t('confirmAway')}</span></li>
              <li className="flex gap-2"><Flag size={15} className="mt-0.5 shrink-0 text-[#b79bff]" /><span className="break-keep">{t('confirmFirst')}</span></li>
              <li className="flex gap-2"><Trophy size={15} className="mt-0.5 shrink-0 text-[#ffd23e]" /><span className="break-keep">{t('confirmScore', { n: confirm.target })}</span></li>
              <li className="flex gap-2"><Crown size={15} className="mt-0.5 shrink-0 text-[#ffd23e]" /><span className="break-keep">{confirm.holder ? t('confirmSteal', { name: confirm.holder, s: fmtMs(confirm.holderScore ?? 0) }) : t('confirmClaim')}</span></li>
              {lobby && !isToday && <li className="flex gap-2 text-[#ffd98a]"><CalendarDays size={15} className="mt-0.5 shrink-0" /><span className="break-keep">{t('confirmPast')}</span></li>}
            </ul>
            <button type="button" disabled={busy} onClick={() => void begin(confirm)} className="pa-cta mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-[15px] font-black text-white"><Play size={17} className="fill-current" />{t('confirmGo')}</button>
          </div>
        </div>
      )}
      {toast && <p className="pointer-events-none fixed inset-x-0 bottom-6 z-[95] mx-auto w-fit max-w-[90%] rounded-full bg-black/85 px-4 py-2 text-center text-[12.5px] font-bold text-white shadow-lg">{toast}</p>}
    </div>
  );
}

type T = ReturnType<typeof useTranslations<'PaintIt'>>;

function CloseClock({ t, at, now: server }: { t: T; at: number; now: number }) {
  // counts down from the server's time when the lobby came (this device's clock may be off)
  const [now, setNow] = useState(server);
  useEffect(() => {
    const t0 = performance.now();
    const id = window.setInterval(() => setNow(server + performance.now() - t0), 1000);
    return () => window.clearInterval(id);
  }, [server]);
  const left = Math.max(0, at - now), h = Math.floor(left / 3600000), m = Math.floor((left % 3600000) / 60000);
  return <>{t('closesIn', { h, m })}</>;
}

function ScoreGrid({ t, ms, pushes, target, chip, muted, extra }: { t: T; ms: number; pushes: number; target: number; chip: string; muted: string; extra?: [string, string] }) {
  const over = Math.max(0, pushes - target);
  const cells: [string, string][] = [[t('statTime'), fmtMs(ms)], [t('statPushes'), `${pushes}${over ? ` (+${over})` : ''}`], [t('statScore'), fmtMs(scoreOf(ms, pushes, target))]];
  if (extra) cells.push(extra);
  return (
    <dl className={`mt-3 grid gap-1.5 text-center ${cells.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
      {cells.map(([k, v]) => (
        <div key={k} className={`rounded-xl border px-1 py-2 ${chip}`}><dt className={`text-[10px] font-bold ${muted}`}>{k}</dt><dd className="font-mono text-[15px] font-black text-white">{v}</dd></div>
      ))}
    </dl>
  );
}

/** Under the board once a challenge run is over: what the server made of it. */
function ChallengeResult({ t, outcome, fun, ms, pushes, target, cta, btn, chip, card, muted, onResend, onRoute, onNext, onAgain, share }: {
  t: T; outcome: PaintOutcome | null; fun: boolean; ms: number; pushes: number; target: number; cta: string; btn: string; chip: string; card: string; muted: string;
  onResend: () => void; onRoute: () => void; onNext: () => void; onAgain: () => void; share: (o: Extract<PaintOutcome, { ok: true }>) => Parameters<typeof MomentCard>[0]['moment'];
}) {
  const o = outcome && outcome.ok ? outcome : null;
  const why = outcome && !outcome.ok ? outcome.why : null;
  const lost = why === 'network' || why === 'offline' || !!why?.includes('fetch');   // the finish never reached the server
  let title: string, lead: string, tone: 'gold' | 'win' | 'plain' | 'bad' = 'plain';
  if (fun) { title = pushes <= target ? t('resPerfect') : t('resDone'); lead = t('funLead'); }
  else if (!o) { title = t(lost ? 'resUnsent' : 'resRejected'); lead = t(lost ? 'resUnsentLead' : 'resRejectedLead'); tone = 'bad'; }
  else if (o.flag) { title = t('resFlagged'); lead = t('resFlaggedLead'); tone = 'bad'; }
  else if (!o.counted) { title = t('resPastDone'); lead = t('resPastLead', { s: fmtMs(o.score) }); }
  else if (o.won && o.stolen) { title = t('resStolen', { name: o.rival ?? '' }); lead = t('resStolenLead', { s: fmtMs(o.score), prev: fmtMs(o.prevScore ?? 0), p: o.points }); tone = o.points > 1 ? 'gold' : 'win'; }
  else if (o.won) { title = t('resClaim'); lead = t('resClaimLead', { s: fmtMs(o.score), p: o.points }); tone = o.points > 1 ? 'gold' : 'win'; }
  else { title = t('resSlower'); lead = t('resSlowerLead', { s: fmtMs(o.score), h: fmtMs(o.prevScore ?? 0) }); }
  const moved = !!o?.won && !!o.rank && o.prevRank !== o.rank;
  return (
    <div className={`pa-rise mt-3 rounded-[22px] border p-4 ${tone === 'gold' ? 'pa-gold-card border-transparent' : card}`}>
      <div className="flex items-start gap-3">
        {o?.won ? <PaIconStone id="pares" tier={tone === 'gold' ? 'first' : 'clear'} size={52} /> : (
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone === 'bad' ? 'bg-[#ff2d55]/20 text-[#ff7a92]' : 'bg-white/10 text-white'}`}>{tone === 'bad' ? <Flag size={20} /> : <Check size={22} />}</div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="break-keep text-[18px] font-black tracking-[-0.03em] text-white">{title}</h3>
          <p className={`mt-0.5 break-keep text-[12.5px] leading-5 ${muted}`}>{lead}</p>
        </div>
      </div>
      <ScoreGrid t={t} ms={o?.ms ?? ms} pushes={o?.pushes ?? pushes} target={o?.target ?? target} chip={chip} muted={muted} />
      {o && moved && <p className="mt-2 flex items-center justify-center gap-1 text-[12px] font-black text-[#7bff9e]"><TrendingUp size={13} />{o.prevRank ? t('rankMove', { from: o.prevRank, to: o.rank ?? 0 }) : t('rankNew', { to: o.rank ?? 0 })}</p>}
      {o && o.badges.length > 0 && <p className="pa-pop mt-2 text-center text-[12px] font-black text-[#ffd76a]">{t('resBadges')}</p>}
      <ResultAd placement="puzzle" className="mt-1" />
      <div className="flex flex-wrap gap-1.5">
        {lost ? <button type="button" onClick={onResend} className={cta}><RotateCcw size={15} />{t('resend')}</button>
          : <button type="button" onClick={onNext} className={cta}><Play size={15} className="fill-current" />{t('nextStar')}</button>}
        <button type="button" onClick={onRoute} className={btn}><Waypoints size={14} />{t('toRoute')}</button>
        {!lost && <button type="button" onClick={onAgain} className={btn}><RotateCcw size={14} />{t('playFun')}</button>}
      </div>
      <GuideNudge path="/paint-it" className="mt-2" clear={o && !fun && !o.flag && !o.stolen ? { game: 'paint_it', level: o.map?.level, ms: o.ms } : null} />
      {o && !o.flag && <MomentCard className="mt-4" moment={share(o)} />}
      <GameReviews game="paint_it" className="mt-4" />
    </div>
  );
}
