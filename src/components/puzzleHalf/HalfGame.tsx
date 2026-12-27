"use client";

// 퍼즐하프 — cut a shape in two halves of the same area with one straight line. The lobby; the cutting opens over the
// whole window:
//   오늘의 하프: ten shapes a day, the same for everybody, one cut each, ranked by the mean distance from 50 : 50 (HalfRun)
//   로그인 없이: the same ten cuts of yesterday's shapes, not recorded (HalfRun, guest)
//   솔로: every shape there is in random order, as many as one likes, ranked apart by shapes cleared (HalfSolo)
//   HELL: ten monsters inside solo, a few tries a day, outside its count and ranking (HalfHell)
//   연습: an open set of shapes, as often as one likes (HalfPractice)
// The first visit reads the rules once and makes one cut before the day's shapes: those are cut only once.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, CalendarDays, ChevronRight, CircleHelp, Crown, Flame, Infinity as Endless, Loader2, Music2, Scissors, Shuffle, Sparkles, Swords, Target, Trophy, Volume2, VolumeX } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import GameBackLink from '@/components/ui/GameBackLink';
import PlayAreaAd from '@/components/PlayAreaAd';
import SideStickyAd from '@/components/SideStickyAd';
import { Stone } from '@/components/StoneAvatar';
import { requestGameFullscreen, useFocusPlay } from '@/components/focus/focusStore';
import { askHalfNews, HALF_SOLO_EVENT } from '@/lib/halfNews';
import { halfHell, halfLobby, halfSoloBoard, markRulesSeen, rulesSeen, type HalfHell as Hell, type HalfLobby, type HalfRow, type HalfSoloBoard, type HalfSoloRow } from '@/lib/halfApi';
import { BEAT_PARAM, accOf, dayLabel, fmtSecs, readBeat, sides, soloPct } from '@/lib/half/share';
import HalfRun, { type RunMode } from './HalfRun';
import HalfPractice from './HalfPractice';
import HalfSolo from './HalfSolo';
import HalfHell from './HalfHell';
import { HalfSheet, useBackLayer } from './HalfScreen';
import { HALF_LEVELS, LevelBadge, type HalfT } from './HalfControls';
import { HfIconStone, HF_TIERS, type HfTier } from './HalfIcons';
import { HEART, HalfPicture } from './HalfArt';
import { TRACK, useHalfMusic } from './halfMusic';
import { halfSoundOn, setHalfSound, wakeHalfSound } from './halfSound';

type Screen = { kind: 'lobby' } | { kind: 'practice' } | { kind: 'solo' } | { kind: 'hell'; back: 'lobby' | 'solo' } | { kind: 'first'; then: RunMode | 'solo' | null } | { kind: 'run'; mode: RunMode };
const LOBBY: Screen = { kind: 'lobby' };

export default function HalfGame() {
  const t = useTranslations('PuzzleHalf');
  const en = useLocale() === 'en';
  const { user, ready: authReady } = useAuth();
  const [screen, setScreen] = useState<Screen>(LOBBY);
  const [rules, setRules] = useState<{ then: RunMode | 'solo' | null } | null>(null);
  const [solo, setSolo] = useState<HalfSoloBoard | null>(null);
  const [hell, setHell] = useState<Hell | null>(null);
  const [lobby, setLobby] = useState<HalfLobby | null>(null);
  const [failed, setFailed] = useState(false);
  const [skew, setSkew] = useState(0);
  const [now, setNow] = useState(0);
  const [sound, setSound] = useState(true);
  const [beat, setBeat] = useState<number | null>(null);
  const [wantSolo, setWantSolo] = useState(false);
  const music = useHalfMusic(screen.kind !== 'lobby');
  const inLobby = screen.kind === 'lobby';
  useFocusPlay(false, false);
  useBackLayer(!inLobby);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- what this browser kept, read once */
    const params = new URLSearchParams(window.location.search); // useSearchParams is a step behind when the title screen starts the game
    setSound(halfSoundOn()); setBeat(readBeat(params.get(BEAT_PARAM)));
    if (params.get('mode') === 'practice') setScreen({ kind: 'practice' });
    else if (params.get('mode') === 'solo' && rulesSeen()) setWantSolo(true);
    else if (!rulesSeen()) setRules({ then: null });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const load = useCallback(async () => {
    void halfSoloBoard().then((s) => { if (s.data) { setSolo(s.data); if ((s.data.me?.cleared ?? 0) >= 100) askHalfNews(); } });
    void halfHell().then((h) => setHell(h.data));
    const r = await halfLobby();
    if (r.data) { setLobby(r.data); setSkew(r.data.now - Date.now()); setNow(r.data.now); setFailed(false); } else setFailed(true);
  }, []);
  useEffect(() => { if (authReady && inLobby) void load(); }, [authReady, user?.id, inLobby, load]); // eslint-disable-line react-hooks/set-state-in-effect -- the lobby's own data
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now() + skew), 20_000); return () => window.clearInterval(id); }, [skew]);
  useEffect(() => { if (!lobby || !inLobby || now <= lobby.closesAt) return; const id = window.setTimeout(() => void load(), 1500); return () => window.clearTimeout(id); }, [now, lobby, inLobby, load]); // midnight passed

  // ?mode=solo: straight in for a member, once we know who it is and that it is open; a guest finds the card in the lobby
  if (wantSolo && authReady && (solo || failed)) { setWantSolo(false); if (user && solo?.open && inLobby) setScreen({ kind: 'solo' }); }

  // the news of new shapes, read here: its button leads into solo
  useEffect(() => { const go = () => setScreen({ kind: 'solo' }); window.addEventListener(HALF_SOLO_EVENT, go); return () => window.removeEventListener(HALF_SOLO_EVENT, go); }, []);

  const enter = (s: Screen) => { wakeHalfSound(); requestGameFullscreen(); setRules(null); setScreen(s); };
  const goTo = (m: RunMode | 'solo' | null): Screen => (m === null ? LOBBY : m === 'solo' ? { kind: 'solo' } : { kind: 'run', mode: m });
  const run = (mode: RunMode | 'solo') => { if (rulesSeen()) enter(goTo(mode)); else { wakeHalfSound(); setRules({ then: mode }); } };
  const toLobby = useCallback(() => setScreen(LOBBY), []);
  const soloToHell = useCallback(() => setScreen({ kind: 'hell', back: 'solo' }), []), hellBack = screen.kind === 'hell' ? screen.back : null;
  const leaveHell = useCallback(() => setScreen(hellBack === 'solo' ? { kind: 'solo' } : LOBBY), [hellBack]);
  const closeRules = () => { markRulesSeen(); setRules(null); };

  const me = lobby?.me ?? null, left = lobby ? Math.max(0, lobby.closesAt - now) : 0, h = Math.floor(left / 3_600_000), m = Math.ceil((left % 3_600_000) / 60_000);
  const btn = (label: string, on: () => void, node: ReactNode, pressed?: boolean, cls = 'grid') => <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={on} className={`${cls} h-8 w-8 place-items-center rounded-lg border border-white/12 bg-white/[.06] text-white/70`}>{node}</button>;
  const card = 'rounded-[24px] border border-white/[.08] bg-white/[.05]';

  return (
    <div className="hf-bg relative min-h-[100dvh] overflow-clip pb-14 text-white" data-half-lobby>
      <header className="sticky top-0 z-20 flex min-h-14 items-center justify-between gap-2 border-b border-white/10 bg-[#150e1f]/85 px-3 py-2 backdrop-blur md:px-6">
        <div className="flex min-w-[17px] shrink-[1000] items-center gap-2.5 overflow-hidden">
          <GameBackLink href="/puzzle-half" className="flex shrink-0 items-center gap-2 text-sm font-bold text-white/60 hover:text-white"><ArrowLeft size={17} /><span className="hidden sm:inline">PUZZLTHINK</span></GameBackLink>
          <span className="h-5 w-px shrink-0 bg-white/15" />
          <h1 className="min-w-0 truncate text-[18px] font-black tracking-[-0.04em]">{t('title')}</h1>
        </div>
        <div className="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {btn(t('rules'), () => setRules({ then: null }), <CircleHelp size={16} />)}
          <GameUpdates game="puzzle_half" /><BugReport dark />
          {btn(t('music'), music.toggle, <Music2 size={15} className={music.on ? 'text-[#ffb3a6]' : 'opacity-35'} />, music.on)}
          {btn(t('sound'), () => { const v = !sound; setSound(v); setHalfSound(v); wakeHalfSound(); }, sound ? <Volume2 size={15} /> : <VolumeX size={15} className="opacity-45" />, sound, 'hidden min-[380px]:grid')}
          <LanguageSwitcher compact dark />
        </div>
      </header>

      <main className="relative px-3 py-4 sm:px-5 sm:py-6">
        <div className="relative mx-auto grid w-full max-w-[1000px] grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,560px)_340px] lg:justify-center">
          {inLobby && user && <SideStickyAd clear />}
          <div className="min-w-0 space-y-4">
            <section className={`relative overflow-hidden p-5 ${card}`}>
              {beat !== null && !me?.over && <p className="mb-3 break-keep rounded-2xl bg-[#ffd84a] px-3.5 py-2.5 text-[13.5px] font-black leading-[19px] text-[#1c1228]" data-half-beat><Target size={15} className="-mt-0.5 mr-1 inline" />{t('beat', { n: accOf(beat) })}</p>}
              {!lobby && !failed ? <Loader2 size={24} className="mx-auto my-28 animate-spin text-white/50" /> : failed && !lobby ? (
                <div className="py-14 text-center"><p className="text-[14px] font-bold text-white/70">{t('errNetwork')}</p><button type="button" onClick={() => void load()} className="mt-3 rounded-full bg-white/10 px-5 py-2.5 text-[13px] font-black">{t('retry')}</button></div>
              ) : lobby && (
                <>
                  <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11.5px] font-black text-white/80"><CalendarDays size={12} className="text-[#ffb3a6]" />{lobby.open ? `${dayLabel(lobby.day, en)} · ${t('left', { h, m })}` : t('soonTag')}</p>
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1"><h2 className="mt-2.5 break-keep text-[28px] font-black leading-[1.1] tracking-[-0.045em]">{t('dailyTitle')}</h2><p className="mt-1.5 break-keep text-[13px] font-medium leading-[20px] text-white/65">{lobby.open ? t('dailyLead') : lobby.opensOn ? t('opensOn', { date: dayLabel(lobby.opensOn, en) }) : t('opensSoon')}</p></div>
                    <HalfPicture rings={HEART} look="rose" gid="hflob" cut={[3300, -600, 6500, 10800]} state="cut" className="hf-float -mr-1 mt-1 block w-[104px] shrink-0 sm:w-[150px]" />
                  </div>
                  {lobby.open && lobby.names && !me?.over && <ol className="mt-3.5 grid grid-cols-10 gap-1" aria-label={t('mixLabel')}>{lobby.names.map((lv, i) => <li key={i} title={t(`level.${HALF_LEVELS[lv]}`)} className={`grid h-7 place-items-center rounded-lg font-mono text-[11px] font-black ${i < (me?.n ?? 0) ? 'opacity-30' : ''}`} style={{ background: ['rgba(126,240,168,.18)', 'rgba(106,196,255,.18)', 'rgba(255,176,58,.2)', 'rgba(255,95,109,.24)'][lv], color: ['#9af5bb', '#93d3ff', '#ffc56b', '#ff8b95'][lv] }}>{i + 1}</li>)}</ol>}
                  {me?.over && (
                    <div className="mt-4 rounded-2xl bg-black/25 p-3.5 text-center" data-half-mine>
                      <p className="font-mono text-[26px] font-black tabular-nums tracking-[-0.03em]">{sides(me.err / 10)}</p>
                      <p className="mt-1 text-[13px] font-bold text-white/65">{t('accuracy')} <b className="font-mono text-[#ffd84a]">{accOf(me.acc ?? 0)}</b>{me.rank ? <> · {t('rankOf', { n: me.rank, all: lobby.players })}</> : null}</p>
                    </div>)}
                  <div className="mt-4 space-y-2">
                    {lobby.late && <button type="button" onClick={() => run({ kind: 'daily', day: prevDay(lobby.day) })} className="w-full rounded-2xl bg-[#ffd84a] py-3.5 text-[14px] font-black text-[#1c1228]">{t('late', { n: lobby.late.n })}</button>}
                    {lobby.open && user && <button type="button" onClick={() => run({ kind: 'daily' })} data-half-start className={`flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[16.5px] font-black ${me?.over ? 'bg-white/12' : 'hf-cta'}`}>{me?.over ? <><Sparkles size={18} />{t('seeAgain')}</> : <><Scissors size={19} />{me?.n ? t('resume', { n: me.n }) : t('start')}</>}</button>}
                    {authReady && !user && <>
                      {lobby.open && <div className="rounded-2xl bg-white/[.07] p-3.5"><p className="mb-2.5 break-keep text-[12.5px] font-bold leading-[18px] text-white/80">{t('signIn')}</p><AuthButton full source="puzzle_half" /></div>}
                      <button type="button" onClick={() => run({ kind: 'guest' })} data-half-guest className="hf-cta flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[16px] font-black"><Scissors size={18} />{t('guestStart')}</button>
                      <p className="break-keep text-center text-[12px] font-bold text-white/50">{t('guestNote')}</p>
                    </>}
                    {!lobby.open && user && <button type="button" onClick={() => run({ kind: 'guest' })} className="hf-cta flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[16px] font-black"><Scissors size={18} />{t('tryTen')}</button>}
                  </div>
                </>)}
            </section>

            {solo?.open && (
              <section className={`p-4 ${card}`} data-half-solo-card>
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#ffd84a] text-[#1c1228]"><Endless size={24} strokeWidth={2.6} /></span>
                  <div className="min-w-0 flex-1"><h2 className="text-[16px] font-black tracking-[-0.02em]">{t('solo')}</h2><p className="mt-0.5 break-keep text-[12.5px] font-medium leading-[18px] text-white/60">{t('soloLead', { n: solo.total })}</p></div>
                </div>
                {!!solo.me?.cuts && <p className="mt-3 flex items-center justify-between rounded-2xl bg-black/25 px-3.5 py-2.5 text-[13px] font-bold text-white/70" data-half-solo-mine><span className="font-mono text-[17px] font-black text-[#ffd84a]">{t('soloStat', { n: solo.me.cleared, acc: soloPct(solo.me.acc) })}</span>{solo.me.rank ? <span>{t('rankOf', { n: solo.me.rank, all: solo.players })}</span> : null}</p>}
                {user ? <button type="button" onClick={() => run('solo')} data-half-to-solo className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#ffd84a] py-3.5 text-[15px] font-black text-[#1c1228] transition active:scale-[.985]"><Scissors size={17} />{t(solo.me?.cuts ? 'soloGoOn' : 'soloStart')}</button>
                  : authReady && <div className="mt-3 rounded-2xl bg-white/[.07] p-3.5"><p className="mb-2.5 break-keep text-[12.5px] font-bold leading-[18px] text-white/80">{t('soloSignIn')}</p><AuthButton full source="puzzle_half" /></div>}
                {hell?.open && <button type="button" onClick={() => enter({ kind: 'hell', back: 'lobby' })} data-half-to-hell className="mt-2.5 flex w-full items-center gap-3 rounded-2xl bg-[linear-gradient(100deg,rgba(255,90,31,.42),rgba(140,20,70,.5))] px-3.5 py-3 text-left ring-1 ring-[#ff8a3c]/40 transition active:scale-[.985]">
                  <HfIconStone id="hlcard" name={t('icon.radiant')} size={46} tier="radiant" />
                  <span className="min-w-0 flex-1"><span className="flex items-center gap-1 text-[16px] font-black leading-none text-[#ffd84a]"><Flame size={16} fill="#ff5a1f" />HELL</span><span className="mt-1.5 block break-keep text-[12.5px] font-bold leading-[17px] text-white/85">{t('hellCard', { n: hell.shapes })}</span></span>
                  {hell.left !== null && <span className="shrink-0 rounded-full bg-black/30 px-2.5 py-1.5 text-[11.5px] font-black text-white/85">{t('hellLeftShort', { n: hell.left })}</span>}<ChevronRight size={18} className="shrink-0 text-white/60" />
                </button>}
              </section>)}

            <button type="button" onClick={() => enter({ kind: 'practice' })} data-half-to-practice className={`flex w-full items-center gap-3 p-4 text-left transition active:scale-[.985] ${card}`}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#3f8cff]"><Shuffle size={21} /></span>
              <span className="min-w-0 flex-1"><span className="block text-[16px] font-black tracking-[-0.02em]">{t('practice')}</span><span className="mt-0.5 block break-keep text-[12.5px] font-medium leading-[18px] text-white/60">{t('practiceCard')}</span></span>
            </button>

            <section className={`p-4 ${card}`}>
              <h2 className="flex items-center gap-1.5 text-[15px] font-black"><Crown size={16} className="text-[#ffd84a]" />{t('icons')}</h2>
              <ul className="mt-3 grid grid-cols-2 gap-2 text-center">{HF_TIERS.map((x: HfTier) => <li key={x} className={`rounded-2xl px-1.5 pb-3 pt-4 ${x === 'radiant' ? 'bg-[linear-gradient(120deg,rgba(255,150,60,.26),rgba(110,80,255,.3))] ring-1 ring-[#ffd84a]/60' : x === 'exact' ? 'bg-[#ffd84a]/12 ring-1 ring-[#ffd84a]/40' : 'bg-white/[.05]'}`}><span className="grid h-[66px] place-items-center"><HfIconStone id={`lb${x}`} name={t(`icon.${x}`)} size={62} tier={x} /></span><span className="mt-2 block break-keep text-[12.5px] font-black leading-[16px]">{t(`icon.${x}`)}</span><span className="mt-1 block break-keep text-[11px] font-medium leading-[15px] text-white/55">{t(`iconHow.${x}`)}</span></li>)}</ul>
            </section>
          </div>

          {inLobby && <PlayAreaAd grid tone="dark" />}
          <aside className="min-w-0 space-y-4">
            <section className={`p-4 ${card}`} data-half-ranking>
              <h2 className="flex items-baseline justify-between text-[15px] font-black"><span className="flex items-center gap-1.5"><Trophy size={16} className="text-[#ffd84a]" />{t('todayRanking')}</span>{lobby && <span className="text-[12px] font-bold text-white/45">{t('playersN', { n: lobby.players })}</span>}</h2>
              {lobby?.ranking.length ? <Rows rows={lobby.ranking} /> : <p className="mt-3 break-keep rounded-2xl bg-white/[.05] px-4 py-7 text-center text-[13px] font-bold text-white/55">{t(lobby && !lobby.open ? 'noRankingYet' : 'noRanking')}</p>}
              {me?.over && me.rank && me.rank > 20 && <div className="mt-1 border-t border-dashed border-white/15 pt-1"><Rows rows={[{ rank: me.rank, name: t('me'), stone: null, err: me.err, acc: me.acc ?? 0, ms: me.ms, me: true }]} /></div>}
              {!!lobby?.yesterday.length && <div className="mt-3 border-t border-white/10 pt-2.5"><p className="text-[12px] font-black text-white/55">{t('yesterday')}</p><Rows rows={lobby.yesterday} /></div>}
              <p className="mt-2.5 break-keep text-[11.5px] leading-[17px] text-white/45">{t('rankNote')}</p>
            </section>
            {solo?.open && (
              <section className={`p-4 ${card}`} data-half-solo-ranking>
                <h2 className="flex items-baseline justify-between text-[15px] font-black"><span className="flex items-center gap-1.5"><Endless size={17} className="text-[#ffd84a]" />{t('soloRanking')}</span><span className="text-[12px] font-bold text-white/50">{t('playersN', { n: solo.players })}</span></h2>
                {solo.ranking.length ? <SoloRows t={t} rows={solo.ranking} /> : <p className="mt-3 break-keep rounded-2xl bg-white/[.05] px-4 py-7 text-center text-[13px] font-bold text-white/55">{t('noSoloRanking')}</p>}
                {solo.me?.rank && solo.me.rank > 20 && <div className="mt-1 border-t border-dashed border-white/15 pt-1"><SoloRows t={t} rows={[{ rank: solo.me.rank, name: t('me'), stone: null, cleared: solo.me.cleared, acc: solo.me.acc ?? 0, me: true }]} /></div>}
                <p className="mt-2.5 break-keep text-[11.5px] leading-[17px] text-white/45">{t('soloRankNote')}</p>
              </section>)}
            {!!lobby?.best.length && <section className={`p-4 ${card}`}><h2 className="flex items-center gap-1.5 text-[15px] font-black"><Swords size={16} className="text-[#ffb3a6]" />{t('bestRanking')}</h2><Rows rows={lobby.best.slice(0, 10)} tag={(r) => (r.day ? dayLabel(r.day, en) : null)} /></section>}
            {!!lobby?.history?.length && (
              <section className={`p-4 ${card}`}><h2 className="text-[15px] font-black">{t('history')}</h2>
                <ul className="mt-2.5 grid grid-cols-4 gap-1.5">{lobby.history.slice(0, 12).map((r) => <li key={r.day} className="rounded-xl bg-white/[.06] py-2 text-center"><span className="block text-[10.5px] font-bold text-white/50">{Number(r.day.slice(5, 7))}/{Number(r.day.slice(8, 10))}{r.exact ? ' ⭐' : ''}</span><span className="block font-mono text-[14px] font-black">{accOf(r.acc)}</span></li>)}</ul>
              </section>)}
            <p className="px-1 text-center text-[11px] font-bold text-white/35">{t('musicCredit', { name: TRACK.name })}</p>
          </aside>
        </div>
      </main>

      {screen.kind === 'run' && <HalfRun t={t} mode={screen.mode} music={music} onClose={toLobby} onPractice={() => setScreen({ kind: 'practice' })} />}
      {screen.kind === 'solo' && <HalfSolo t={t} music={music} onClose={toLobby} onHell={hell?.open ? soloToHell : undefined} />}
      {screen.kind === 'hell' && <HalfHell t={t} music={music} onClose={leaveHell} />}
      {screen.kind === 'practice' && <HalfPractice t={t} music={music} onClose={toLobby} />}
      {screen.kind === 'first' && <HalfPractice t={t} music={music} first onClose={toLobby} onFirstDone={() => setScreen(goTo(screen.then))} />}
      {rules && <Rules t={t} onClose={closeRules} onTry={() => { markRulesSeen(); enter({ kind: 'first', then: rules.then }); }} onGo={rules.then ? () => { markRulesSeen(); enter(goTo(rules.then)); } : null} />}
    </div>
  );
}

function prevDay(d: string) { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); }

const TOP = ['#ffd84a', '#dfe6f2', '#e8a06a'];
function Rows({ rows, tag }: { rows: HalfRow[]; tag?: (r: HalfRow) => string | null }) {
  return (
    <ol className="mt-2.5 space-y-1">{rows.map((r, i) => (
      <li key={`${r.rank}-${i}`} className={`flex h-11 items-center gap-2 rounded-xl px-2.5 ${r.me ? 'bg-[#3f8cff] text-white' : 'bg-white/[.05]'}`}>
        <span className="w-6 shrink-0 text-center font-mono text-[13px] font-black" style={{ color: TOP[r.rank - 1] ?? 'rgba(255,255,255,.55)' }}>{r.rank}</span>
        {r.stone && r.name && <Stone name={r.name} size={26} stone={r.stone} />}
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-extrabold">{r.name ?? '—'}</span>
        <span className="shrink-0 text-right leading-none"><span className="block font-mono text-[14.5px] font-black tabular-nums">{accOf(r.acc)}</span><span className="mt-1 block font-mono text-[10px] font-bold text-white/50">{tag?.(r) ?? fmtSecs(r.ms)}</span></span>
      </li>))}</ol>
  );
}

function SoloRows({ rows, t }: { rows: HalfSoloRow[]; t: HalfT }) {
  return (
    <ol className="mt-2.5 space-y-1">{rows.map((r) => (
      <li key={r.rank} className={`flex h-11 items-center gap-2 rounded-xl px-2.5 ${r.me ? 'bg-[#3f8cff] text-white' : 'bg-white/[.05]'}`}>
        <span className="w-6 shrink-0 text-center font-mono text-[13px] font-black" style={{ color: TOP[r.rank - 1] ?? 'rgba(255,255,255,.55)' }}>{r.rank}</span>
        {r.stone && r.name && <Stone name={r.name} size={26} stone={r.stone} />}
        <span className="min-w-0 flex-1 truncate text-[13.5px] font-extrabold">{r.name ?? '—'}</span>
        <span className="shrink-0 font-mono text-[14px] font-black tabular-nums">{t('pieces', { n: r.cleared })}</span><span className="w-[52px] shrink-0 text-right font-mono text-[13px] font-bold tabular-nums text-white/65">{soloPct(r.acc)}</span>
      </li>))}</ol>
  );
}

function Rules({ t, onClose, onTry, onGo }: { t: HalfT; onClose: () => void; onTry: () => void; onGo: (() => void) | null }) {
  return (
    <HalfSheet label={t('rules')} onClose={onClose}>
      <h2 className="text-[22px] font-black tracking-[-0.04em]">{t('rulesTitle')}</h2>
      <HalfPicture rings={HEART} look="rose" gid="hfrule" cut={[3300, -600, 6500, 10800]} state="cut" className="mx-auto mt-2 block w-[150px]" />
      <ul className="mt-3 space-y-2.5" data-half-rules>{(['one', 'two', 'three', 'four'] as const).map((k, i) => <li key={k} className="flex gap-2.5 text-[13.5px] font-medium leading-[20px] text-white/85"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white/12 font-mono text-[11px] font-black">{i + 1}</span><span className="min-w-0 break-keep">{t(`rule.${k}`)}</span></li>)}</ul>
      <p className="mt-3 flex flex-wrap gap-1.5">{[0, 1, 2, 3].map((l) => <LevelBadge key={l} level={l} t={t} />)}</p>
      <div className="mt-4 space-y-2"><button type="button" onClick={onTry} data-half-try className="hf-cta flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-[16px] font-black"><Scissors size={18} />{t('tryOne')}</button><button type="button" onClick={onGo ?? onClose} data-half-skip className="w-full rounded-2xl bg-white/10 py-3.5 text-[14px] font-black">{onGo ? t('goNow') : t('gotIt')}</button></div>
    </HalfSheet>
  );
}
