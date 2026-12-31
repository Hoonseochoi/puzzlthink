"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Clock3, Flag, GraduationCap, Infinity as InfinityIcon, ListChecks, RotateCcw, Send, SkipForward, Swords, Timer, Trophy, X, Zap } from 'lucide-react';
import { useAuth } from '@/components/AuthProvider';
import ShareButtons from '@/components/ShareButtons';
import ResultAd from '@/components/ResultAd';
import GuestPieceCard from '@/components/GuestPieceCard';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import PlayAreaAd from '@/components/PlayAreaAd';
import BugReport from '@/components/BugReport';
import GameUpdates from '@/components/GameUpdates';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import Shards from '@/components/WallGoShards';
import GameHeader from '@/components/ui/GameHeader';
import { BTN, BTN_ACCENT, KICKER, MAIN, PANEL, PANEL_TITLE, SHELL, STAGE, accentVars, fog, seg } from '@/components/ui/gameUi';
import HomeButton from '@/components/ui/HomeButton';
import { CHALLENGE_MS, NEMO_DIFFICULTIES, type NemoDifficulty, type NemoProblem, formatMs, generateProblem, rng, tutorialProblems } from '@/lib/nemoCount';
import { type Duel, type DuelRefusal, QUICK_DUEL_COUNT, beats, createDuel, duelImagePath, duelPath, duelTime, getDuel, newSeed, submitDuel } from '@/lib/nemoDuel';
import { reportGame } from '@/lib/stats';
import { BoardExitRule, BoardExitToast, VoidedNotice, exitDetail, useBoardExits } from '@/hooks/useBoardExits';
import { AnswerInput, NEMO_ACCENT, NEMO_INK, NemoBoardView, SolutionReplay, TargetPlate } from './NemoParts';
import { useFocusPlay } from '@/components/focus/focusStore';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';

type Mode = 'challenge' | 'practice' | 'tutorial';
type Attempt = { problem: NemoProblem; given: number | null; correct: boolean; ms: number };
type Verdict = { correct: boolean; given: number | null; ms: number } | null;
const BEST_KEY = 'puzzlthink_nemo_best'; // best challenge score per difficulty
const GUEST_NAME_KEY = 'puzzlthink_guest_name';
const totalMs = (list: Attempt[]) => list.reduce((s, a) => s + a.ms, 0);

const readMode = (): Mode => {
  if (typeof window === 'undefined') return 'challenge';
  const m = new URLSearchParams(window.location.search).get('mode');
  return m === 'practice' || m === 'tutorial' ? m : 'challenge';
};
/** The floor's level as one of this game's difficulties (normal when it names none of them). */
const towerDifficulty = (level?: string): NemoDifficulty => (NEMO_DIFFICULTIES as readonly string[]).includes(level ?? '') ? level as NemoDifficulty : 'normal';
const readBest = (): Partial<Record<NemoDifficulty, number>> => { try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}'); } catch { return {}; } };

/** `duel`: opened from a 도전장 link — the same boards the sender played, then a shared leaderboard. */
export default function NemoGame({ duel: initialDuel = null }: { duel?: Duel | null } = {}) {
  const t = useTranslations('NemoCount');
  const locale = useLocale();
  const { nickname } = useAuth();
  // 퍼즐의 탑 floor: the timed challenge at the floor's difficulty starts at once; no tabs, pickers, 도전장 or again.
  const tower = useTowerPlay();
  const live = !tower?.over; // the floor is over (reported or out of time): no more answers
  const [duel, setDuel] = useState<Duel | null>(tower ? null : initialDuel);
  const [mode, setMode] = useState<Mode>(() => (tower || initialDuel ? 'challenge' : readMode()));
  const [difficulty, setDifficulty] = useState<NemoDifficulty>(tower ? towerDifficulty(tower.level) : initialDuel?.difficulty ?? 'normal');
  const [limit, setLimit] = useState<number | null>(null); // a fixed number of boards (도전장); null = the 30-minute challenge
  const [seed, setSeed] = useState(0); // the challenge's boards come from this seed, so they can be sent as they were
  const randRef = useRef<(() => number) | null>(null);
  const [guestName, setGuestName] = useState('');
  const [shareId, setShareId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [duelError, setDuelError] = useState<DuelRefusal | null>(null);
  const [place, setPlace] = useState<{ rank: number; board: Duel } | null>(null);
  const playerName = (nickname || guestName).trim().slice(0, 16);
  const [problem, setProblem] = useState<NemoProblem | null>(null);
  const [tutorialIndex, setTutorialIndex] = useState(0);
  const [startedAt, setStartedAt] = useState(0); // when the current problem appeared
  const [challengeEnd, setChallengeEnd] = useState(0); // 0 = challenge not running
  const [voided, setVoided] = useState(false); // left the board too often: the 30-minute run isn't ranked
  const { exits: exitCount, warn: exitWarn } = useBoardExits(mode === 'challenge' && challengeEnd > 0 && limit === null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [verdict, setVerdict] = useState<Verdict>(null); // practice/tutorial: result for the current problem
  const [wrongTries, setWrongTries] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [flash, setFlash] = useState<'right' | 'wrong' | null>(null);
  const [summary, setSummary] = useState<Attempt[] | null>(null);
  // 전체 모드 while the clock runs (and in practice); leaving the challenge drops it unrecorded (src/components/focus).
  useFocusPlay(challengeEnd > 0 || (mode === 'practice' && !summary), challengeEnd > 0 ? 'run' : false);
  const [best, setBest] = useState(readBest);
  const [now, setNow] = useState(() => Date.now());
  const runRef = useRef(0); // bumps on every restart so stale timers do nothing

  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 200); return () => window.clearInterval(timer); }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the remembered guest name lives in this browser
  useEffect(() => { try { setGuestName(localStorage.getItem(GUEST_NAME_KEY) ?? ''); } catch { /* optional */ } }, []);
  const changeGuestName = (value: string) => { setGuestName(value); try { localStorage.setItem(GUEST_NAME_KEY, value.trim().slice(0, 16)); } catch { /* optional */ } };

  const newProblem = (m: Mode = mode, d: NemoDifficulty = difficulty, tutorial = tutorialIndex) => {
    setProblem(m === 'tutorial' ? tutorialProblems()[tutorial % 2] : m === 'challenge' && randRef.current ? generateProblem(d, randRef.current) : generateProblem(d));
    setStartedAt(Date.now()); setVerdict(null); setWrongTries(0); setShowSolution(false);
  };

  // Switching mode or difficulty starts over.
  const restart = (m: Mode, d: NemoDifficulty) => {
    runRef.current += 1;
    if (duel && (m !== 'challenge' || d !== duel.difficulty)) setDuel(null); // leaving the 도전장 for normal play
    setMode(m); setDifficulty(d); setAttempts([]); setSummary(null); setChallengeEnd(0); setTutorialIndex(0); setFlash(null); setLimit(null); setShareId(null); setPlace(null);
    const url = new URL(window.location.href); url.searchParams.set('mode', m); window.history.replaceState(null, '', url);
    if (m === 'challenge') setProblem(null); else newProblem(m, d, 0);
  };

  // `count`: a fixed number of boards (quick 도전장). A 도전장 link always plays its own seed and count.
  const startChallenge = (count: number | null = null) => {
    runRef.current += 1;
    const s = duel ? duel.seed : newSeed();
    const d = duel ? duel.difficulty : difficulty;
    const n = duel ? duel.count : count;
    randRef.current = rng(s);
    setSeed(s); setLimit(n); setShareId(null); setPlace(null); setDifficulty(d);
    // On a tower floor the 30 minutes are cut to just before the floor's deadline, so the run reports in time.
    setAttempts([]); setSummary(null); setVoided(false); setChallengeEnd(Math.min(Date.now() + (n ? 2 * 3600_000 : CHALLENGE_MS), tower ? tower.deadlineAt - 1500 : Infinity)); newProblem('challenge', d);
  };
  // First problem for practice/tutorial; the challenge waits for its start button (a tower floor starts it at once).
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the first board is random, so it is dealt after mount
  useEffect(() => { if (tower) startChallenge(); else if (mode !== 'challenge') newProblem(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // After each board of a challenge: the next one, or the end once a fixed set is done.
  const nextChallengeBoard = (list: Attempt[]) => {
    setAttempts(list);
    if (limit && list.length >= limit) finishChallenge(list); else newProblem('challenge', difficulty);
  };

  const finishChallenge = (list: Attempt[]) => {
    setChallengeEnd(0); setSummary(list); setProblem(null);
    const correct = list.filter((a) => a.correct);
    const score = correct.length;
    if (duel) {
      submitDuel(duel.id, playerName || 'Guest', score, Math.max(totalMs(list), list.length * 1000)).then(async (rank) => {
        const board = await getDuel(duel.id);
        if (rank && board) setPlace({ rank, board });
      });
    }
    if (limit !== null) return; // only the 30-minute challenge counts for records and the challenge ranking
    if (!tower && score > (best[difficulty] ?? -1)) { const next = { ...best, [difficulty]: score }; setBest(next); try { localStorage.setItem(BEST_KEY, JSON.stringify(next)); } catch { /* optional */ } }
    const exits = exitDetail(exitCount());
    setVoided('voided' in exits);
    reportGame(`nemo_count-solo-${Date.now()}`, 'nemo_count', 'solo', score > 0 ? 'win' : 'loss', {
      ...exits, difficulty, correct: score, attempted: list.length,
      avgMs: score ? Math.round(correct.reduce((s, a) => s + a.ms, 0) / score) : null,
      fastestMs: score ? Math.min(...correct.map((a) => a.ms)) : null,
    });
    tower?.report({ result: score > 0 ? 'win' : 'loss', me: score, detail: { ...exits, difficulty, attempted: list.length } });
  };

  // The 30 minutes run out.
  const remaining = challengeEnd ? Math.max(0, challengeEnd - now) : 0;
  useEffect(() => {
     
    if (challengeEnd && remaining === 0) finishChallenge(attempts);
  }, [challengeEnd, remaining]); // eslint-disable-line react-hooks/exhaustive-deps

  const elapsed = problem ? (verdict ? verdict.ms : now - startedAt) : 0;

  const submit = (value: number) => {
    if (!problem || verdict || !live) return;
    const ms = Date.now() - startedAt;
    const correct = value === problem.answer;
    setFlash(correct ? 'right' : 'wrong');
    const run = runRef.current;
    window.setTimeout(() => { if (runRef.current === run) setFlash(null); }, 650);
    if (mode === 'challenge') {
      // One try per problem, like the show: right or wrong, the next board comes up.
      nextChallengeBoard([...attempts, { problem, given: value, correct, ms }]);
      return;
    }
    if (correct) { setVerdict({ correct: true, given: value, ms }); setAttempts((list) => [...list, { problem, given: value, correct: true, ms }]); }
    else setWrongTries((n) => n + 1);
  };

  // Practice: give up and see the answer with its solution replay.
  const reveal = () => {
    if (!problem) return;
    const ms = Date.now() - startedAt;
    setVerdict({ correct: false, given: null, ms }); setShowSolution(true);
    setAttempts((list) => [...list, { problem, given: null, correct: false, ms }]);
  };

  const nextPractice = () => {
    if (mode === 'tutorial') {
      if (tutorialIndex >= 1) { restart('practice', 'easy'); return; }
      setTutorialIndex(1); newProblem('tutorial', difficulty, 1); return;
    }
    newProblem();
  };

  // Pass: count it as missed and go straight to the next board.
  const pass = () => {
    if (!problem || !live) return;
    const ms = Date.now() - startedAt;
    if (mode === 'challenge') { nextChallengeBoard([...attempts, { problem, given: null, correct: false, ms }]); return; }
    setAttempts((list) => [...list, { problem, given: null, correct: false, ms }]);
    if (mode === 'tutorial') { nextPractice(); return; }
    newProblem(mode, difficulty);
  };

  // Turns the boards I just played into a 도전장 link (first 30 at most), with my run on its board.
  const sendDuel = async () => {
    if (!summary?.length || !playerName || creating) return;
    const list = summary.slice(0, 30);
    setCreating(true);
    setDuelError(null);
    const made = await createDuel(seed, difficulty, list.length, playerName, list.filter((a) => a.correct).length, Math.max(totalMs(list), list.length * 1000));
    setCreating(false);
    if ('id' in made) setShareId(made.id); else setDuelError(made.error);
  };
  const nameField = !nickname && (
    <label className="block text-left">
      <span className="text-[10px] font-black tracking-widest text-white/40">{t('yourName')}</span>
      <input value={guestName} onChange={(e) => changeGuestName(e.target.value)} maxLength={16} placeholder={t('namePlaceholder')} className="mt-1 w-full rounded-md border border-white/15 bg-black/40 px-3 py-2.5 text-sm font-bold text-white outline-none focus:border-(--accent)" />
    </label>
  );

  const correctList = attempts.filter((a) => a.correct);
  const avgMs = correctList.length ? correctList.reduce((s, a) => s + a.ms, 0) / correctList.length : 0;
  const recent = useMemo(() => [...attempts].reverse().slice(0, 8), [attempts]);
  const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;
  const heading = verdict?.correct ? t('solvedIn', { time: formatMs(verdict.ms) }) : verdict ? t('gaveUp', { answer: problem?.answer ?? 0 })
    : mode === 'tutorial' ? t(`tutorialHint${tutorialIndex}`) : wrongTries ? t('tryAgain') : t('howMany');

  return (
    <>
    <BoardExitToast warn={exitWarn} />
    <div className={SHELL} style={{ ...accentVars(NEMO_ACCENT, NEMO_INK), backgroundImage: fog('120, 130, 160') }}>
      <Shards tint="#2a2f45" />
      <GameHeader backHref="/" backLabel="PUZZLTHINK" title={t('title')} titleClass="font-black" subtitle={t('subtitle')}>
        <GameUpdates game="nemo_count" /><BugReport /><LanguageSwitcher compact dark />
        <button type="button" onClick={() => restart(mode, difficulty)} className={BTN_ACCENT}><RotateCcw size={14} /><span className="hidden sm:inline">{t('restart')}</span></button>
      </GameHeader>

      <main className={MAIN}>
        <section className={STAGE}>
          {/* Mode tabs */}
          {!tower && <div className="mb-4 grid grid-cols-3 gap-1.5">
            {([['challenge', Timer], ['practice', InfinityIcon], ['tutorial', GraduationCap]] as const).map(([m, Icon]) => (
              <button key={m} type="button" onClick={() => restart(m, m === 'tutorial' ? difficulty : difficulty)} className={`flex items-center justify-center gap-1.5 py-2.5 ${seg(mode === m)}`}><Icon size={14} />{t(`mode_${m}`)}</button>
            ))}
          </div>}

          {/* Phones: difficulty right under the tabs (the side panel sits far below the board). */}
          {mode !== 'tutorial' && !tower && (
            <div className="-mt-2 mb-4 flex items-center gap-1.5 lg:hidden">
              <span className="shrink-0 text-[10px] font-black tracking-widest text-white/40">{t('difficulty')}</span>
              {NEMO_DIFFICULTIES.map((d) => <button key={d} type="button" disabled={!!challengeEnd || !!duel} onClick={() => restart(mode, d)} className={`flex-1 py-1.5 text-[11px] ${seg(difficulty === d)} disabled:opacity-40`}>{t(`level_${d}`)}</button>)}
            </div>
          )}

          {mode === 'challenge' && !challengeEnd && !summary && duel && (
            <div className="mx-auto max-w-md py-8 text-center">
              <Swords size={36} className="mx-auto text-(--accent)" />
              <p className={`${KICKER} mt-3`}>{t('duelKicker')}</p>
              <h1 className="mt-1 text-2xl font-black">{t('duelTitle', { name: duel.creator })}</h1>
              <p className="mt-2 break-keep text-sm leading-6 text-white/60">{t('duelDesc', { level: t(`level_${duel.difficulty}`), n: duel.count })}</p>
              {duel.creator_run && <p className="mt-4 inline-block rounded-full bg-(--accent)/15 px-4 py-1.5 text-sm font-black text-(--accent)">{t('duelRecord', { name: duel.creator, correct: duel.creator_run.correct, n: duel.count, time: duelTime(duel.creator_run.ms) })}</p>}
              <p className="mt-2 text-xs text-white/40">{t('duelTakers', { n: duel.total })}</p>
              <div className="mt-5 space-y-3">{nameField}
                <button type="button" onClick={() => startChallenge()} disabled={!playerName} className={`${BTN_ACCENT} w-full py-3.5 text-sm disabled:opacity-40`}><Swords size={16} />{t('duelStart')}</button>
              </div>
            </div>
          )}

          {mode === 'challenge' && !challengeEnd && !summary && !duel && !tower && (
            <div className="mx-auto max-w-md py-10 text-center">
              <Timer size={36} className="mx-auto text-(--accent)" />
              <h1 className="mt-4 text-2xl font-black">{t('challengeTitle')}</h1>
              <p className="mt-2 break-keep text-sm leading-6 text-white/55">{t('challengeDesc')}</p>
              <p className="mt-4 text-xs font-bold text-white/40">{t('bestScore', { level: t(`level_${difficulty}`), n: best[difficulty] ?? 0 })}</p>
              <button type="button" onClick={() => startChallenge()} className={`${BTN_ACCENT} mt-6 w-full py-3.5 text-sm`}><Timer size={16} />{t('startChallenge')}</button>
              <button type="button" onClick={() => startChallenge(QUICK_DUEL_COUNT)} className={`${BTN} mt-2 w-full py-3 text-sm`}><Zap size={15} />{t('quickDuel', { n: QUICK_DUEL_COUNT })}</button>
              <p className="mt-2 break-keep text-[11px] leading-5 text-white/40">{t('quickDuelHint', { n: QUICK_DUEL_COUNT })}</p>
              <BoardExitRule />
            </div>
          )}

          {summary && (
            <div className="mx-auto max-w-lg py-6">
              {voided && <VoidedNotice game="nemo_count" nameKey="nemoCount" facts={{ mode: 'challenge', difficulty, score: summary.filter((a) => a.correct).length, attempted: summary.length }} />}
              <div className="text-center"><Trophy size={34} className="mx-auto text-[#ffcf3f]" /><p className={`${KICKER} mt-3`}>{limit ? t('runDone') : t('timeUp')}</p><h1 className="mt-1 text-3xl font-black">{limit ? t('summaryOf', { n: summary.filter((a) => a.correct).length, total: summary.length }) : t('summaryScore', { n: summary.filter((a) => a.correct).length })}</h1>{limit && <p className="mt-1 font-mono text-sm text-white/55">{duelTime(totalMs(summary))}</p>}</div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                {[[t('statAttempted'), String(summary.length)], [t('statAccuracy'), summary.length ? `${Math.round((summary.filter((a) => a.correct).length / summary.length) * 100)}%` : '—'], [t('statAvg'), summary.some((a) => a.correct) ? formatMs(summary.filter((a) => a.correct).reduce((s, a) => s + a.ms, 0) / summary.filter((a) => a.correct).length) : '—']].map(([label, value]) => (
                  <div key={label} className="rounded-[10px] border border-white/10 bg-black/40 p-3"><p className="text-[10px] font-black tracking-widest text-white/35">{label}</p><p className="mt-1 font-mono text-xl font-black">{value}</p></div>
                ))}
              </div>
              {/* the result's ad in 다시 하기's place, 다시 하기 under it (owner, 12/20); the duel board (it loads late) after them */}
              <ResultAd placement="puzzle" className="mt-1" />
              {!tower && <div className="grid grid-cols-[1fr_2fr] gap-2"><HomeButton block className="!rounded-md" /><button type="button" onClick={() => startChallenge(duel ? null : limit)} className={`${BTN} w-full py-3`}><RotateCcw size={14} />{duel ? t('duelRetry') : t('again')}</button></div>}
              <GuestPieceCard game="nemo_count" className="mt-4" />
              <GuideNudge path="/nemo-count" lost={!summary.some((a) => a.correct)} className="mt-2" />
              {limit === null && !tower && <p className="mt-3 text-center text-xs text-white/40">{t('bestScore', { level: t(`level_${difficulty}`), n: best[difficulty] ?? 0 })}</p>}
              <GameReviews game="nemo_count" className="mt-4" />

              {tower ? null : duel ? (
                <section className="mt-5 rounded-[14px] border border-(--accent)/30 bg-(--accent)/[.06] p-4">
                  {duel.creator_run && (() => {
                    const mine = { correct: summary.filter((a) => a.correct).length, ms: totalMs(summary) };
                    return <p className="text-center text-lg font-black">{beats(mine, duel.creator_run) ? t('duelWin', { name: duel.creator }) : t('duelLose', { name: duel.creator })}</p>;
                  })()}
                  {place ? (
                    <>
                      <p className="mt-1 text-center text-sm font-bold text-(--accent)">{t('duelPlace', { rank: place.rank, total: place.board.total })}</p>
                      <p className={`${PANEL_TITLE} mt-4`}>{t('duelBoard')}</p>
                      <ol className="mt-2 space-y-1">{place.board.runs.slice(0, 10).map((r, i) => (
                        <li key={i} className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs ${i + 1 === place.rank ? 'bg-(--accent)/20 font-black' : 'bg-black/25'}`}>
                          <span className="w-5 font-mono text-white/50">{i + 1}</span><span className="min-w-0 flex-1 truncate">{r.name}</span>
                          <span className="font-mono">{r.correct}/{duel.count}</span><span className="w-14 text-right font-mono text-white/55">{duelTime(r.ms)}</span>
                        </li>
                      ))}</ol>
                      <div className="mt-4"><ShareButtons path={duelPath(locale, duel.id)} imagePath={duelImagePath(duel.id, locale)} fileName={`nemo-duel-${duel.id}.png`}
                        text={t('shareResultText', { name: duel.creator, rank: place.rank, total: place.board.total })} /></div>
                    </>
                  ) : <p className="mt-2 text-center text-xs text-white/45">{t('duelSaving')}</p>}
                </section>
              ) : summary.length > 0 && (
                <section className="mt-5 rounded-[14px] border border-(--accent)/30 bg-(--accent)/[.06] p-4 text-center">
                  <p className="flex items-center justify-center gap-1.5 text-sm font-black"><Send size={15} className="text-(--accent)" />{t('sendDuel')}</p>
                  <p className="mt-1 break-keep text-[11px] leading-5 text-white/50">{t('sendDuelHint', { n: Math.min(summary.length, 30) })}</p>
                  {shareId ? (
                    <div className="mt-3 space-y-2">
                      <p className="text-xs font-bold text-(--accent)">{t('duelReady')}</p>
                      <ShareButtons path={duelPath(locale, shareId)} imagePath={duelImagePath(shareId, locale)} fileName={`nemo-duel-${shareId}.png`}
                        text={t('shareDuelText', { level: t(`level_${difficulty}`), n: Math.min(summary.length, 30), correct: summary.slice(0, 30).filter((a) => a.correct).length, time: duelTime(totalMs(summary.slice(0, 30))) })} />
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2">{nameField}
                      <button type="button" onClick={sendDuel} disabled={!playerName || creating} className={`${BTN_ACCENT} w-full py-3 disabled:opacity-40`}><Swords size={15} />{creating ? t('creating') : t('makeDuel')}</button>
                      {duelError && <p className="break-keep text-xs font-bold text-[#ff9b7a]">{t(duelError === 'rate' ? 'duelLimited' : duelError === 'name' ? 'duelNameRefused' : 'duelFailed')}</p>}
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {problem && !summary && (
            <>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className={KICKER}>{mode === 'tutorial' ? t('tutorialKicker', { n: tutorialIndex + 1 }) : mode === 'challenge' ? t('challengeKicker', { n: attempts.length + 1 }) : t('practiceKicker', { level: t(`level_${difficulty}`) })}</p>
                  <h1 className="mt-1 break-keep text-base font-extrabold leading-6 text-[#eef1f7] sm:text-lg">{heading}</h1>
                  <p className="mt-2 flex items-center gap-3 font-mono text-xs text-white/55">
                    <span className="flex items-center gap-1"><Clock3 size={13} />{formatMs(elapsed)}</span>
                    {mode === 'challenge' && (limit
                      ? <span className="flex items-center gap-1 font-black text-(--accent)"><Swords size={13} />{t('progress', { n: attempts.length + 1, total: limit })} · {duelTime(totalMs(attempts) + elapsed)}</span>
                      : <span className={`flex items-center gap-1 font-black ${remaining < 60_000 ? 'text-[#ff7b71]' : 'text-(--accent)'}`}><Timer size={13} />{clock(remaining)}</span>)}
                  </p>
                </div>
                <TargetPlate target={problem.target} />
              </div>

              <div className={`rounded-[12px] p-1 transition sm:p-4 ${flash === 'right' ? 'bg-[#34c47c]/15 ring-2 ring-[#34c47c]/60' : flash === 'wrong' ? 'bg-[#ff5d5d]/12 ring-2 ring-[#ff5d5d]/60' : ''}`}>
                {showSolution || verdict?.correct ? <SolutionReplay board={problem} auto={!verdict?.correct} fitHeight /> : <NemoBoardView board={problem} fitHeight />}
              </div>

              <div className="mx-auto mt-3 max-w-md space-y-2 sm:mt-4">
                {!verdict && live && <AnswerInput onSubmit={submit} placeholder={t('answerPlaceholder')} submitLabel={t('submit')} />}
                {!verdict && live && (
                  <div className="flex gap-2">
                    <button type="button" onClick={pass} className={`flex-1 py-2.5 ${BTN}`}><SkipForward size={14} />{t('skip')}</button>
                    {mode !== 'challenge' && <button type="button" onClick={reveal} className={`flex-1 py-2.5 ${BTN}`}><Flag size={14} />{t('reveal')}</button>}
                    {mode === 'challenge' && !limit && <button type="button" onClick={() => finishChallenge(attempts)} className={`py-2.5 ${BTN} text-white/45`}>{t('endNow')}</button>}
                  </div>
                )}
                {verdict && (
                  <div className="space-y-2">
                    <p className={`flex items-center justify-center gap-2 rounded-md py-2 text-sm font-black ${verdict.correct ? 'bg-[#34c47c]/15 text-[#7ee2ae]' : 'bg-white/5 text-white/70'}`}>{verdict.correct ? <Check size={16} /> : <ListChecks size={16} />}{t('answerIs', { n: problem.answer })}</p>
                    <button type="button" onClick={nextPractice} className={`${BTN_ACCENT} w-full py-3`}><SkipForward size={14} />{mode === 'tutorial' && tutorialIndex >= 1 ? t('toPractice') : t('nextProblem')}</button>
                  </div>
                )}
                {wrongTries > 0 && !verdict && <p className="flex items-center justify-center gap-1.5 text-xs font-bold text-[#ff9b94]"><X size={13} />{t('wrongCount', { n: wrongTries })}</p>}
              </div>
            </>
          )}
        </section>
        {problem && !summary && <PlayAreaAd grid />}

        <aside className="flex flex-col gap-4">
          {mode !== 'tutorial' && !tower && (
            <section className={`hidden lg:block ${PANEL}`}>
              <p className={PANEL_TITLE}>{t('difficulty')}</p>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {NEMO_DIFFICULTIES.map((d) => <button key={d} type="button" disabled={!!challengeEnd || !!duel} onClick={() => restart(mode, d)} className={`py-2.5 ${seg(difficulty === d)} disabled:opacity-40`}>{t(`level_${d}`)}</button>)}
              </div>
              <p className="mt-2 text-[10px] leading-4 text-white/40">{t(`levelHint_${difficulty}`)}</p>
            </section>
          )}

          <section className={PANEL}>
            <div className="flex items-center justify-between"><p className={PANEL_TITLE}>{t('session')}</p><span className="font-mono text-[11px] text-white/45">{correctList.length}/{attempts.length}</span></div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-md border border-white/10 bg-black/30 p-2"><p className="text-[9px] font-black tracking-widest text-white/35">{t('statCorrect')}</p><p className="mt-0.5 font-mono text-lg font-black text-(--accent)">{correctList.length}</p></div>
              <div className="rounded-md border border-white/10 bg-black/30 p-2"><p className="text-[9px] font-black tracking-widest text-white/35">{t('statAvg')}</p><p className="mt-0.5 font-mono text-lg font-black">{correctList.length ? formatMs(avgMs) : '—'}</p></div>
            </div>
            {recent.length > 0 && <ul className="mt-3 space-y-1.5">{recent.map((a, i) => (
              <li key={`${a.problem.id}-${i}`} className="flex items-center justify-between rounded-md bg-black/25 px-2.5 py-1.5 text-[11px]">
                <span className="flex items-center gap-1.5">{a.correct ? <Check size={12} className="text-[#7ee2ae]" /> : <X size={12} className="text-[#ff9b94]" />}<span className="text-white/60">{t('historyLine', { target: a.problem.target, answer: a.problem.answer })}</span></span>
                <span className="font-mono text-white/45">{formatMs(a.ms)}</span>
              </li>
            ))}</ul>}
          </section>

          <section className="rounded-[14px] border border-(--accent)/25 bg-(--accent)/[.05] p-4">
            <p className={PANEL_TITLE}>{t('quickRules')}</p>
            <ol className="mt-3 space-y-2.5 text-xs leading-5 text-white/60">{(['quick1', 'quick2', 'quick3', 'quick4'] as const).map((key, i) => <li key={key} className="flex gap-2.5"><span className="font-mono text-(--accent)">0{i + 1}</span><span className="break-keep">{t(key)}</span></li>)}</ol>
          </section>
        </aside>
      </main>
    </div>
    </>
  );
}
