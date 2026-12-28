"use client";

// Playing OX:실력과운. The server hands out a question when it is asked for and owns its deadline; this screen shows it,
// keeps the clock on the server's time, and sends the choice. Between questions no clock runs.
//   card → 3·2·1 → live → lock → hit → said → live … ; a new stage opens by itself (card) and goes straight on.
// daily: a wrong answer or none in time ends the run: its explanation, then the summary. Leaving the screen while a question
//   is live voids the run (AWAY_GRACE_MS lets a flicker go); a reload or a dropped line comes back to the same question.
// solo: one question after another, whatever its level; a wrong answer ends nothing, leaving makes that question wrong.
// set (practice, a day gone by): the twenty with nothing recorded; a wrong answer ends nothing.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { Loader2, Music2, Volume2, VolumeX, WifiOff, X } from 'lucide-react';
import { checkNewIcons } from '@/components/IconUnlock';
import { countOxPlay, oxPlayer, type OxAnswer, type OxMark, type OxMode, type OxOutcome, type OxQuestion, type OxReach, type OxSoloMe } from '@/lib/oxApi';
import { ANSWER_MS, AWAY_GRACE_MS, HERE, TOTAL, comeBack, goAway, isVoid, leftOf, opensWorld, picksOf, secondsOf, stageOf, type Beat, type Pick } from '@/lib/ox/rules';
import { ScreenTopAd } from '@/components/PlayExtraAds';
import { useBack } from '@/components/puzzleHalf/HalfScreen';
import { OxScene, type World } from './OxArt';
import OxPlay, { OxPips, OxSoloBar } from './OxPlay';
import OxSaid from './OxSaid';
import OxCard from './OxCard';
import OxSummary from './OxSummary';
import { MUSIC_READY, cue, wakeCue, type OxMusic } from './oxMusic';
import { buzz, countSound, endSound, lockSound, oxSoundOn, pickSound, rightSound, setOxSound, stageSound, tickSound, waitSound, wakeOxSound, wrongSound } from './oxSound';

export type OxT = ReturnType<typeof useTranslations<'OxQuiz'>>;
type Phase = 'loading' | 'card' | 'count' | 'live' | 'lock' | 'hit' | 'said' | 'summary' | 'void' | 'gone' | 'done' | 'closed';
/** The held breath between the answer given and the answer known; then the hit, before the explanation slides in. */
const HOLD_MS = 620, HIT_MS = 1250;
/** How long a new stage shows its name before its first question comes. */
const CARD_MS = 2300, FINALE_MS = 4200;
export const worldOf = (idx: number): World => (idx >= TOTAL ? 6 : stageOf(Math.max(1, idx)));
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
export const streakOf = (marks: OxMark[]) => { let n = 0; for (let i = marks.length - 1; i >= 0 && marks[i].ok; i--) n++; return n; };

export default function OxRun({ mode, music, onLive, onSolo, onClose }: { mode: OxMode; music: OxMusic; onLive: (on: boolean) => void; onSolo?: () => void; onClose: () => void }) {
  const t = useTranslations('OxQuiz'), en = useLocale() === 'en';
  const [phase, setPhase] = useState<Phase>('loading');
  const [player] = useState(() => oxPlayer(mode)), solo = mode.kind === 'solo', daily = mode.kind === 'daily';
  const [day, setDay] = useState<string | null>(null), [total, setTotal] = useState(TOTAL);
  const [me, setMe] = useState<OxSoloMe | null>(null), [reach, setReach] = useState<OxReach | null>(null);
  const [marks, setMarks] = useState<OxMark[]>([]);
  const [idx, setIdx] = useState(1);
  const [q, setQ] = useState<OxQuestion | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [answer, setAnswer] = useState<OxAnswer | null>(null);
  const [beat, setBeat] = useState<Beat | null>(null); // before the answer on the screen
  const [outcome, setOutcome] = useState<OxOutcome | null>(null);
  const [secs, setSecs] = useState(10);
  const [count, setCount] = useState(3);
  const [asking, setAsking] = useState(false);
  const [why, setWhy] = useState('');
  const [sound, setSound] = useState(oxSoundOn);
  const [ended, setEnded] = useState(false); // the last answer was given just now
  const [held, setHeld] = useState(false); // the next question waits for a tap: after a reload, or when nobody is looking
  const [host, setHost] = useState<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement>(null), deadline = useRef(0), pickRef = useRef<Pick | null>(null), pickedAt = useRef(0), live = useRef(false), away = useRef(HERE), leaving = useRef(false), alive = useRef(true);

  useEffect(() => { const h = document.documentElement; h.classList.add('ox-hold'); setHost(document.body); alive.current = true; return () => { alive.current = false; cue(null); h.classList.remove('ox-hold'); }; }, []); // eslint-disable-line react-hooks/set-state-in-effect -- the screen lives outside the page's tree

  // ── start, and coming back to a run ──
  const show = useCallback((x: OxQuestion) => { // the question is on: its clock is the server's
    deadline.current = performance.now() + (x.deadline - x.now); pickRef.current = x.pick; live.current = true;
    away.current = document.visibilityState === 'hidden' ? goAway(HERE, performance.now()) : HERE;
    setQ(x); setIdx(x.idx); setPick(x.pick); setAnswer(null);
    const left = leftOf(deadline.current, performance.now()); setSecs(secondsOf(left)); root.current?.style.setProperty('--p', String(left / ANSWER_MS));
    setPhase('live'); cue(deadline.current - performance.now());
  }, []);
  const stuck = useCallback((e: string | null) => { setWhy(e ?? 'network'); setPhase(e === 'void' ? 'void' : 'closed'); }, []);
  const load = useCallback(async () => {
    setPhase('loading');
    const { data, error } = await player.start();
    if (!alive.current) return;
    if (!data) { stuck(error); return; }
    setMe(data.me); setTotal(data.total);
    if (data.missed) { setQ(data.missed.q); setIdx(data.missed.q.idx); setAnswer(data.missed.answer); setPick(data.missed.answer.pick); setPhase('said'); return; }
    if (data.done) { setPhase('done'); return; }
    if (data.running) { show(data.running); return; }
    const r = data.run;
    if (!r) { setIdx(solo && data.me ? data.me.n + 1 : 1); setPhase('card'); return; }
    setDay(r.day); setMarks(r.marks); setBeat(r.beat); setOutcome(r.outcome); setReach(r.reach);
    if (r.void) setPhase('void'); else if (r.over) setPhase('summary'); else if (r.open) show(r.open); else { setIdx(r.marks.length + 1); setHeld(r.marks.length > 0); setPhase('card'); }
  }, [show, stuck, player, solo]);
  useEffect(() => { onLive(phase === 'live'); }, [phase, onLive]);
  const loaded = useRef(false);
  useEffect(() => { if (!loaded.current) { loaded.current = true; countOxPlay(); void load(); } }, [load]);

  const open = useCallback(async (n: number) => {
    const { data, error } = await player.open(n);
    if (!alive.current) return;
    if (data) show(data); else if (!error && solo) setPhase('done'); else stuck(error);
  }, [player, show, stuck, solo]);

  // ── the clock: `--p` every frame, a number and a sound every second, the end at nought ──
  const lock = useCallback(async (given: Pick | null) => {
    if (!q || !live.current) return;
    live.current = false; setPhase('lock'); cue(null); if (given !== null) lockSound(); waitSound(); buzz(12);
    const [{ data, error }] = await Promise.all([player.lock(q.idx, given), wait(HOLD_MS)]);
    if (!alive.current) return;
    if (!data) { if (error === 'skip') void open(q.idx); else stuck(error); return; } // skip: the question was taken out meanwhile
    const all = [...marks, { idx: data.idx, pick: data.pick, ok: data.ok, ms: data.ms }];
    setAnswer(data); setPick(data.pick); setMarks(all); setOutcome(data.outcome ?? null); setReach(data.reach ?? null); if (data.me) setMe(data.me); if (data.badges?.length) checkNewIcons(2600); setPhase('hit');
    if (data.ok) { rightSound(streakOf(all), !!q.choices); buzz(q.choices ? [20, 40, 20, 40, 60] : [14, 30, 22]); } else { wrongSound(); buzz(90); }
  }, [player, q, marks, open, stuck]);
  useEffect(() => {
    if (phase !== 'live') return;
    let id = 0, shown = secondsOf(leftOf(deadline.current, performance.now()));
    const frame = () => {
      const left = leftOf(deadline.current, performance.now()), s = secondsOf(left);
      root.current?.style.setProperty('--p', (left / ANSWER_MS).toFixed(4));
      if (s !== shown) { shown = s; setSecs(s); if (s > 0) tickSound(s); }
      if (left <= 0) { void lock(pickRef.current); return; }
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [phase, lock]);

  // ── choosing: the first tap chooses, the same one again locks ──
  const choose = useCallback((p: Pick) => {
    if (!live.current || !q || performance.now() < deadline.current - ANSWER_MS) return;
    wakeOxSound(); wakeCue();
    if (pickRef.current === p) { if (performance.now() - pickedAt.current > 140) void lock(p); return; }
    pickRef.current = p; pickedAt.current = performance.now(); setPick(p); pickSound(picksOf(!!q.choices).indexOf(p)); buzz(8);
    player.pick(q.idx, p);
  }, [player, q, lock]);
  useEffect(() => {
    if (phase !== 'live' || asking) return;
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase(), p: Pick | null = q?.choices ? (/^[1-5]$/.test(k) ? (Number(k) as Pick) : null) : k === 'o' || k === 'arrowleft' ? 'O' : k === 'x' || k === 'arrowright' ? 'X' : null;
      if (p !== null) { e.preventDefault(); choose(p); } else if (k === 'enter' && pickRef.current !== null && !(e.target instanceof HTMLButtonElement)) choose(pickRef.current);
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [phase, asking, q, choose]);

  // ── leaving the screen ──
  const ranked = mode.kind !== 'set';
  const giveUp = useCallback(() => { if (!live.current) return; live.current = false; cue(null); setAsking(false); setPhase(daily ? 'void' : 'gone'); return player.leave(idx); }, [player, idx, daily]);
  useEffect(() => {
    if (!ranked) return;
    let timer = 0;
    // a reload or a closed tab says pagehide before it says hidden: that is a dropped line, not a look elsewhere
    const bye = () => { leaving.current = true; };
    const back = (e: PageTransitionEvent) => { leaving.current = false; if (e.persisted) void load(); };
    const see = () => {
      if (!live.current || leaving.current) return;
      const now = performance.now(), gone = document.visibilityState === 'hidden';
      away.current = gone ? goAway(away.current, now) : comeBack(away.current, now);
      player.away(idx, gone); window.clearTimeout(timer);
      if (isVoid(away.current, now)) void giveUp(); else if (gone) timer = window.setTimeout(() => void giveUp(), AWAY_GRACE_MS - away.current.total + 20);
    };
    window.addEventListener('pagehide', bye); window.addEventListener('pageshow', back); document.addEventListener('visibilitychange', see);
    return () => { window.clearTimeout(timer); window.removeEventListener('pagehide', bye); window.removeEventListener('pageshow', back); document.removeEventListener('visibilitychange', see); };
  }, [ranked, player, idx, giveUp, load]);

  // ── between questions ──
  useEffect(() => { if (phase !== 'hit') return; const id = window.setTimeout(() => setPhase('said'), HIT_MS + (q?.choices ? 700 : 0)); return () => window.clearTimeout(id); }, [phase, q]);
  const world: World = solo ? q?.stage ?? 1 : worldOf(idx);
  const started = useRef(0);
  useEffect(() => { if (phase === 'card') { stageSound(solo ? 1 : worldOf(idx)); if (!solo && worldOf(idx) === 5) buzz([30, 60, 30, 60, 90]); } }, [phase, idx, solo]);
  useEffect(() => {
    if (phase !== 'count') return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; let n = 3; countSound(false);
    const id = window.setInterval(() => { n -= 1; if (n > 0) { setCount(n); countSound(n === 1); } else { window.clearInterval(id); if (document.visibilityState === 'hidden') { setHeld(true); setPhase('card'); } else void open(idx); } }, calm ? 700 : 620);
    return () => window.clearInterval(id);
  }, [phase, idx, open]);
  // a stage opens by itself: its name, then its first question. The very first one goes through 3·2·1. Never while nobody looks.
  useEffect(() => {
    if (phase !== 'card' || held) return;
    const id = window.setTimeout(() => { if (document.visibilityState === 'hidden') setHeld(true); else if (idx === 1 || solo) { setCount(3); setPhase('count'); } else void open(idx); }, idx === 1 || solo ? 1500 : worldOf(idx) === 5 ? FINALE_MS : CARD_MS);
    return () => window.clearTimeout(id);
  }, [phase, held, idx, solo, open]);
  const go = useCallback(() => {
    if (performance.now() - started.current < 350) return; // the tap that ended the last screen
    started.current = performance.now(); wakeOxSound();
    if (phase === 'card') { if (held) { setHeld(false); setCount(3); setPhase('count'); } return; }
    if (phase !== 'said' || !answer) return;
    if (answer.beat) setBeat(answer.beat);
    if (answer.outcome || (!solo && answer.idx >= total)) { setEnded(true); endSound(); setPhase('summary'); return; }
    const n = answer.idx + 1;
    if (!solo && opensWorld(n)) { setIdx(n); setPhase('card'); } else void open(n);
  }, [phase, held, answer, solo, total, open]);
  useEffect(() => {
    if (phase !== 'said' && phase !== 'card') return;
    const key = (e: KeyboardEvent) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); go(); } };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [phase, go]);

  const leave = useCallback(() => { if (live.current) setAsking((a) => !a); else onClose(); }, [onClose]);
  useBack(leave);
  if (!host) return null;

  const playing = phase === 'live' || phase === 'lock' || phase === 'hit';
  const errKey = /sign_in|JWT|permission/.test(why) ? 'errSignIn' : /rate/.test(why) ? 'errRate' : /not_ready|closed|order/.test(why) ? 'errNotReady' : 'errNetwork';
  const body = phase === 'summary' ? <OxSummary t={t} mode={mode} day={day} marks={marks} total={total} outcome={outcome} reach={reach} fresh={ended} onSolo={onSolo} onClose={onClose} /> : (
    <>
      <Sky world={world} />
      <div className="ox-col">
        <ScreenTopAd tone={world === 1 || world === 4 || world === 6 ? 'light' : 'dark'} tall={false} min={640} />
        <header className="ox-top">
          <button type="button" className="ox-dot" aria-label={t('close')} onClick={leave}><X size={19} /></button>
          <p className="ox-where">{solo ? <><b>{t('solo')}</b><span>{t(`level.${world}`)}</span></> : <><b>{t(`level.${world}`)}</b><span>{Math.min(idx, total)}/{total}</span></>}</p>
          <span className="ox-dots">{MUSIC_READY && <button type="button" className="ox-dot" aria-label={t('music')} aria-pressed={music.on} data-music-toggle onClick={music.toggle}><Music2 size={17} opacity={music.on ? 1 : .35} /></button>}<button type="button" className="ox-dot" aria-label={t('sound')} aria-pressed={sound} onClick={() => { const v = !sound; setSound(v); setOxSound(v); wakeOxSound(); }}>{sound ? <Volume2 size={17} /> : <VolumeX size={17} />}</button></span>
        </header>
        {solo ? <OxSoloBar t={t} me={me} /> : <OxPips marks={marks} now={idx} />}
        {playing && q && <OxPlay key={q.idx} t={t} en={en} world={world} q={q} secs={secs} pick={pick} answer={answer} phase={phase === 'lock' ? 'lock' : phase === 'hit' ? 'hit' : 'live'} streak={streakOf(marks)} onPick={choose} />}
        {phase === 'said' && answer && q && <OxSaid t={t} en={en} world={world} mode={mode} total={total} q={q} answer={answer} before={beat} streak={streakOf(marks)} onNext={go} onQuit={onClose} />}
        {phase === 'card' && <OxCard t={t} world={world} idx={idx} held={held} mode={mode} me={me} beat={beat} onGo={go} />}
        {phase === 'count' && <div className="ox-count" aria-live="assertive"><b key={count}>{count}</b></div>}
        {phase === 'loading' && !q && <Loader2 className="ox-spin" size={28} />}
        {phase === 'void' && <Notice title={t('voidTitle')} lead={t('voidLead')} button={t('toLobby')} onClick={onClose} />}
        {phase === 'gone' && <Notice title={t(solo ? 'goneTitle' : 'pausedTitle')} lead={solo ? t('goneLead') : ''} button={t('goOn')} onClick={() => { wakeOxSound(); void open(solo ? idx + 1 : idx); }} />}
        {phase === 'done' && <Notice title={t('soloDone')} lead={t('soloDoneLead')} button={t('toLobby')} onClick={onClose} />}
        {phase === 'closed' && (errKey === 'errNetwork' ? <Notice icon title={t('errNetwork')} lead={t('errNetworkLead')} button={t('retry')} onClick={() => void load()} /> : <Notice title={t(errKey)} lead="" button={t('toLobby')} onClick={onClose} />)}
      </div>
      {phase === 'live' && secs <= 3 && <i aria-hidden className="ox-hot" />}
      {asking && phase === 'live' && (
        <div className="ox-ask" onClick={() => setAsking(false)}><section role="dialog" aria-modal="true" aria-label={t('leaveTitle')} onClick={(e) => e.stopPropagation()}>
          <h2>{t(daily ? 'leaveTitle' : solo ? 'leaveTitleSolo' : 'leaveTitleSet')}</h2>{ranked && <p>{t(daily ? 'leaveLead' : 'leaveLeadSolo')}</p>}
          <button type="button" className="ox-ask-stay" onClick={() => setAsking(false)}>{t('leaveStay')}</button>
          <button type="button" onClick={() => { void Promise.resolve(giveUp()).finally(onClose); }}>{t(daily ? 'leaveGo' : 'leaveGoSolo')}</button>
        </section></div>)}
    </>);
  return createPortal(<div ref={root} className="ox" data-w={phase === 'summary' ? undefined : world} data-phase={phase} role="dialog" aria-modal="true" aria-label={t('title')}>{body}</div>, host);
}

/** The world behind it all. A new one opens as a growing O over the old. */
function Sky({ world }: { world: World }) {
  const [seen, setSeen] = useState<{ now: World; old: World | null }>({ now: world, old: null });
  if (seen.now !== world) setSeen({ now: world, old: seen.now });
  return <>{seen.old && <div className="ox-sky" data-w={seen.old} key={`o${seen.old}`}><OxScene world={seen.old} /></div>}<div className={`ox-sky ${seen.old ? 'ox-iris' : ''}`} data-w={seen.now} key={seen.now}><OxScene world={seen.now} /></div></>;
}

function Notice({ title, lead, button, icon, onClick }: { title: string; lead: string; button: string; icon?: boolean; onClick: () => void }) {
  return <div className="ox-notice" role="alert">{icon && <WifiOff size={26} />}<h2>{title}</h2>{lead && <p>{lead}</p>}<button type="button" onClick={onClick}>{button}</button></div>;
}
