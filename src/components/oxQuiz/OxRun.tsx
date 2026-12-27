"use client";

// One run of OX:실력과운. The server hands out a question when it is asked for and owns its deadline; this screen shows it,
// keeps the clock on the server's time, and sends the choice. Between questions no clock runs.
//   card → 3·2·1 → live → lock → hit → said → live … ; a new stage opens by itself (card) and goes straight on.
// A wrong answer or none in time ends the day's run: its explanation, then the summary. void / closed: it cannot go on.
// Leaving the screen while a question is live voids the run (AWAY_GRACE_MS lets a flicker go); a reload or a dropped line
// comes back to the same question with the time that is left.
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useTranslations } from 'next-intl';
import { Loader2, Volume2, VolumeX, WifiOff, X } from 'lucide-react';
import { oxAway, oxLock, oxOpen, oxPick, oxStart, oxVoid, type OxAnswer, type OxMark, type OxOutcome, type OxQuestion, type OxShares } from '@/lib/oxApi';
import { ANSWER_MS, AWAY_GRACE_MS, HERE, TOTAL, comeBack, goAway, isVoid, leftOf, opensWorld, picksOf, secondsOf, stageOf, type Beat, type Pick } from '@/lib/ox/rules';
import { useBack } from '@/components/puzzleHalf/HalfScreen';
import { OxScene, type World } from './OxArt';
import OxPlay, { OxPips } from './OxPlay';
import OxSaid from './OxSaid';
import OxCard from './OxCard';
import OxSummary from './OxSummary';
import { buzz, countSound, endSound, lockSound, oxSoundOn, pickSound, rightSound, setOxSound, stageSound, tickSound, waitSound, wakeOxSound, wrongSound } from './oxSound';

export type OxT = ReturnType<typeof useTranslations<'OxQuiz'>>;
type Phase = 'loading' | 'card' | 'count' | 'live' | 'lock' | 'hit' | 'said' | 'summary' | 'void' | 'closed';
/** The held breath between the answer given and the answer known; then the hit, before the explanation slides in. */
const HOLD_MS = 620, HIT_MS = 1250;
/** How long a new stage shows its name before its first question comes. */
const CARD_MS = 2300;
export const worldOf = (idx: number): World => (idx >= TOTAL ? 6 : stageOf(Math.max(1, idx)));
const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
export const streakOf = (marks: OxMark[]) => { let n = 0; for (let i = marks.length - 1; i >= 0 && marks[i].ok; i--) n++; return n; };

export default function OxRun({ fresh, onClose }: { fresh: boolean; onClose: () => void }) {
  const t = useTranslations('OxQuiz'), en = useLocale() === 'en';
  const [phase, setPhase] = useState<Phase>('loading');
  const [run, setRun] = useState<{ id: string; day: string; sample: boolean } | null>(null);
  const [marks, setMarks] = useState<OxMark[]>([]);
  const [idx, setIdx] = useState(1);
  const [q, setQ] = useState<OxQuestion | null>(null);
  const [pick, setPick] = useState<Pick | null>(null);
  const [shares, setShares] = useState<OxShares | null>(null);
  const [answer, setAnswer] = useState<OxAnswer | null>(null);
  const [beat, setBeat] = useState<Beat | null>(null); // before the answer on the screen
  const [outcome, setOutcome] = useState<OxOutcome | null>(null);
  const [secs, setSecs] = useState(10);
  const [count, setCount] = useState(3);
  const [asking, setAsking] = useState(false);
  const [offline, setOffline] = useState(false);
  const [sound, setSound] = useState(oxSoundOn);
  const [ended, setEnded] = useState(false); // the last answer was given just now
  const [held, setHeld] = useState(false); // the next question waits for a tap: after a reload, or when nobody is looking
  const [host, setHost] = useState<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement>(null), deadline = useRef(0), pickRef = useRef<Pick | null>(null), pickedAt = useRef(0), live = useRef(false), away = useRef(HERE), leaving = useRef(false), alive = useRef(true);

  useEffect(() => { const h = document.documentElement; h.classList.add('ox-hold'); setHost(document.body); alive.current = true; return () => { alive.current = false; h.classList.remove('ox-hold'); }; }, []); // eslint-disable-line react-hooks/set-state-in-effect -- the screen lives outside the page's tree

  // ── start, and coming back to a run ──
  const show = useCallback((x: OxQuestion) => { // the question is on: its clock is the server's
    deadline.current = performance.now() + (x.deadline - x.now); pickRef.current = x.pick; live.current = true;
    away.current = document.visibilityState === 'hidden' ? goAway(HERE, performance.now()) : HERE;
    setQ(x); setIdx(x.idx); setPick(x.pick); setShares(x.shares); setAnswer(null); setOffline(false);
    const left = leftOf(deadline.current, performance.now()); setSecs(secondsOf(left)); root.current?.style.setProperty('--p', String(left / ANSWER_MS));
    setPhase('live');
  }, []);
  const load = useCallback(async (again: boolean) => {
    setPhase('loading'); setOffline(false);
    const { data, error } = await oxStart(again);
    if (!alive.current) return;
    if (!data) { setOffline(error === 'network'); setPhase('closed'); return; }
    setRun({ id: data.id, day: data.day, sample: data.sample }); setMarks(data.marks); setBeat(data.beat); setOutcome(data.outcome);
    if (data.void) setPhase('void'); else if (data.over) setPhase('summary'); else if (data.open) show(data.open); else { setIdx(data.marks.length + 1); setHeld(data.marks.length > 0); setPhase('card'); }
  }, [show]);
  const loaded = useRef(false);
  useEffect(() => { if (!loaded.current) { loaded.current = true; void load(fresh); } }, [load, fresh]);

  const open = useCallback(async (n: number) => {
    if (!run) return;
    const { data, error } = await oxOpen(run.id, n);
    if (!alive.current) return;
    if (data) show(data); else if (error === 'void') setPhase('void'); else { setOffline(true); setPhase('closed'); }
  }, [run, show]);

  // ── the clock: `--p` every frame, a number and a sound every second, the end at nought ──
  const lock = useCallback(async (given: Pick | null) => {
    if (!run || !q || !live.current) return;
    live.current = false; setPhase('lock'); if (given !== null) lockSound(); waitSound(); buzz(12);
    const [{ data, error }] = await Promise.all([oxLock(run.id, q.idx, given), wait(HOLD_MS)]);
    if (!alive.current) return;
    if (!data) { if (error === 'void') setPhase('void'); else { setOffline(true); setPhase('closed'); } return; }
    const all = [...marks, { idx: data.idx, pick: data.pick, ok: data.ok, ms: data.ms }];
    setAnswer(data); setPick(data.pick); setMarks(all); setOutcome(data.outcome); setPhase('hit');
    if (data.ok) { rightSound(streakOf(all), data.idx === TOTAL); buzz(data.idx === TOTAL ? [20, 40, 20, 40, 60] : [14, 30, 22]); } else { wrongSound(); buzz(90); }
  }, [run, q, marks]);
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
    if (!live.current || !run || !q || performance.now() < deadline.current - ANSWER_MS) return;
    wakeOxSound();
    if (pickRef.current === p) { if (performance.now() - pickedAt.current > 140) void lock(p); return; }
    pickRef.current = p; pickedAt.current = performance.now(); setPick(p); pickSound(picksOf(q.idx).indexOf(p)); buzz(8);
    void oxPick(run.id, q.idx, p).then((r) => { if (r.data && alive.current) setShares((s) => s ?? r.data!.shares); });
  }, [run, q, lock]);
  useEffect(() => {
    if (phase !== 'live' || asking) return;
    const key = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase(), p: Pick | null = idx === TOTAL ? (/^[1-5]$/.test(k) ? (Number(k) as Pick) : null) : k === 'o' || k === 'arrowleft' ? 'O' : k === 'x' || k === 'arrowright' ? 'X' : null;
      if (p !== null) { e.preventDefault(); choose(p); } else if (k === 'enter' && pickRef.current !== null && !(e.target instanceof HTMLButtonElement)) choose(pickRef.current);
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [phase, asking, idx, choose]);

  // ── leaving the screen ──
  const runId = run?.id;
  const voidIt = useCallback(() => { if (!runId || !live.current) return; live.current = false; setAsking(false); setPhase('void'); void oxVoid(runId); }, [runId]);
  useEffect(() => {
    if (!runId) return;
    let timer = 0;
    // a reload or a closed tab says pagehide before it says hidden: that is a dropped line, not a look elsewhere
    const bye = () => { leaving.current = true; };
    const back = (e: PageTransitionEvent) => { leaving.current = false; if (e.persisted) void load(false); };
    const see = () => {
      if (!live.current || leaving.current) return;
      const now = performance.now(), gone = document.visibilityState === 'hidden';
      away.current = gone ? goAway(away.current, now) : comeBack(away.current, now);
      oxAway(runId, idx, gone); window.clearTimeout(timer);
      if (isVoid(away.current, now)) voidIt(); else if (gone) timer = window.setTimeout(voidIt, AWAY_GRACE_MS - away.current.total + 20);
    };
    window.addEventListener('pagehide', bye); window.addEventListener('pageshow', back); document.addEventListener('visibilitychange', see);
    return () => { window.clearTimeout(timer); window.removeEventListener('pagehide', bye); window.removeEventListener('pageshow', back); document.removeEventListener('visibilitychange', see); };
  }, [runId, idx, voidIt, load]);

  // ── between questions ──
  useEffect(() => { if (phase !== 'hit') return; const id = window.setTimeout(() => setPhase('said'), HIT_MS + (idx === TOTAL ? 700 : 0)); return () => window.clearTimeout(id); }, [phase, idx]);
  const world: World = worldOf(idx);
  const started = useRef(0);
  useEffect(() => { if (phase === 'card') stageSound(worldOf(idx)); }, [phase, idx]);
  useEffect(() => {
    if (phase !== 'count') return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches; let n = 3; countSound(false);
    const id = window.setInterval(() => { n -= 1; if (n > 0) { setCount(n); countSound(n === 1); } else { window.clearInterval(id); if (document.visibilityState === 'hidden') { setHeld(true); setPhase('card'); } else void open(idx); } }, calm ? 700 : 620);
    return () => window.clearInterval(id);
  }, [phase, idx, open]);
  // a stage opens by itself: its name, then its first question. The very first one goes through 3·2·1. Never while nobody looks.
  useEffect(() => {
    if (phase !== 'card' || held) return;
    const id = window.setTimeout(() => { if (document.visibilityState === 'hidden') setHeld(true); else if (idx === 1) { setCount(3); setPhase('count'); } else void open(idx); }, idx === 1 ? 1500 : CARD_MS);
    return () => window.clearTimeout(id);
  }, [phase, held, idx, open]);
  const go = useCallback(() => {
    if (performance.now() - started.current < 350) return; // the tap that ended the last screen
    started.current = performance.now(); wakeOxSound();
    if (phase === 'card') { if (held) { setHeld(false); setCount(3); setPhase('count'); } return; }
    if (phase !== 'said' || !answer) return;
    setBeat(answer.beat);
    if (answer.outcome) { setEnded(true); endSound(); setPhase('summary'); return; }
    const n = answer.idx + 1;
    if (opensWorld(n)) { setIdx(n); setPhase('card'); } else void open(n);
  }, [phase, held, answer, open]);
  useEffect(() => {
    if (phase !== 'said' && phase !== 'card') return;
    const key = (e: KeyboardEvent) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !(e.target instanceof HTMLButtonElement)) { e.preventDefault(); go(); } };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [phase, go]);

  const leave = useCallback(() => { if (live.current) setAsking((a) => !a); else onClose(); }, [onClose]);
  useBack(leave);
  if (!host) return null;

  const playing = phase === 'live' || phase === 'lock' || phase === 'hit';
  const body = phase === 'summary' ? <OxSummary t={t} marks={marks} outcome={outcome} fresh={ended} sample={!!run?.sample} onClose={onClose} /> : (
    <>
      <Sky world={world} />
      <div className="ox-col">
        <header className="ox-top">
          <button type="button" className="ox-dot" aria-label={t('close')} onClick={leave}><X size={19} /></button>
          <p className="ox-where"><b>{t(`level.${world}`)}</b><span>{Math.min(idx, TOTAL)}/{TOTAL}</span></p>
          <button type="button" className="ox-dot" aria-label={t('sound')} aria-pressed={sound} onClick={() => { const v = !sound; setSound(v); setOxSound(v); wakeOxSound(); }}>{sound ? <Volume2 size={17} /> : <VolumeX size={17} />}</button>
        </header>
        <OxPips marks={marks} now={idx} />
        {playing && q && <OxPlay key={q.idx} t={t} en={en} world={world} q={q} secs={secs} pick={pick} shares={answer?.shares ?? shares} answer={answer} phase={phase === 'lock' ? 'lock' : phase === 'hit' ? 'hit' : 'live'} streak={streakOf(marks)} onPick={choose} />}
        {phase === 'said' && answer && q && run && <OxSaid t={t} en={en} world={world} q={q} answer={answer} before={beat} streak={streakOf(marks)} run={run.id} onNext={go} />}
        {phase === 'card' && <OxCard t={t} world={world} idx={idx} held={held} onGo={go} />}
        {phase === 'count' && <div className="ox-count" aria-live="assertive"><b key={count}>{count}</b></div>}
        {phase === 'loading' && !q && <Loader2 className="ox-spin" size={28} />}
        {phase === 'void' && <Notice title={t('voidTitle')} lead={t('voidLead')} button={t('toLobby')} onClick={onClose} />}
        {phase === 'closed' && <Notice icon title={t('errNetwork')} lead={offline ? t('errNetworkLead') : ''} button={t('retry')} onClick={() => void load(false)} />}
      </div>
      {phase === 'live' && secs <= 3 && <i aria-hidden className="ox-hot" />}
      {asking && phase === 'live' && (
        <div className="ox-ask" onClick={() => setAsking(false)}><section role="dialog" aria-modal="true" aria-label={t('leaveTitle')} onClick={(e) => e.stopPropagation()}>
          <h2>{t('leaveTitle')}</h2><p>{t('leaveLead')}</p>
          <button type="button" className="ox-ask-stay" onClick={() => setAsking(false)}>{t('leaveStay')}</button>
          <button type="button" onClick={() => { voidIt(); onClose(); }}>{t('leaveGo')}</button>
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
