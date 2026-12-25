"use client";

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale } from 'next-intl';
import { ArrowLeftRight, Check, ChevronDown, Flag, GraduationCap, Loader2, Megaphone, RotateCcw, SkipForward, Target, Trophy, WifiOff, X } from 'lucide-react';
import ResultAd from '@/components/ResultAd';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import PlayAreaAd from '@/components/PlayAreaAd';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import Shards from '@/components/WallGoShards';
import GameHeader from '@/components/ui/GameHeader';
import { BTN, BTN_ACCENT, KICKER, MAIN, PANEL, PANEL_TITLE, SHELL, STAGE } from '@/components/ui/gameUi';
import { useFocusPlay } from '@/components/focus/focusStore';
import { useAuth } from '@/components/AuthProvider';
import {
  MSN_CALLS, type MsnDone, type MsnRun, forgetRun, msnCall, msnFinish, msnGuess, msnReady, msnCurrent, msnSkip, msnStart, msnView, savedRunId, validAnswer, validNumber, isProblemNumber,
} from '@/lib/mysterySign';
import MysterySignMark, { type MarkMood } from './MysterySignMark';
import MsnPracticeTutorial, { TUTORIAL_SEEN_KEY } from './MsnPracticeTutorial';
import { CallGauge, HintList, type HintRow, LevelPips, NumberPad, ProblemCard, Sparks, Stamp, useDigitKeys } from './MsnParts';
import { MSN_ROOT_STYLE, msnCopy } from './copy';
import { announceGameFinished } from '@/lib/gameFinished';

type Phase = 'loading' | 'intro' | 'play' | 'over';
type Fx = { kind: 'right' | 'wrong' | 'skip'; key: number; prev?: MsnDone; guess?: string } | null;
const BEST_KEY = 'puzzlthink_mystery_sign_best';
const FRONT_KEY = 'puzzlthink_mystery_sign_front';
const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; } };

const hintRows = (hints: MsnDone['hints'], prefix: string): HintRow[] =>
  hints.map((h, i) => ({ key: `${prefix}-${i}`, x: h.x, y: h.y, c: h.c, mine: h.me ?? null })).reverse();

export default function MysterySignGame() {
  const locale = useLocale();
  const c = msnCopy(locale);
  const { user } = useAuth();
  const [phase, setPhase] = useState<Phase>('loading');
  const [ready, setReady] = useState<boolean | null>(null);
  const [run, setRun] = useState<MsnRun | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'call' | 'answer'>('call');
  const [front, setFront] = useState(true);
  const [num, setNum] = useState('');
  const [ans, setAns] = useState('');
  const [fx, setFx] = useState<Fx>(null);
  const [best, setBest] = useState(0);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [tutorial, setTutorial] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const fxTimer = useRef(0);
  // 전체 모드 while playing, but nothing is at stake on leaving: the run waits on the server (no time limit, no watching).
  useFocusPlay(phase === 'play', false);

  // Is the rule set installed, and is there a run to carry on?
  // A signed-in player's run in progress follows them to any device; a signed-out one lives in this browser.
  const { ready: authReady } = useAuth();
  useEffect(() => {
    if (!authReady) return;
    let live = true;
    (async () => {
      const ok = await msnReady();
      if (!live) return;
      setReady(ok);
      setBest(readBest());
      try { setFront(localStorage.getItem(FRONT_KEY) !== 'back'); } catch { /* optional */ }
      let open: string | null = null;
      if (ok && user) open = (await msnCurrent())?.id ?? null;
      const id = savedRunId();
      if (ok && !open && id) {
        const res = await msnView(id);
        if ('id' in res && !res.over) open = res.id; else forgetRun();
      }
      if (!live) return;
      setSaved(open);
      setPhase((p) => (p === 'loading' ? 'intro' : p));
      // the tutorial opens by itself the first time (and from the header any time)
      try { if (!localStorage.getItem(TUTORIAL_SEEN_KEY) && !open) setTutorial(true); } catch { /* optional */ }
    })();
    return () => { live = false; };
  }, [authReady, user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => window.clearTimeout(fxTimer.current), []);

  const land = useCallback((res: MsnRun | { error: string }, before?: MsnRun | null) => {
    if (!('id' in res)) { setError(res.error === 'not_ready' ? c.notReady : c.offline); return null; }
    setError(null);
    setRun(res);
    if (res.over) {
      setPhase('over');
      if (before && !before.over) announceGameFinished(); // ended just now (not a finished run loaded back)
      if (res.solved > readBest()) { setBest(res.solved); try { localStorage.setItem(BEST_KEY, String(res.solved)); } catch { /* optional */ } }
    }
    const last = res.last;
    if (before && last && (last.t === 'right' || last.t === 'skip' || last.t === 'wrong')) {
      window.clearTimeout(fxTimer.current);
      setFx({ kind: last.t, key: Date.now(), prev: last.t === 'wrong' ? undefined : res.done.at(-1), guess: last.t === 'wrong' ? last.guess : undefined });
      fxTimer.current = window.setTimeout(() => setFx(null), last.t === 'wrong' ? 900 : 1500);
    }
    if (res.calls <= 0 && !res.over) setTab('answer');
    return res;
  }, [c]);

  const start = async () => {
    setBusy(true);
    const res = land(await msnStart());
    setBusy(false);
    if (res) { setPhase('play'); setTab('call'); numRef.current = ''; ansRef.current = ''; setNum(''); setAns(''); setSaved(null); setFx(null); setOpen(null); }
  };
  const resume = async () => {
    if (!saved) return;
    setBusy(true);
    const res = land(await msnView(saved));
    setBusy(false);
    if (res && !res.over) { setPhase('play'); setTab(res.calls > 0 ? 'call' : 'answer'); }
  };

  // What is typed lives in refs too: keys can arrive faster than React re-renders (a fast typist, or Enter right after
  // the last digit), and the handlers must read what was really typed.
  const numRef = useRef(''); const ansRef = useRef(''); const busyRef = useRef(false); const tabRef = useRef(tab);
  useEffect(() => { tabRef.current = tab; }, [tab]);
  const put = useCallback((k: 'call' | 'answer', v: string) => { if (k === 'call') { numRef.current = v; setNum(v); } else { ansRef.current = v; setAns(v); } }, []);
  const work = async <T,>(job: () => Promise<T>) => { busyRef.current = true; setBusy(true); try { return await job(); } finally { busyRef.current = false; setBusy(false); } };

  const call = useCallback(async () => {
    const n = numRef.current;
    if (!run || busyRef.current || !validNumber(n) || run.calls <= 0) return;
    if (run.cur && isProblemNumber(run.cur, Number(n))) return;
    put('call', '');
    await work(async () => land(await msnCall(run.id, Number(n), front), run));
  }, [run, front, land, put]);
  const guess = useCallback(async () => {
    const a = ansRef.current;
    if (!run || busyRef.current || !validAnswer(a)) return;
    put('answer', '');
    const res = await work(async () => land(await msnGuess(run.id, a), run));
    if (res && res.last?.t === 'right') setTab(res.calls > 0 ? 'call' : 'answer');
  }, [run, land, put]);
  const skip = async () => {
    if (!run || busyRef.current) return;
    put('answer', '');
    await work(async () => land(await msnSkip(run.id), run));
    setTab('call');
  };
  const finish = async () => {
    if (!run || busyRef.current) return;
    await work(async () => land(await msnFinish(run.id), run));
    setConfirmEnd(false);
  };
  const pickSide = (f: boolean) => { setFront(f); try { localStorage.setItem(FRONT_KEY, f ? 'front' : 'back'); } catch { /* optional */ } };

  const onDigit = useCallback((d: string) => {
    const k = tabRef.current;
    const t = k === 'call' ? numRef.current : ansRef.current;
    put(k, k === 'call' ? (t === '' && d === '0' ? t : (t + d).slice(0, 6)) : (t === '0' ? d : t + d).slice(0, 12));
  }, [put]);
  const onBack = useCallback(() => { const k = tabRef.current; put(k, (k === 'call' ? numRef.current : ansRef.current).slice(0, -1)); }, [put]);
  const onEnter = useCallback(() => (tabRef.current === 'call' ? call() : guess()), [call, guess]);
  useDigitKeys(phase === 'play' && !busy, onDigit, onBack, onEnter);

  const cur = run?.cur ?? null;
  const givenNum = !!cur && validNumber(num) && isProblemNumber(cur, Number(num));
  const shown = fx?.prev ?? null; // a just-finished puzzle stays up for a moment with its answer
  const mood: MarkMood = fx?.kind === 'right' ? 'right' : fx?.kind === 'wrong' ? 'wrong' : run?.last?.t === 'hint' ? 'zap' : 'idle';
  const rows = shown ? hintRows(shown.hints, `d${run?.done.length}`) : cur ? hintRows(cur.hints, `c${run?.no}`) : [];
  const freshKey = run?.last?.t === 'hint' && cur ? `c${run.no}-${cur.hints.length - 1}` : undefined;

  return (
    <div className={SHELL} style={MSN_ROOT_STYLE}>
      <Shards tint="#2a1430" />
      <GameHeader backHref="/" backLabel="PUZZLTHINK" title={c.title} titleClass="font-black" subtitle={c.subtitle}>
        <GameUpdates game="mystery_sign" /><BugReport /><LanguageSwitcher compact dark />
        <button type="button" onClick={() => setTutorial(true)} className={BTN} aria-label={c.tutorial}><GraduationCap size={14} /><span className="hidden sm:inline">{c.tutorial}</span></button>
        {phase === 'play' && <button type="button" onClick={() => setConfirmEnd(true)} className={BTN}><Flag size={14} /><span className="hidden sm:inline">{c.finish}</span></button>}
      </GameHeader>

      <main className={MAIN}>
        <section className={STAGE}>
          {error && <p className="mb-3 flex items-center gap-2 rounded-md bg-[#ff5a6e]/10 px-3 py-2 text-xs font-bold text-[#ffb0ba]"><WifiOff size={14} />{error}</p>}

          {phase === 'loading' && <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="animate-spin text-white/40" /></div>}

          {phase === 'intro' && (
            <div className="mx-auto max-w-md py-4 text-center">
              <MysterySignMark className="mx-auto h-[150px] w-[121px]" title={c.title} />
              <p className={`${KICKER} mt-3`}>CHALLENGE · {MSN_CALLS} CALLS</p>
              <h1 className="mt-1 break-keep text-2xl font-black">{c.challengeTitle}</h1>
              <p className="mt-2 break-keep text-sm leading-6 text-white/60">{c.challengeDesc}</p>
              <ol className="mt-4 space-y-2 text-left text-xs leading-5 text-white/65">
                {c.challengeRules.map((line, i) => <li key={line} className="flex gap-2.5 rounded-md bg-white/[.03] px-3 py-2"><span className="font-mono font-black text-(--accent)">0{i + 1}</span><span className="break-keep">{line}</span></li>)}
              </ol>
              {best > 0 && <p className="mt-4 text-xs font-bold text-white/45">{c.best(best)}</p>}
              {ready === false ? (
                <p className="mt-6 rounded-[12px] border border-(--accent)/30 bg-(--accent)/[.06] px-4 py-4 text-sm font-bold text-white/75">{c.notReady}</p>
              ) : (
                <div className="mt-6 space-y-2">
                  {saved && <button type="button" disabled={busy} onClick={resume} className={`${BTN} w-full py-3 text-sm`}><RotateCcw size={15} />{c.resume}</button>}
                  <button type="button" disabled={busy || ready === null} onClick={start} className={`${BTN_ACCENT} w-full py-3.5 text-sm`}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Target size={16} />}{c.startChallenge}</button>
                  {ready === null && <p className="text-xs text-white/40">{c.offline}</p>}
                </div>
              )}
            </div>
          )}

          {phase === 'play' && run && cur && (
            <div className="mx-auto max-w-[460px]">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <p className={KICKER}>{c.problemN(shown ? run.no - 1 : run.no)}</p>
                  <LevelPips level={(shown ?? cur).level} label={c.levels[(shown ?? cur).level]} />
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-black">
                  <span className="rounded-md bg-[#5dffa8]/12 px-2 py-1 text-[#5dffa8]">{c.solvedCount(run.solved)}</span>
                  {run.wrong > 0 && <span className="rounded-md bg-[#ff5a6e]/12 px-2 py-1 text-[#ff8d9b]">{c.wrongCount(run.wrong)}</span>}
                </div>
              </div>
              <div className="mb-2.5"><CallGauge left={run.calls} max={run.maxCalls} label={c.callsLeft} /></div>

              <div className="relative">
                <ProblemCard
                  a={(shown ?? cur).a} b={(shown ?? cur).b} mood={mood} moodKey={`${run.no}-${cur.hints.length}-${fx?.key ?? 0}`}
                  answer={shown ? shown.answer : null} answerTone={fx?.kind === 'right' ? 'right' : 'plain'} shake={fx?.kind === 'wrong'}
                />
                {fx?.kind === 'right' && <><Sparks /><Stamp tone="right">{c.right}</Stamp></>}
                {fx?.kind === 'wrong' && <Stamp tone="wrong">{c.wrong} <span className="font-mono text-xl opacity-70">{fx.guess}</span></Stamp>}
                {fx?.kind === 'skip' && <Stamp tone="plain">{c.skipped}</Stamp>}
              </div>

              <div className="mt-2 max-h-[19svh] overflow-y-auto pr-0.5 sm:max-h-[32svh]">
                <HintList rows={rows} empty={c.noHints} freshKey={freshKey} hiddenLabel="" />
              </div>
              {cur.wrongs.length > 0 && !shown && (
                <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-white/40"><X size={12} className="text-[#ff8d9b]" />{cur.wrongs.map((w, i) => <span key={i} className="rounded bg-[#ff5a6e]/10 px-1.5 font-mono text-[#ff8d9b] line-through">{w}</span>)}</p>
              )}

              {/* the dock: one thumb, two jobs */}
              <div className="mt-2 rounded-[14px] border border-white/10 bg-black/40 p-2">
                <div className="mb-2 grid grid-cols-2 gap-1 rounded-[10px] bg-white/[.04] p-1">
                  {(['call', 'answer'] as const).map((k) => (
                    <button key={k} type="button" disabled={k === 'call' && run.calls <= 0} onClick={() => { tabRef.current = k; setTab(k); }}
                      className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-black transition disabled:opacity-30 ${tab === k ? (k === 'call' ? 'bg-(--accent) text-(--accent-ink) shadow-[0_0_14px_var(--accent-glow)]' : 'bg-[#62f3ff] text-[#05262b] shadow-[0_0_14px_rgba(98,243,255,.45)]') : 'text-white/55'}`}>
                      {k === 'call' ? <Megaphone size={14} /> : <Check size={14} />}{k === 'call' ? c.tabCall : c.tabAnswer}
                    </button>
                  ))}
                </div>

                {tab === 'call' ? (
                  <div className="mb-2 flex items-center gap-2">
                    <button type="button" onClick={() => pickSide(!front)} className="flex shrink-0 items-center gap-1 rounded-md border border-white/15 bg-white/[.05] px-2 py-2 text-[11px] font-black text-white/80 active:scale-95" aria-label={front ? c.myNumberFront : c.myNumberBack}>
                      <ArrowLeftRight size={13} />{front ? c.myNumberFront : c.myNumberBack}
                    </button>
                    <div className="flex h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md border border-(--accent)/40 bg-black/50 font-mono text-xl font-black">
                      {front ? <><span className={num ? 'text-(--accent)' : 'text-white/25'}>{num || c.typeNumber}</span><span className="text-white/30">✦</span><span className="text-base text-white/35">{c.random}</span></>
                        : <><span className="text-base text-white/35">{c.random}</span><span className="text-white/30">✦</span><span className={num ? 'text-(--accent)' : 'text-white/25'}>{num || c.typeNumber}</span></>}
                    </div>
                  </div>
                ) : (
                  <div className="mb-2">
                    {run.calls <= 0 ? <p className="mb-1.5 break-keep text-center text-[11px] font-bold text-[#ffb0ba]">{c.lastChance}</p>
                      : <p className="mb-1.5 break-keep text-center text-[11px] font-bold text-white/45">{c.wrongCosts}</p>}
                    <div className="flex h-11 items-center justify-center rounded-md border border-[#62f3ff]/40 bg-black/50 font-mono text-2xl font-black">
                      <span className={ans ? 'text-[#62f3ff] [text-shadow:0_0_10px_rgba(98,243,255,.5)]' : 'text-base text-white/25'}>{ans || c.typeAnswer}</span>
                    </div>
                  </div>
                )}

                {tab === 'call' && givenNum && <p className="-mt-1 mb-1.5 break-keep text-center text-[11px] font-bold text-[#ffb0ba]">{c.givenNumber}</p>}
                <NumberPad
                  onDigit={onDigit} onBack={onBack} onEnter={onEnter} disabled={busy || !!fx}
                  canEnter={tab === 'call' ? validNumber(num) && !givenNum && run.calls > 0 : validAnswer(ans)}
                  enterLabel={busy ? <Loader2 size={15} className="animate-spin" /> : tab === 'call' ? <>{c.call}<span className="font-mono text-[10px] opacity-70">−1</span></> : c.answer}
                  tone={tab === 'call' ? 'accent' : 'cyan'}
                />
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  <button type="button" disabled={busy || !!fx} onClick={run.calls > 0 ? skip : finish} className={`${BTN} py-2.5`}>
                    <SkipForward size={14} />{run.calls > 0 ? c.skip : c.finish}{run.calls > 0 && <span className="font-mono text-[10px] text-white/40">{c.costOne}</span>}
                  </button>
                  <button type="button" disabled={busy} onClick={() => setConfirmEnd(true)} className={`${BTN} py-2.5`}><Flag size={14} />{c.finish}</button>
                </div>
              </div>
              <p className="mt-2 hidden text-center text-[10px] text-white/30 lg:block">0–9 · Enter · Backspace</p>
            </div>
          )}

          {phase === 'over' && run && (
            <div className="mx-auto max-w-lg py-4">
              <div className="text-center">
                <Trophy size={34} className="mx-auto text-[#ffcf3f]" />
                <p className={`${KICKER} mt-3`}>{c.over}</p>
                <h1 className="mt-1 text-3xl font-black">{c.summary(run.solved)}</h1>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                {[[c.statSolved, String(run.solved), 'text-[#5dffa8]'], [c.statWrong, String(run.wrong), 'text-[#ff8d9b]'], [c.statSkipped, String(run.skipped), 'text-white/80']].map(([label, value, tone]) => (
                  <div key={label} className="rounded-[10px] border border-white/10 bg-black/40 p-2.5"><p className="text-[10px] font-black tracking-widest text-white/35">{label}</p><p className={`mt-1 font-mono text-lg font-black ${tone}`}>{value}</p></div>
                ))}
              </div>
              {/* the result's ad in 다시 하기's place, 다시 하기 under it (owner, 12/20); the problems after them */}
              <ResultAd placement="puzzle" className="mt-1" />
              <button type="button" disabled={busy} onClick={start} className={`${BTN_ACCENT} w-full py-3`}><RotateCcw size={14} />{c.again}</button>
              <GuideNudge path="/mystery-sign" lost={run.solved === 0} className="mt-2" />
              <p className="mt-3 text-center text-xs text-white/45">{run.recorded ? c.recorded : user ? '' : c.notRecorded}{best > 0 ? ` · ${c.best(best)}` : ''}</p>

              <p className={`${PANEL_TITLE} mt-5`}>{c.problems}</p>
              <ul className="mt-2 space-y-1.5">
                {run.done.map((d, i) => (
                  <li key={i} className="rounded-[10px] border border-white/10 bg-black/30">
                    <button type="button" onClick={() => setOpen(open === i ? null : i)} className="flex w-full items-center gap-2 px-3 py-2 text-left">
                      <span className="w-5 font-mono text-[10px] text-white/35">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate font-mono text-sm font-black">{d.a} <span className="text-(--accent)">✦</span> {d.b} = <span className={d.solved ? 'text-[#5dffa8]' : 'text-white/70'}>{d.answer}</span></span>
                      <LevelPips level={d.level} />
                      <span className={`text-[11px] font-black ${d.solved ? 'text-[#5dffa8]' : 'text-white/35'}`}>{d.solved ? '✓' : d.open ? c.open : c.skipped}</span>
                      <ChevronDown size={14} className={`text-white/30 transition ${open === i ? 'rotate-180' : ''}`} />
                    </button>
                    {open === i && <div className="border-t border-white/[.06] p-2"><HintList rows={hintRows(d.hints, `s${i}`)} empty="—" hiddenLabel="" /></div>}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-center text-[11px] text-white/35">{c.noRulesShown}</p>
              <GameReviews game="mystery_sign" className="mt-4" />
            </div>
          )}
        </section>
        {phase === 'play' && <PlayAreaAd grid />}

        <aside className="flex flex-col gap-4">
          {run && phase !== 'intro' && (
            <section className={PANEL}>
              <div className="flex items-center justify-between"><p className={PANEL_TITLE}>{c.problems}</p><span className="font-mono text-[11px] text-white/45">{c.solvedCount(run.solved)}</span></div>
              {run.done.length === 0 ? <p className="mt-3 text-xs text-white/40">—</p> : (
                <ul className="mt-3 space-y-1.5">{[...run.done].reverse().slice(0, 10).map((d, i) => (
                  <li key={i} className="flex items-center justify-between rounded-md bg-black/25 px-2.5 py-1.5 font-mono text-[11px]">
                    <span className="text-white/70">{d.a} ✦ {d.b} = {d.answer}</span>
                    <span className={d.solved ? 'text-[#5dffa8]' : 'text-white/35'}>{d.solved ? '✓' : d.open ? c.open : c.skipped}</span>
                  </li>
                ))}</ul>
              )}
            </section>
          )}
          <section data-focus-hide className="rounded-[14px] border border-(--accent)/25 bg-(--accent)/[.05] p-4">
            <p className={PANEL_TITLE}>{c.rulesTitle}</p>
            <ol className="mt-3 space-y-2.5 text-xs leading-5 text-white/60">{c.challengeRules.map((line, i) => <li key={line} className="flex gap-2.5"><span className="font-mono text-(--accent)">0{i + 1}</span><span className="break-keep">{line}</span></li>)}</ol>
          </section>
        </aside>
      </main>

      {tutorial && <MsnPracticeTutorial onClose={() => setTutorial(false)} onStart={phase === 'intro' && !saved ? start : undefined} />}
      {confirmEnd && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={() => setConfirmEnd(false)}>
          <div className={`${PANEL} w-full max-w-sm`} onClick={(e) => e.stopPropagation()}>
            <p className="text-sm font-black">{c.finishConfirm}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirmEnd(false)} className={`${BTN} py-2.5`}>✕</button>
              <button type="button" disabled={busy} onClick={finish} className={`${BTN_ACCENT} py-2.5`}><Flag size={14} />{c.finish}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
