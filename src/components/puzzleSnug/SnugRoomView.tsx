"use client";

// 퍼즐 스너그 대결 — a friend room or an open room for 2–4 players. Everyone gets the same board at the same moment and
// the first full board wins. The room (seats, chat) is a Realtime room (src/lib/snugRoom.ts); the battle runs on the
// server (snug_bt_*): it deals the board, replays every player's placements, keeps the progress everyone sees and
// decides the order. When it is over, every board is replayed together (SnugReplay).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import RoomAgain from '@/components/RoomAgain';
import { ArrowLeft, Copy, Crown, Flag, Loader2, RotateCcw, Share2, Swords, Timer, Trophy, UserRound, Users, Volume2, VolumeX, WifiOff } from 'lucide-react';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import GameBackLink from '@/components/ui/GameBackLink';
import InviteCode from '@/components/ui/InviteCode';
import RoomAlerts from '@/components/RoomAlerts';
import ResultAd from '@/components/ResultAd';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import { usePresenceAlerts } from '@/hooks/usePresenceAlerts';
import { useSnugRoom } from '@/hooks/useSnugRoom';
import { reportGame } from '@/lib/stats';
import { cellsOf, fmtMs, type Letter, type Step } from '@/lib/snug';
import {
  BATTLE_LEVELS, battleSecret, snugBtGiveup, snugBtJoin, snugBtOpen, snugBtState, snugBtStep,
  type BattleSeat, type BattleView,
} from '@/lib/snugApi';
import SnugPlay from './SnugPlay';
import SnugAnswer, { useSnugAnswer } from './SnugAnswer';
import SnugReplay from './SnugReplay';
import { LOOK, SnugSky } from './SnugArt';
import { MyBar, Satellite, leaderOf, pctOf, tierOf, type Tier } from './SnugBattle';
import { SnugHelp } from './SnugTutorial';
import { SnugMusicToggle, useSnugMusic } from './snugMusic';
import { setSnugSound, sfx, snugSoundOn } from './snugSound';

// Read in event handlers and effects only, never while drawing.
const clockNow = () => performance.now();
const wallNow = () => Date.now();
type Mine = { battle: string; token: string; seat: number; board: string; pieces: string; steps: Step[]; clock: number };
const NO_SEATS: BattleSeat[] = [];
type Feed = { k: number; text: string; tone: 'lead' | 'tier' | 'done' };

export default function SnugRoomView({ code }: { code: string }) {
  const t = useTranslations('PuzzleSnug');
  const tk = useTranslations('AnswerCheck');
  const locale = useLocale();
  const en = locale === 'en';
  const [defaultName] = useState(() => `${t('bt.guest')} ${Math.floor(1000 + Math.random() * 9000)}`);
  const { status, state, peers, hostOnline, me, mySeat, dispatch, rename } = useSnugRoom(code, defaultName);
  const alerts = usePresenceAlerts(peers, me?.id, status === 'online');
  const [sound, setSound] = useState(true);
  const [view, setView] = useState<BattleView | null>(null);
  const [mine, setMine] = useState<Mine | null>(null);
  const [skew, setSkew] = useState(0);
  const [now, setNow] = useState(0);
  const [nick, setNick] = useState('');
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [feed, setFeed] = useState<Feed[]>([]);
  const [pops, setPops] = useState<Record<number, number>>({});
  const [shareUrl, setShareUrl] = useState('');
  const viewRef = useRef<BattleView | null>(null);
  const opening = useRef<string | null>(null);
  const pending = useRef<Step[] | null>(null);
  const inflight = useRef(false);
  const sendTimer = useRef(0);
  const feedK = useRef(0);
  const prevTier = useRef<Record<number, Tier>>({});
  const prevLeader = useRef<number | null>(null);
  const reported = useRef<string | null>(null);
  const music = useSnugMusic('calm');

  useEffect(() => {
    setSound(snugSoundOn()); // eslint-disable-line react-hooks/set-state-in-effect
    setShareUrl(`${window.location.origin}/${locale}/puzzle-snug/room/${code}`);
  }, [locale, code]);
  useEffect(() => { const id = window.setInterval(() => setNow(wallNow()), 200); return () => window.clearInterval(id); }, []);
  const serverNow = now + skew;

  const showToast = useCallback((text: string) => { setToast(text); window.setTimeout(() => setToast((x) => (x === text ? null : x)), 2600); }, []);
  const push = useCallback((text: string, tone: Feed['tone']) => {
    feedK.current += 1;
    const k = feedK.current;
    setFeed((f) => [...f.slice(-2), { k, text, tone }]);
    window.setTimeout(() => setFeed((f) => f.filter((x) => x.k !== k)), 3200);
  }, []);

  // A newer view of the battle: effects for whoever crossed a line or took the lead.
  const takeView = useCallback((v: BattleView) => {
    const old = viewRef.current;
    if (old && old.id === v.id && old.now > v.now) return;
    viewRef.current = v;
    setView(v);
    setSkew(v.now - wallNow());
    if (!old || old.id !== v.id) { prevTier.current = {}; prevLeader.current = null; }
    const nameOf = (s: BattleSeat) => (s.seat === mySeat ? t('bt.you') : s.name);
    for (const s of v.seats) {
      const tier = tierOf(pctOf(s, v.total));
      const before = prevTier.current[s.seat] ?? 0;
      if (tier > before) {
        setPops((p) => ({ ...p, [s.seat]: (p[s.seat] ?? 0) + 1 }));
        if (old && old.id === v.id) {
          if (tier === 100) { push(t('bt.feedDone', { name: nameOf(s), time: fmtMs(s.ms ?? 0) }), 'done'); if (sound && s.seat !== mySeat) sfx('steal'); }
          else if (s.seat !== mySeat && tier >= 80) push(t(tier === 90 ? 'bt.feedNear' : 'bt.feedHot', { name: s.name, p: pctOf(s, v.total) }), 'tier');
        }
      }
      prevTier.current[s.seat] = tier;
    }
    const lead = leaderOf(v);
    if (old && old.id === v.id && lead !== null && lead !== prevLeader.current && prevLeader.current !== null && !v.over) {
      const s = v.seats.find((x) => x.seat === lead);
      if (s) { push(lead === mySeat ? t('bt.feedYouLead') : t('bt.feedLead', { name: s.name }), 'lead'); if (sound) sfx('turn'); }
    }
    prevLeader.current = lead;
  }, [mySeat, push, sound, t]);

  // ── the host deals the battle when the room starts (also the open room's auto-start) ──
  useEffect(() => {
    if (!state || state.phase !== 'starting' || !me?.isHost || opening.current === state.sid) return;
    opening.current = state.sid;
    const sid = state.sid;
    const names = state.seats.map((s) => s?.name ?? '?');
    void snugBtOpen(code, sid, state.level, names).then((r) => {
      if (r.data) dispatch({ t: 'battle', sid, id: r.data.id });
      else { dispatch({ t: 'failed', sid }); showToast(t(r.error === 'rate' ? 'bt.errRate' : r.error === 'pool_empty' ? 'bt.errPool' : 'bt.errNetwork')); }
    });
  }, [state, me?.isHost, code, dispatch, showToast, t]);

  // ── my seat: claim it on the server and get the board ──
  const battle = state?.battle ?? null;
  useEffect(() => {
    if (!battle || mySeat === null || mine?.battle === battle) return;
    let gone = false;
    void snugBtJoin(battle, mySeat, battleSecret(battle)).then((r) => {
      if (gone) return;
      if (!r.data) { showToast(t(r.error === 'taken' ? 'bt.errTaken' : 'bt.errNetwork')); return; }
      const v = r.data;
      const sk = v.now - wallNow();
      // step times count from the battle's start on the server's clock
      const clock = clockNow() + (v.startsAt - (wallNow() + sk));
      setMine({ battle, token: v.token, seat: v.seat, board: v.board, pieces: v.pieces, steps: v.steps ?? [], clock });
      takeView(v);
    });
    return () => { gone = true; };
  }, [battle, mySeat, mine?.battle, showToast, t, takeView]);

  // ── everyone (players and watchers) follows the server's view ──
  const over = !!view && view.id === battle && view.over;
  useEffect(() => {
    if (!battle || over) return;
    let alive = true;
    const poll = async () => { const r = await snugBtState(battle); if (alive && r.data) takeView(r.data); };
    void poll();
    const id = window.setInterval(poll, 1000);
    return () => { alive = false; window.clearInterval(id); };
  }, [battle, over, takeView]);

  // ── over: the host moves the room on; everyone records their place ──
  useEffect(() => {
    if (!view || !over || !state) return;
    if (me?.isHost && state.phase === 'playing' && state.battle === view.id) dispatch({ t: 'over', id: view.id, winner: view.winner });
    if (mySeat !== null && mine?.battle === view.id && reported.current !== view.id) {
      reported.current = view.id;
      const s = view.seats.find((x) => x.seat === mine.seat);
      if (s) {
        reportGame(`puzzle_snug-friend-${view.id}`, 'puzzle_snug', 'friend', view.winner === s.seat ? 'win' : 'loss',
          { players: view.seats.length, level: view.level, place: s.place, ms: s.ms, filled: s.filled, total: view.total, gaveUp: s.gaveUp });
        if (sound) sfx(view.winner === s.seat ? 'win' : 'back');
      }
    }
  }, [view, over, state, me?.isHost, mySeat, mine, dispatch, sound]);

  // the answer next to my board, once the server says it is over (the logs come only then); not for a board I finished
  const compared = useSnugAnswer(over ? view.replay : null, view?.seats ?? NO_SEATS, mine && mine.battle === view?.id ? mine.seat : null);

  const live = state?.phase === 'playing' && !over;
  useEffect(() => { music.setIntense(!!live); }, [live, music]);

  // ── my placements go to the server (the latest log wins; one call at a time) ──
  const send = useCallback(async () => {
    if (inflight.current || !mine) return;
    inflight.current = true;
    let misses = 0;
    while (pending.current) {
      const steps = pending.current;
      pending.current = null;
      const r = await snugBtStep(mine.token, steps);
      // the network dropped it: the same log again in a second (a few times; the next move sends it anyway)
      if (!r.data) { if (++misses <= 4) { pending.current ??= steps; await new Promise((ok) => window.setTimeout(ok, 1000)); } continue; }
      takeView(r.data);
      // a move a moment before the start on the server's clock: try again shortly
      if (!r.data.ok && r.data.why === 'early') { pending.current ??= steps; await new Promise((ok) => window.setTimeout(ok, 500)); continue; }
      if (r.data.flag) showToast(t('bt.flagged'));
    }
    inflight.current = false;
  }, [mine, takeView, showToast, t]);
  const onSteps = useCallback((steps: Step[]) => {
    pending.current = steps;
    window.clearTimeout(sendTimer.current);
    sendTimer.current = window.setTimeout(() => void send(), 160);
  }, [send]);
  const onSolved = useCallback((steps: Step[]) => {
    pending.current = steps;
    window.clearTimeout(sendTimer.current);
    void send();
  }, [send]);
  const giveUp = async () => {
    if (!mine || !window.confirm(t('bt.giveUpConfirm'))) return;
    const r = await snugBtGiveup(mine.token);
    if (r.data) takeView(r.data);
  };

  const copy = async () => { try { await navigator.clipboard.writeText(shareUrl); setCopied(true); window.setTimeout(() => setCopied(false), 1500); } catch { /* blocked */ } };
  const share = async () => { if (navigator.share) { try { await navigator.share({ title: t('title'), text: t('bt.shareText'), url: shareUrl }); return; } catch { return; } } void copy(); };
  const labels = useMemo(() => ({ tray: t('trayLabel'), board: t('boardLabel'), piece: (p: Letter) => t('pieceLabel', { name: en ? LOOK[p].en : LOOK[p].ko, n: cellsOf(p, 0).length }) }), [t, en]);
  const satLabels = useMemo(() => ({ gaveUp: t('bt.gaveUpTag'), me: t('bt.me'), tier: (x: Tier) => t(`bt.tier${x}`) }), [t]);

  // ── what is drawn ──
  const muted = 'text-white/55';
  const chip = 'border-white/12 bg-white/[0.05]';
  const card = 'border-white/10 bg-[#0a0d2c]/80';
  const btn = `flex flex-1 items-center justify-center gap-1.5 rounded-2xl border py-3 text-[13px] font-black text-white/85 transition active:scale-[0.97] disabled:opacity-35 ${chip}`;
  const cta = 'ps-cta flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-3 text-[14px] font-black text-[#140f33] transition active:scale-[0.97] disabled:opacity-40';

  const header = (
    <header className="relative z-10 flex min-h-14 items-center justify-between gap-2 border-b border-white/10 bg-[#050822]/70 px-3 py-2 backdrop-blur md:px-6">
      <div className="flex min-w-[17px] shrink-[1000] items-center gap-2.5 overflow-hidden">
        <GameBackLink href="/puzzle-snug" className={`flex shrink-0 items-center gap-2 text-sm font-bold ${muted}`}><ArrowLeft size={17} /><span className="hidden sm:inline">{t('title')}</span></GameBackLink>
        <span className="h-5 w-px shrink-0 bg-white/15" />
        <h1 className="min-w-0 truncate text-[16px] font-black tracking-[-0.03em] text-white"><Swords size={15} className="mr-1 inline -translate-y-px text-[#b49bff]" />{t('bt.title')} <span className="font-mono text-[12px] text-white/45">{code}</span></h1>
      </div>
      <div className="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <SnugHelp t={t} en={en} sound={sound} />
        <GameUpdates game="puzzle_snug" /><BugReport dark />
        <SnugMusicToggle music={music} labels={{ on: t('musicOn'), off: t('musicOff') }} />
        <button type="button" aria-label={t(sound ? 'soundOff' : 'soundOn')} aria-pressed={sound} onClick={() => { const v = !sound; setSound(v); setSnugSound(v); if (v) sfx('snap'); }}
          className={`flex h-8 w-8 items-center justify-center rounded-lg border ${chip} ${muted}`}>{sound ? <Volume2 size={15} /> : <VolumeX size={15} />}</button>
        <LanguageSwitcher compact dark />
      </div>
    </header>
  );

  if (!state) {
    return (
      <div className="relative min-h-screen overflow-hidden text-[#eef0ff]"><SnugSky />
        <div className="relative z-10">{header}
          <main className="flex min-h-[70vh] items-center justify-center">{status === 'online' || status === 'connecting'
            ? <p className={`flex items-center gap-2 text-sm ${muted}`}><Loader2 size={16} className="animate-spin" />{t('bt.connecting')}</p>
            : <p className="flex items-center gap-2 text-sm text-[#ff9db0]"><WifiOff size={15} />{t('bt.connectionError')}</p>}</main>
        </div>
      </div>
    );
  }

  const seatsNow = state.seats.filter(Boolean).length;
  const v = view && view.id === battle ? view : null;
  const startsIn = v ? v.startsAt - serverNow : 0;
  const counting = !!v && !v.over && startsIn > 0;
  const mineSeat = v && mine ? v.seats.find((s) => s.seat === mine.seat) ?? null : null;
  const myDone = !!mineSeat && (mineSeat.ms !== null || mineSeat.gaveUp);
  const leader = leaderOf(v);
  const rivals = v ? v.seats.filter((s) => s.seat !== mine?.seat) : [];
  const nearRival = !!v && !v.over && !myDone && rivals.some((s) => s.ms === null && !s.gaveUp && pctOf(s, v.total) >= 90);
  const lastSecs = v && v.firstAt && !v.over ? Math.max(0, Math.ceil((v.endsAt - serverNow) / 1000)) : null;
  const elapsed = v && !counting ? Math.max(0, Math.min(v.endsAt, serverNow) - v.startsAt) : 0;
  const myPlace = mineSeat?.place ?? null;

  // ── lobby ──
  const lobby = (
    <div className="mx-auto grid w-full max-w-[980px] gap-4 lg:grid-cols-[minmax(0,1fr)_330px]">
      <section className={`rounded-[24px] border p-4 sm:p-5 ${card}`}>
        <p className="text-[11px] font-black tracking-[0.14em] text-[#b49bff]">{t('bt.lobbyKicker')}</p>
        <h2 className="mt-1 break-keep text-[22px] font-black tracking-[-0.04em] text-white">{t('bt.lobbyTitle')}</h2>
        <p className={`mt-1 break-keep text-[13px] leading-6 ${muted}`}>{t('bt.lobbyLead')}</p>
        <div className="mt-2 [--accent:#b49bff]"><InviteCode code={code} host={me?.name} url={shareUrl} /></div>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={() => void copy()} className={btn}><Copy size={14} />{copied ? t('bt.copied') : t('bt.copy')}</button>
          <button type="button" onClick={() => void share()} className={cta}><Share2 size={14} />{t('bt.share')}</button>
        </div>
        <ul className="mt-4 grid grid-cols-2 gap-2">
          {state.seats.map((s, i) => (
            <li key={i} data-chat-seat={s?.id} className={`flex min-w-0 items-center gap-2 rounded-2xl border px-3 py-2.5 ${s ? 'border-white/15 bg-white/[0.05]' : 'border-dashed border-white/10 text-white/30'}`}>
              <UserRound size={14} className={s ? 'text-[#b49bff]' : ''} />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-black">{s ? `${s.name}${s.id === me?.id ? ` (${t('bt.me')})` : ''}` : t('bt.empty')}</span>
              {i === 0 && s && <Crown size={12} className="text-[#ffd23e]" />}
            </li>
          ))}
        </ul>
        <form onSubmit={(e) => { e.preventDefault(); if (nick.trim()) { rename(nick.trim()); setNick(''); } }} className="mt-3 flex gap-2">
          <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={16} placeholder={me?.name ?? ''} aria-label={t('bt.nickname')}
            className="min-w-0 flex-1 rounded-2xl border border-white/12 bg-white/[0.05] px-3 py-2.5 text-[13px] font-bold text-white placeholder:text-white/30" />
          <button className={`${btn} flex-none px-4`}>{t('bt.rename')}</button>
        </form>
        <p className="mt-4 text-[12px] font-black text-white/70">{t('bt.level')}</p>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {BATTLE_LEVELS.map((lv) => (
            <button key={lv} type="button" disabled={!me?.isHost} onClick={() => dispatch({ t: 'level', level: lv })} aria-pressed={state.level === lv}
              className={`rounded-2xl border px-1 py-2 text-center transition disabled:cursor-default ${state.level === lv ? 'border-[#b49bff]/70 bg-[#b49bff]/15 text-white' : `${chip} text-white/55`}`}>
              <span className="block text-[13px] font-black">{t(`level.${lv}`)}</span>
              <span className="block font-mono text-[10.5px] text-white/45">{t(`levelSize.${lv}`)} · {t(`bt.limit.${lv}`)}</span>
            </button>
          ))}
        </div>
        {me?.isHost
          ? <button type="button" disabled={seatsNow < 2} onClick={() => dispatch({ t: 'start' })} className={`${cta} mt-4 w-full py-3.5 text-[15px]`}><Swords size={17} />{seatsNow >= 2 ? t('bt.start', { n: seatsNow }) : t('bt.startLocked')}</button>
          : <p className={`mt-4 text-center text-[13px] ${muted}`}>{mySeat === null ? t('bt.roomFull') : t('bt.waitingHost')}</p>}
      </section>
      <aside className="space-y-4">
        <section className={`rounded-[22px] border p-4 ${card}`}>
          <h3 className="mb-2 text-[14px] font-black text-white">{t('bt.rulesTitle')}</h3>
          <ul className="space-y-1.5 text-[12px] leading-5 text-white/65">
            {(['r1', 'r2', 'r3', 'r4', 'r5'] as const).map((k) => <li key={k} className="flex gap-1.5"><span className="text-[#b49bff]">✦</span><span className="break-keep">{t(`bt.rules.${k}`)}</span></li>)}
          </ul>
        </section>
      </aside>
    </div>
  );

  // ── the race ──
  const rivalCards = (compact: boolean) => rivals.map((s) => (
    <Satellite key={s.seat} s={s} total={v?.total ?? 0} leader={leader === s.seat} pop={pops[s.seat] ?? 0} compact={compact} labels={satLabels} />
  ));
  const arena = v && (
    <div className="mx-auto w-full max-w-[1100px]">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[12px] font-black text-white/70"><Users size={14} className="text-[#b49bff]" />{t('bt.raceLine', { n: v.seats.length, level: t(`level.${v.level}`) })}</p>
        {lastSecs !== null
          ? <p className="ps-last flex items-center gap-1 rounded-full bg-[#ff2d55]/20 px-2.5 py-1 font-mono text-[13px] font-black text-[#ff9db0]"><Timer size={14} />{t('bt.lastSecs', { s: lastSecs })}</p>
          : <p className="flex items-center gap-1 font-mono text-[15px] font-black text-white"><Timer size={14} className="text-[#b49bff]" />{fmtMs(elapsed)}</p>}
      </div>
      {/* the feed: who took the lead, who is close, who finished (the latest one, in a slot of its own) */}
      <div aria-live="polite" className="mb-1.5 flex h-8 items-center justify-center">
        {feed.slice(-1).map((f) => (
          <p key={f.k} className={`ps-feed max-w-full truncate rounded-full px-3.5 py-1.5 text-[12.5px] font-black shadow-lg ${f.tone === 'lead' ? 'bg-[linear-gradient(90deg,#ff7a1a,#ffde59)] text-[#2a0d00]' : f.tone === 'done' ? 'bg-[linear-gradient(90deg,#b49bff,#7fd8ff)] text-[#140f33]' : 'bg-[#ff2d55]/90 text-white'}`}>{f.text}</p>
        ))}
      </div>
      {/* phone: the others in a row above my board */}
      <div className={`mb-2 grid gap-1.5 lg:hidden ${rivals.length >= 3 ? 'grid-cols-3' : rivals.length === 2 ? 'grid-cols-2' : 'grid-cols-1 [&>*]:mx-auto [&>*]:w-40'}`}>{rivalCards(true)}</div>
      <div className="grid gap-3 lg:grid-cols-[170px_minmax(0,560px)_170px] lg:justify-center">
        <div className="hidden flex-col justify-center gap-3 lg:flex">{rivalCards(false).filter((_, i) => i % 2 === 0)}</div>
        <div className={`relative min-w-0 rounded-[28px] ${nearRival ? 'ps-heart-edge' : ''}`}>
          {mineSeat && <div className="mb-2"><MyBar s={mineSeat} total={v.total} leader={leader === mineSeat.seat} label={t('bt.me')} /></div>}
          {mine && mine.battle === v.id ? (
            <div className="relative">
              <SnugPlay key={mine.battle} board={mine.board} pieces={mine.pieces} clock={mine.clock} sound={sound} gid="psb" maxCell={58}
                locked={counting || myDone || v.over} initialSteps={mine.steps} onSteps={onSteps} onSolved={onSolved} labels={labels} />
              {counting && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-[28px] bg-[#050822]/80 backdrop-blur-sm">
                  <p className="text-[13px] font-black tracking-[0.2em] text-[#b49bff]">{t('bt.ready')}</p>
                  <p key={Math.ceil(startsIn / 1000)} className="ps-pop font-mono text-[84px] font-black leading-none text-white">{Math.max(1, Math.ceil(startsIn / 1000))}</p>
                  <p className={`mt-2 text-[12.5px] ${muted}`}>{t('bt.readyLead', { n: v.pieces })}</p>
                </div>
              )}
              {mineSeat?.ms !== null && mineSeat && !v.over && (
                <div className="ps-rise absolute inset-x-3 bottom-3 z-20 rounded-2xl border border-[#ffd23e]/50 bg-[#140f33]/90 px-3 py-2.5 text-center">
                  <p className="text-[16px] font-black text-[#ffd23e]">{t('bt.youDone', { time: fmtMs(mineSeat.ms) })}</p>
                  <p className={`text-[12px] ${muted}`}>{t('bt.waitOthers')}</p>
                </div>
              )}
            </div>
          ) : (
            <div className={`flex aspect-square items-center justify-center rounded-[28px] border ${card}`}>
              {mySeat === null ? <p className={`px-6 text-center text-[13px] ${muted}`}>{t('bt.watching')}</p> : <div className="ps-orbit-loader" />}
            </div>
          )}
          {mine && !myDone && !v.over && !counting && (
            <div className="mt-3 flex gap-1.5"><button type="button" onClick={() => void giveUp()} className={btn}><Flag size={14} />{t('bt.giveUp')}</button></div>
          )}
          {mineSeat?.gaveUp && !v.over && <p className={`mt-3 text-center text-[12.5px] ${muted}`}>{t('bt.gaveUpWatching')}</p>}
        </div>
        <div className="hidden flex-col justify-center gap-3 lg:flex">{rivalCards(false).filter((_, i) => i % 2 === 1)}</div>
      </div>
    </div>
  );

  // ── over ──
  const winnerSeat = v?.winner ?? null;
  const comparing = compared && !compared.mine.done ? compared : null;
  const ranked = v ? [...v.seats].sort((a, b) => (a.place ?? 9) - (b.place ?? 9)) : [];
  const result = v && v.over && (
    <div className="mx-auto grid w-full max-w-[1100px] gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-3 lg:order-2">
        <section className={`ps-rise rounded-[24px] border p-4 sm:p-5 ${winnerSeat !== null && winnerSeat === mine?.seat ? 'ps-hole-card border-transparent' : card}`}>
          <div className="flex items-center gap-3">
            <Trophy size={30} className="shrink-0 text-[#ffd23e]" />
            <div className="min-w-0">
              <h2 className="break-keep text-[21px] font-black tracking-[-0.04em] text-white">
                {winnerSeat === null ? t('bt.noWinner') : winnerSeat === mine?.seat ? t('bt.youWin') : t('bt.winnerIs', { name: v.seats.find((s) => s.seat === winnerSeat)?.name ?? '' })}
              </h2>
              {myPlace && <p className={`text-[12.5px] ${muted}`}>{t('bt.yourPlace', { n: myPlace, total: v.seats.length })}{comparing?.mine.touched && <> · {comparing.mine.wrong.length ? tk('piecesWrong', { n: comparing.mine.wrong.length }) : tk('piecesNoneWrong')}{comparing.mine.left.length > 0 && <> · {tk('piecesLeft', { n: comparing.mine.left.length })}</>}</>}</p>}
            </div>
          </div>
          <ol className="mt-3 space-y-1.5">
            {ranked.map((s) => (
              <li key={s.seat} className={`flex items-center gap-2 rounded-2xl px-3 py-2 ${s.seat === mine?.seat ? 'bg-[#b49bff]/15' : 'bg-white/[0.04]'}`}>
                <span className={`w-6 font-mono text-[14px] font-black ${s.place === 1 ? 'text-[#ffd23e]' : 'text-white/60'}`}>{s.place}</span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-black text-white">{s.name}{s.seat === mine?.seat ? ` (${t('bt.me')})` : ''}</span>
                <span className="font-mono text-[12.5px] font-black text-white/80">{s.gaveUp ? t('bt.gaveUpTag') : s.ms !== null ? fmtMs(s.ms) : `${pctOf(s, v.total)}%`}</span>
              </li>
            ))}
          </ol>
          <ResultAd placement="puzzle" className="mt-2" />
          <RoomAgain onAgain={me?.isHost ? () => dispatch({ t: 'lobby' }) : undefined}>
            {me?.isHost ? (
              <div className="flex gap-2">
                <button type="button" onClick={() => dispatch({ t: 'lobby' })} className={cta}><RotateCcw size={14} />{t('bt.again')}</button>
              </div>
            ) : <p className={`text-center text-[12.5px] ${muted}`}>{t('bt.againWait')}</p>}
          </RoomAgain>
          {/* on a phone right under 다시 하기, before the reviews; on a wide screen beside the result */}
          {v.replay && comparing && <SnugAnswer id="p" board={v.replay.board} answer={comparing.answer} mine={comparing.mine} className="mt-4 lg:hidden" />}
          <GuideNudge path="/puzzle-snug" lost={!!mine && winnerSeat !== null && winnerSeat !== mine.seat} className="mt-2" />
          <GameReviews game="puzzle_snug" className="mt-4" />
        </section>
      </div>
      <aside className="min-w-0 lg:order-1">
        {v.replay && comparing && <SnugAnswer id="w" board={v.replay.board} answer={comparing.answer} mine={comparing.mine} className="mb-4 hidden lg:block" />}
        {v.replay && <SnugReplay board={v.replay.board} pieces={v.replay.pieces} logs={v.replay.logs} seats={v.seats} total={v.total} mySeat={mine?.seat ?? null}
          labels={{ title: t('bt.replay'), play: t('bt.play'), pause: t('bt.pause'), again: t('bt.replayAgain'), speed: t('bt.speed'), done: t('bt.doneStamp'), me: t('bt.me'), place: (n) => t('bt.placeN', { n }), gaveUp: t('bt.gaveUpTag') }} />}
      </aside>
    </div>
  );

  const starting = state.phase === 'starting' || (state.phase === 'playing' && !v);
  return (
    <div className="relative min-h-screen overflow-hidden text-[#eef0ff]">
      <SnugSky />
      <RoomAlerts alerts={alerts} accent="#b49bff" joinText={(name) => t('bt.joined', { name })} leaveText={(name) => t('bt.left', { name })} />
      <div className="relative z-10">
        {header}
        {!hostOnline && !me?.isHost && <p className="mx-auto mt-3 max-w-[1100px] px-4 text-[12px] text-[#ffb3aa]">{t('bt.hostOffline')}</p>}
        <main className="relative px-3 py-4 sm:px-5 sm:py-6">
          {state.phase === 'lobby' ? lobby
            : starting ? <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3"><div className="ps-orbit-loader" /><p className={`text-[13px] ${muted}`}>{t('bt.dealing')}</p></div>
              : v?.over ? result : arena}
        </main>
      </div>
      {toast && <p className="pointer-events-none fixed inset-x-0 bottom-6 z-[95] mx-auto w-fit max-w-[90%] rounded-full bg-black/85 px-4 py-2 text-center text-[12.5px] font-bold text-white shadow-lg">{toast}</p>}
    </div>
  );
}
