"use client";

// OX:실력과운 — twenty questions a day, ten seconds each. The lobby; a run opens over the whole window (OxRun):
//   오늘의 도전: the day's twenty, the same for everybody, once a day, over at the first wrong answer; ranked
//   로그인 없이 / 지난 퀴즈: a day gone by, as often as one likes, nothing recorded
//   솔로: questions of its own in random order, a wrong answer ends nothing; ranked by the share of right answers
//   연습: twenty open questions to learn the game with
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, CircleHelp, Crown, History, Infinity as Endless, Loader2, Music2, Play, Shuffle, Sparkles, Swords, Target, Trophy, Volume2, VolumeX } from 'lucide-react';
import AuthButton from '@/components/AuthButton';
import { useAuth } from '@/components/AuthProvider';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import PlayAreaAd from '@/components/PlayAreaAd';
import SideStickyAd from '@/components/SideStickyAd';
import { Stone } from '@/components/StoneAvatar';
import { requestGameFullscreen, useFocusPlay } from '@/components/focus/focusStore';
import { useBackLayer } from '@/components/puzzleHalf/HalfScreen';
import GameBackLink from '@/components/ui/GameBackLink';
import { markRulesSeen, oxLobby, oxSoloBoard, rulesSeen, type OxLobby, type OxMode, type OxRow, type OxSoloBoard, type OxSoloRow } from '@/lib/oxApi';
import { STAGES, TOTAL, fmtSecs } from '@/lib/ox/rules';
import { BEAT_PARAM, accText, dayBefore, dayLabel, readBeat } from '@/lib/ox/share';
import { OxLogo, OxMark, OxScene, type World } from './OxArt';
import { OX_TIERS, OxIconStone } from './OxIcons';
import OxRun, { type OxT } from './OxRun';
import { MUSIC_READY, TRACK, hushCue, useOxMusic, wakeCue } from './oxMusic';
import { oxSoundOn, setOxSound, wakeOxSound } from './oxSound';
import './ox.css';

const PAST_PAGE = 7;

export default function OxGame() {
  const t = useTranslations('OxQuiz'), en = useLocale() === 'en', { user, ready: authReady } = useAuth();
  const [run, setRun] = useState<{ mode: OxMode; key: number } | null>(null);
  const [rules, setRules] = useState<{ then: OxMode | null } | null>(null);
  const [lobby, setLobby] = useState<OxLobby | null>(null), [solo, setSolo] = useState<OxSoloBoard | null>(null), [failed, setFailed] = useState(false);
  const [skew, setSkew] = useState(0), [now, setNow] = useState(0);
  const [sound, setSound] = useState(true), [live, setLive] = useState(false), [beat, setBeat] = useState<number | null>(null), [wantSolo, setWantSolo] = useState(false), [pastAt, setPastAt] = useState(0);
  const music = useOxMusic(!run ? 'lobby' : live ? 'live' : 'between'), inLobby = !run;
  useFocusPlay(false, false);
  useBackLayer(!inLobby);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- what this browser kept, read once */
    const params = new URLSearchParams(window.location.search);
    setSound(oxSoundOn()); setBeat(readBeat(params.get(BEAT_PARAM)));
    if (params.get('mode') === 'practice') setRun({ mode: { kind: 'set', day: null }, key: 0 });
    else if (params.get('mode') === 'solo' && rulesSeen()) setWantSolo(true);
    else if (!rulesSeen()) setRules({ then: null });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);
  const load = useCallback(async () => {
    void oxSoloBoard().then((s) => { if (s.data) setSolo(s.data); });
    const r = await oxLobby();
    if (r.data) { setLobby(r.data); setSkew(r.data.now - Date.now()); setNow(r.data.now); setFailed(false); } else setFailed(true);
  }, []);
  useEffect(() => { if (authReady && inLobby) void load(); }, [authReady, user?.id, inLobby, load]); // eslint-disable-line react-hooks/set-state-in-effect -- the lobby's own data
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now() + skew), 20_000); return () => window.clearInterval(id); }, [skew]);
  useEffect(() => { if (!lobby || !inLobby || now <= lobby.closesAt) return; const id = window.setTimeout(() => void load(), 1500); return () => window.clearTimeout(id); }, [now, lobby, inLobby, load]); // midnight passed

  const enter = useCallback((mode: OxMode) => { wakeOxSound(); wakeCue(); requestGameFullscreen(); setRules(null); setRun((r) => ({ mode, key: (r?.key ?? 0) + 1 })); }, []);
  // ?mode=solo: straight in for a member once the server says it is open; a guest finds the card in the lobby
  if (wantSolo && authReady && (solo || failed)) { setWantSolo(false); if (user && solo?.open && inLobby) setRun({ mode: { kind: 'solo' }, key: 0 }); }
  const go = (mode: OxMode) => { if (rulesSeen()) enter(mode); else { wakeOxSound(); wakeCue(); setRules({ then: mode }); } };
  const close = useCallback(() => { setLive(false); setRun(null); }, []);
  const toggleMusic = () => { if (music.on) hushCue(); music.toggle(); wakeCue(); }; // wakeCue does nothing when it was just turned off

  const me = lobby?.me ?? null, left = lobby ? Math.max(0, lobby.closesAt - now) : 0, h = Math.floor(left / 3_600_000), m = Math.ceil((left % 3_600_000) / 60_000);
  const past = lobby?.past ? pastDays(lobby.past.first, lobby.past.last) : [], pastShown = past.slice(pastAt * PAST_PAGE, (pastAt + 1) * PAST_PAGE), pastMore = past.length > (pastAt + 1) * PAST_PAGE;
  const btn = (label: string, on: () => void, node: ReactNode, pressed?: boolean, cls = 'grid') => <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={on} className={`${cls} h-8 w-8 place-items-center rounded-lg border border-white/12 bg-white/[.06] text-white/70`}>{node}</button>;
  const guestMode: OxMode | null = lobby?.past ? { kind: 'set', day: lobby.past.last } : lobby?.practice ? { kind: 'set', day: null } : null;

  return (
    <div className="ox-lobby" data-ox-lobby>
      <header className="sticky top-0 z-20 flex min-h-14 items-center justify-between gap-2 border-b border-white/10 bg-[#0f0c17]/85 px-3 py-2 backdrop-blur md:px-6">
        <div className="flex min-w-[17px] shrink-[1000] items-center gap-2.5 overflow-hidden">
          <GameBackLink href="/ox-quiz" className="flex shrink-0 items-center gap-2 text-sm font-bold text-white/60 hover:text-white"><ArrowLeft size={17} /><span className="hidden sm:inline">PUZZLTHINK</span></GameBackLink>
          <span className="h-5 w-px shrink-0 bg-white/15" />
          <h1 className="min-w-0 truncate text-[17px] font-black tracking-[-0.04em]">{t('title')}</h1>
        </div>
        <div className="-my-2 flex min-w-0 items-center gap-1 overflow-x-auto py-2 pl-1 [&>*]:shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {btn(t('rules'), () => setRules({ then: null }), <CircleHelp size={16} />)}
          <GameUpdates game="ox_quiz" /><BugReport dark />
          {MUSIC_READY && btn(t('music'), toggleMusic, <Music2 size={15} className={music.on ? 'text-[#ffd45e]' : 'opacity-35'} />, music.on)}
          {btn(t('sound'), () => { const v = !sound; setSound(v); setOxSound(v); wakeOxSound(); }, sound ? <Volume2 size={15} /> : <VolumeX size={15} className="opacity-45" />, sound, 'hidden min-[380px]:grid')}
          <LanguageSwitcher compact dark />
        </div>
      </header>

      <main className="relative px-3 py-4 sm:px-5 sm:py-6">
        <div className="relative mx-auto grid w-full max-w-[1000px] grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,560px)_340px] lg:justify-center">
          {inLobby && user && <SideStickyAd clear />}
          <div className="min-w-0 space-y-4">
            <section className="ox-panel ox-today">
              {beat !== null && !me?.over && <p className="ox-dare" data-ox-beat={beat}><Target size={15} aria-hidden />{t('dare', { n: beat })}</p>}
              <OxLogo en={en} className="ox-logo" />
              {!lobby && !failed ? <Loader2 size={24} className="mx-auto my-14 animate-spin text-white/50" /> : !lobby ? (
                <div className="py-8 text-center"><p className="text-[14px] font-bold text-white/70">{t('errNetwork')}</p><button type="button" onClick={() => void load()} className="mt-3 rounded-full bg-white/10 px-5 py-2.5 text-[13px] font-black">{t('retry')}</button></div>
              ) : <>
                <p className="ox-date"><CalendarDays size={13} aria-hidden />{lobby.open ? `${dayLabel(lobby.day, en)} · ${t('left', { h, m })}` : t('soonTag')}</p>
                {me?.over && !me.void ? <div className="ox-mine" data-ox-mine={me.score}><b>{me.score}<i>/{TOTAL}</i></b><span>{me.rank ? `${t('rankNow', { n: me.rank })} · ${t('rankOf', { all: lobby.players })}` : t('noRank')}</span></div>
                  : me?.void ? <p className="ox-lobby-lead">{t('voidToday')}</p>
                    : <p className="ox-lobby-lead">{lobby.open ? t('lead') : lobby.opensOn ? t('opensOn', { date: dayLabel(lobby.opensOn, en) }) : t('opensSoon')}</p>}
                <div className="ox-start">
                  {lobby.late && <button type="button" onClick={() => go({ kind: 'daily', day: lobby.late!.day })} className="ox-late" data-ox-late>{t('late', { n: lobby.late.n })}</button>}
                  {lobby.open && user && !me?.void && <button type="button" onClick={() => go({ kind: 'daily' })} data-ox-start className="ox-lobby-go" data-quiet={me?.over || undefined}>{me?.over ? <><Sparkles size={19} />{t('seeAgain')}</> : <><Play size={20} fill="currentColor" />{me?.n ? t('resume', { n: me.n }) : t('start')}</>}</button>}
                  {authReady && !user && <>
                    {lobby.open && <div className="ox-guest"><p>{t('signIn')}</p><AuthButton full source="ox_quiz" /></div>}
                    {guestMode && <button type="button" onClick={() => go(guestMode)} data-ox-guest className="ox-lobby-go"><Play size={20} fill="currentColor" />{t(lobby.past ? 'guestStart' : 'practiceStart')}</button>}
                    <p className="ox-small">{t('guestNote')}</p>
                  </>}
                  {!lobby.open && user && lobby.practice && <button type="button" onClick={() => go({ kind: 'set', day: null })} className="ox-lobby-go"><Play size={20} fill="currentColor" />{t('practiceStart')}</button>}
                  {user && lobby.open && !me?.over && !me?.void && <p className="ox-lobby-void">{t('voidRule')}</p>}
                </div>
              </>}
              <ol className="ox-lobby-worlds" aria-label={t('worlds')}>{STAGES.map((s, i) => { const w = s.id as World, n = lobby?.reach?.[i]; return <li key={w} data-w={w}><OxScene world={w} /><span className="ox-lobby-marks" aria-hidden><OxMark world={w} kind="O" /><OxMark world={w} kind="X" /></span><b>{t(`level.${w}`)}</b><small>{n ? t('reachN', { n }) : t('nQuestions', { n: s.to - s.from + 1 })}</small></li>; })}</ol>
            </section>

            {solo?.open && (
              <section className="ox-panel" data-ox-solo-card>
                <div className="ox-row"><span className="ox-badge" style={{ background: '#ffd45e', color: '#1a1206' }}><Endless size={24} strokeWidth={2.6} /></span><div><h2>{t('solo')}</h2><p>{t('soloLead')}</p></div></div>
                {!!solo.me?.n && <p className="ox-solo-mine" data-ox-solo-mine><b>{accText(solo.me.acc ?? 0)}</b><span>{t('soloN', { n: solo.me.n })}</span><span>{solo.me.rank ? t('soloRank', { n: solo.me.rank, all: solo.players }) : solo.me.need > 0 ? t('soloNeed', { n: solo.me.need }) : t('soloHidden')}</span></p>}
                {user ? <button type="button" onClick={() => go({ kind: 'solo' })} data-ox-to-solo className="ox-solo-go"><Play size={17} fill="currentColor" />{t(solo.me?.n ? 'soloGoOn' : 'soloStart')}</button>
                  : authReady && <div className="ox-guest"><p>{t('soloSignIn')}</p><AuthButton full source="ox_quiz" /></div>}
              </section>)}

            {past.length > 0 && (
              <section className="ox-panel" data-ox-past>
                <div className="ox-row"><span className="ox-badge" style={{ background: '#2f57ff' }}><History size={21} /></span><div><h2>{t('past')}</h2><p>{t('pastLead')}</p></div></div>
                <ul className="ox-past">{pastShown.map((d) => <li key={d}><button type="button" onClick={() => go({ kind: 'set', day: d })} data-ox-past-day={d}>{dayLabel(d, en)}</button></li>)}</ul>
                {past.length > PAST_PAGE && <p className="ox-past-nav"><button type="button" aria-label={t('newer')} disabled={!pastAt} onClick={() => setPastAt((n) => n - 1)}><ChevronLeft size={17} /></button><button type="button" aria-label={t('older')} disabled={!pastMore} onClick={() => setPastAt((n) => n + 1)}><ChevronRight size={17} /></button></p>}
              </section>)}

            {lobby?.practice && <button type="button" onClick={() => enter({ kind: 'set', day: null })} data-ox-to-practice className="ox-panel ox-row w-full text-left transition active:scale-[.985]"><span className="ox-badge" style={{ background: '#e4203a' }}><Shuffle size={21} /></span><span className="min-w-0 flex-1"><b className="ox-h">{t('practice')}</b><span className="ox-p">{t('practiceLead')}</span></span></button>}

            <section className="ox-panel">
              <h2 className="ox-title"><Crown size={16} className="text-[#ffd45e]" />{t('icons')}</h2>
              <ul className="ox-icons">{OX_TIERS.map((x) => <li key={x} data-king={x === 'king' || undefined}><span><OxIconStone id={`lb${x}`} name={t(`icon.${x}`)} size={x === 'king' ? 76 : 60} tier={x} /></span><b>{t(`icon.${x}`)}</b><small>{t(`iconHow.${x}`)}</small></li>)}</ul>
            </section>
          </div>

          {inLobby && <PlayAreaAd grid tone="dark" bar="#0f0c17" />}
          <aside className="min-w-0 space-y-4">
            <section className="ox-panel" data-ox-ranking>
              <h2 className="ox-title"><Trophy size={16} className="text-[#ffd45e]" />{t('todayRanking')}{lobby && <small>{t('playersN', { n: lobby.players })}</small>}</h2>
              {lobby?.ranking.length ? <Rows t={t} rows={lobby.ranking.slice(0, ROWS)} /> : <p className="ox-none-yet">{t(lobby && !lobby.open ? 'noRankingYet' : 'noRanking')}</p>}
              {me?.over && me.rank && me.rank > ROWS && <div className="mt-1 border-t border-dashed border-white/15 pt-1"><Rows t={t} rows={[{ rank: me.rank, name: t('me'), stone: null, score: me.score, ms: me.ms, me: true }]} /></div>}
              {!!lobby?.yesterday.length && <div className="mt-3 border-t border-white/10 pt-2.5"><p className="text-[12px] font-black text-white/55">{t('yesterday')}</p><Rows t={t} rows={lobby.yesterday} /></div>}
              <p className="ox-foot">{t('rankNote')}</p>
            </section>
            {solo?.open && (
              <section className="ox-panel" data-ox-solo-ranking>
                <h2 className="ox-title"><Endless size={17} className="text-[#ffd45e]" />{t('soloRanking')}<small>{t('playersN', { n: solo.players })}</small></h2>
                {solo.ranking.length ? <SoloRows t={t} rows={solo.ranking.slice(0, ROWS)} /> : <p className="ox-none-yet">{t('noSoloRanking', { n: solo.min })}</p>}
                {solo.me?.rank && solo.me.rank > ROWS && <div className="mt-1 border-t border-dashed border-white/15 pt-1"><SoloRows t={t} rows={[{ rank: solo.me.rank, name: t('me'), stone: null, acc: solo.me.acc ?? 0, n: solo.me.n, me: true }]} /></div>}
                <p className="ox-foot">{t('soloRankNote', { n: solo.min })}</p>
              </section>)}
            {!!lobby?.best.length && <section className="ox-panel"><h2 className="ox-title"><Swords size={16} className="text-[#ff9b8f]" />{t('bestRanking')}</h2><Rows t={t} rows={lobby.best.slice(0, 10)} tag={(r) => (r.day ? dayLabel(r.day, en) : null)} /></section>}
            {!!lobby?.history?.length && <section className="ox-panel"><h2 className="ox-title">{t('history')}</h2><ul className="ox-history">{lobby.history.slice(0, 12).map((r) => <li key={r.day}><small>{Number(r.day.slice(5, 7))}/{Number(r.day.slice(8, 10))}</small><b>{r.score}</b></li>)}</ul></section>}
            {MUSIC_READY && <p className="px-1 text-center text-[11px] font-bold text-white/35">{t('musicCredit', { name: TRACK.name, ten: TRACK.tenName })}</p>}
          </aside>
        </div>
      </main>

      {rules && <div className="ox-ask" onClick={() => setRules(null)}><section role="dialog" aria-modal="true" aria-label={t('rules')} onClick={(e) => e.stopPropagation()} data-ox-rules><h2>{t('rulesTitle')}</h2><ul>{(['one', 'two', 'three', 'out', 'leave'] as const).map((k) => <li key={k} data-strong={k === 'out' || k === 'leave' || undefined}>{t(`rule.${k}`)}</li>)}</ul><button type="button" className="ox-ask-stay" data-ox-ok onClick={() => { markRulesSeen(); const then = rules.then; setRules(null); if (then) enter(then); }}>{t(rules.then ? 'goNow' : 'gotIt')}</button></section></div>}
      {run && <OxRun key={run.key} mode={run.mode} music={{ ...music, toggle: toggleMusic }} onLive={setLive} onSolo={solo?.open && run.mode.kind !== 'solo' ? () => enter({ kind: 'solo' }) : undefined} onClose={close} />}
    </div>
  );
}

/** The days gone by, the newest first. */
function pastDays(first: string, last: string) { const out: string[] = []; for (let d = last; d >= first && out.length < 400; d = dayBefore(d)) out.push(d); return out; }

const TOP = ['#ffd45e', '#dfe6f2', '#e8a06a'];
type Line = { rank: number; name: string | null; stone: string | null; me: boolean };
function Row({ r, main, sub }: { r: Line; main: string; sub: string }) {
  return (
    <li className={`flex h-11 items-center gap-2 rounded-xl px-2.5 ${r.me ? 'bg-[#2f57ff] text-white' : 'bg-white/[.05]'}`}>
      <span className="w-6 shrink-0 text-center font-mono text-[13px] font-black" style={{ color: TOP[r.rank - 1] ?? 'rgba(255,255,255,.55)' }}>{r.rank}</span>
      {r.stone && r.name && <Stone name={r.name} size={26} stone={r.stone} />}
      <span className="min-w-0 flex-1 truncate text-[13.5px] font-extrabold">{r.name ?? '—'}</span>
      <span className="shrink-0 text-right leading-none"><span className="block font-mono text-[14.5px] font-black tabular-nums">{main}</span><span className="mt-1 block font-mono text-[10px] font-bold text-white/50">{sub}</span></span>
    </li>);
}
/** Rows of a ranking shown; my own place comes under them when it is further down. */
const ROWS = 10;
function Rows({ rows, tag, t }: { rows: OxRow[]; tag?: (r: OxRow) => string | null; t: OxT }) { return <ol className="mt-2.5 space-y-1">{rows.map((r, i) => <Row key={`${r.rank}-${i}`} r={r} main={`${r.score}/${TOTAL}`} sub={tag?.(r) ?? t('secs', { n: fmtSecs(r.ms) })} />)}</ol>; }
function SoloRows({ rows, t }: { rows: OxSoloRow[]; t: OxT }) { return <ol className="mt-2.5 space-y-1">{rows.map((r, i) => <Row key={`${r.rank}-${i}`} r={r} main={accText(r.acc)} sub={t('nQuestions', { n: r.n })} />)}</ol>; }
