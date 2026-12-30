"use client";

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { BookOpen, RotateCcw, ShieldQuestion } from 'lucide-react';
import ResultAd from '@/components/ResultAd';
import GuideNudge from '@/components/GuideNudge';
import GameReviews from '@/components/reviews/GameReviews';
import BugReport from '@/components/BugReport';
import StoneIconToggle from '@/components/StoneIconToggle';
import { reportGame } from '@/lib/stats';
import { encodeBlindGomoku } from '@/lib/replay/encode';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import Shards from '@/components/WallGoShards';
import GameHeader from '@/components/ui/GameHeader';
import { BTN, BTN_ACCENT, KICKER, MAIN, PANEL, PANEL_TITLE, SHELL, STAGE, accentVars, fog } from '@/components/ui/gameUi';
import { WIRE_COLOR, findWinningLine, type GomokuDifficulty, type GomokuMove, type StoneOwner } from '@/lib/blindGomoku';
import BlindGomokuBoard from './BlindGomokuBoard';
import { PlayBar, ReplayBar, ResultHead, TurnBar, useAim, useReplay } from './BlindParts';
import { askAiMove, rememberLoss, warmUp } from './hellAi';
import { useHellMood } from '../hell/HellMood';
import GameUpdates from '@/components/GameUpdates';
import { MyPieces } from '../PieceStone';
import { useFocusPlay } from '@/components/focus/focusStore';
import PlayAreaAd from '@/components/PlayAreaAd';

type Phase = 'human' | 'ai' | 'finished';
const ACCENT = '#ffd166';
const LEVELS: GomokuDifficulty[] = ['easy', 'normal', 'hard', 'hell'];
const linkedDifficulty = () => {
  if (typeof window === 'undefined') return null;
  const level = new URLSearchParams(window.location.search).get('difficulty') as GomokuDifficulty | null;
  return level && LEVELS.includes(level) ? level : null;
};
const PEEKS = 2;
const BOARD = 15 * 15;
const AI_DELAY = 620; // the AI never answers faster than this, so its stone doesn't snap in

export default function BlindGomokuGame() {
  const t = useTranslations('BlindGomoku');
  const [moves, setMoves] = useState<GomokuMove[]>([]);
  const [phase, setPhase] = useState<Phase>('human');
  // A link can pick the level, e.g. /blind-gomoku?difficulty=hell#play from the hell-mode page
  // (GameGate renders the game only in the browser, so reading the URL here is safe).
  const [difficulty, setDifficulty] = useState<GomokuDifficulty>(() => linkedDifficulty() ?? 'normal');
  const [revealUses, setRevealUses] = useState(PEEKS);
  const [revealSeconds, setRevealSeconds] = useState(0);
  const [winner, setWinner] = useState<StoneOwner | 'draw' | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const [gameNo, setGameNo] = useState(0);
  const replay = useReplay(moves, phase === 'finished', `${gameNo}-${phase}`);
  const aim = useAim(moves.length);
  // 전체 모드 from the start; after the first stone, leaving loses the game (src/components/focus).
  useFocusPlay(phase !== 'finished', phase !== 'finished' && moves.length > 0 ? 'game' : false);
  useHellMood(difficulty === 'hell');

  const finish = (nextMoves: GomokuMove[], result: StoneOwner | 'draw') => {
    // One record per game (the key holds the game number and length, so a rerender can't count it twice).
    reportGame(`blind_gomoku-ai-${gameNo}-${nextMoves.length}-${Date.now()}`, 'blind_gomoku', 'ai', result === 'draw' ? 'draw' : result === 'black' ? 'win' : 'loss',
      { difficulty, colors: 1, moves: nextMoves.length, peeksUsed: PEEKS - revealUses, replay: nextMoves.map((m) => [m.owner === 'black' ? 0 : 1, m.row, m.col, m.color]) },
      { moves: encodeBlindGomoku(nextMoves, 0, result, null) });
    if (difficulty === 'hell' && result === 'black') rememberLoss(nextMoves);
    setMoves(nextMoves);
    setWinner(result);
    setSeconds(Math.round((Date.now() - startedAt) / 1000));
    setPhase('finished');
    setRevealSeconds(0);
  };

  const reset = () => {
    setMoves([]);
    setPhase('human');
    setRevealUses(PEEKS);
    setRevealSeconds(0);
    setWinner(null);
    setGameNo((n) => n + 1);
  };

  const placeHuman = (row: number, col: number) => {
    if (phase !== 'human' || revealSeconds > 0 || moves.some((move) => move.row === row && move.col === col)) return;
    const move: GomokuMove = { row, col, owner: 'black', color: WIRE_COLOR, turn: moves.length + 1 };
    const nextMoves = [...moves, move];
    if (moves.length === 0) setStartedAt(Date.now());
    if (findWinningLine(nextMoves, move)) return finish(nextMoves, 'black');
    if (nextMoves.length === BOARD) return finish(nextMoves, 'draw');
    setMoves(nextMoves);
    setPhase('ai');
  };

  useEffect(() => {
    if (phase !== 'ai') return;
    const play = (position: { row: number; col: number }) => {
      const move: GomokuMove = { ...position, owner: 'white', color: WIRE_COLOR, turn: moves.length + 1 };
      const nextMoves = [...moves, move];
      if (findWinningLine(nextMoves, move)) finish(nextMoves, 'white');
      else if (nextMoves.length === BOARD) finish(nextMoves, 'draw');
      else { setMoves(nextMoves); setPhase('human'); }
    };
    let timer = 0;
    let cancelled = false;
    // Every level thinks in a Web Worker, so the page never stops while it does.
    const started = performance.now();
    askAiMove(moves, difficulty).then((position) => {
      if (!cancelled) timer = window.setTimeout(() => play(position), Math.max(0, AI_DELAY - (performance.now() - started)));
    });
    return () => { cancelled = true; window.clearTimeout(timer); };
    // `moves` is the exact position handed to the AI when the phase changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => warmUp(), []); // the engine is ready before the first stone

  useEffect(() => {
    if (revealSeconds <= 0 || phase === 'finished') return;
    const timer = window.setInterval(() => setRevealSeconds((seconds) => Math.max(0, seconds - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [revealSeconds, phase]);

  const peek = () => {
    if (phase !== 'human' || revealUses <= 0 || revealSeconds > 0 || moves.length === 0) return;
    setRevealUses((uses) => uses - 1);
    setRevealSeconds(5);
  };

  const boardMoves = phase === 'finished' ? moves.slice(0, replay.step) : moves;
  const replayLine = useMemo(() => phase === 'finished' ? findWinningLine(boardMoves, boardMoves.at(-1)) : null, [phase, boardMoves]);
  const flipped = phase === 'finished' ? replay.truth : revealSeconds > 0;
  const status = phase === 'finished'
    ? winner === 'draw' ? t('draw') : winner === 'black' ? t('youWin') : t('aiWins')
    : revealSeconds > 0 ? t('revealing', { seconds: revealSeconds })
      : phase === 'ai' ? t('aiThinking') : t('yourTurn');
  const tone = winner === 'draw' ? 'draw' : winner === 'black' ? 'win' : 'loss';
  const atEnd = phase === 'finished' && replay.step === moves.length;
  const canPlace = phase === 'human' && revealSeconds === 0;

  return (
    <MyPieces seat={0}>
    <div className={SHELL} style={{ ...accentVars(ACCENT, '#17120a'), backgroundImage: fog('190, 132, 35') }}>
      <Shards />
      <GameHeader ai backHref="/" backLabel="PUZZLTHINK" title={t('title')} titleClass="font-black" subtitle={t('subtitle')}>
        <button type="button" onClick={() => setShowRules(true)} className={BTN}><BookOpen size={14} /><span className="hidden sm:inline">{t('rules')}</span></button>
        <GameUpdates game="blind_gomoku" /><BugReport /><StoneIconToggle /><LanguageSwitcher compact dark />
        <button type="button" onClick={reset} className={BTN_ACCENT}><RotateCcw size={14} /><span className="hidden sm:inline">{t('newGame')}</span></button>
      </GameHeader>

      <main className={MAIN}>
        <section className={STAGE}>
          <div className="mb-3 px-1">
            <p className={KICKER}>{phase === 'finished' ? t('resultKicker') : t('turnKicker', { turn: Math.floor(moves.length / 2) + 1 })}</p>
            <h1 aria-live="polite" className="mt-1 break-keep text-base font-extrabold tracking-tight text-[#eef1f7] sm:text-xl">{status}</h1>
          </div>
          <TurnBar turn={phase === 'human' ? 'black' : phase === 'ai' ? 'white' : null} seats={[{ name: t('you'), owner: 'black' }, { name: 'SANDY', owner: 'white', thinking: true }]} />

          <BlindGomokuBoard
            key={gameNo}
            moves={boardMoves}
            flipped={flipped}
            interactive={canPlace}
            winningLine={replayLine}
            onPlace={placeHuman}
            aim={aim.cell}
            onAim={aim.aiming ? aim.set : undefined}
            clock={revealSeconds > 0}
            word={atEnd && tone !== 'draw' ? { text: t(tone === 'win' ? 'wordWin' : 'wordLoss'), tone } : null}
            hell={difficulty === 'hell'}
          />

          {phase !== 'finished' && moves.length === 0 && (
            <div className="mx-auto mt-3 w-full max-w-[700px]">
              <div className="flex items-baseline justify-between gap-3 px-0.5"><p className={PANEL_TITLE}>{t('difficulty')}</p><span className={`text-right text-[11px] font-bold ${difficulty === 'hell' ? 'text-[#ff8ea0]' : 'text-white/50'}`}>{t(`memory.${difficulty}`)}</span></div>
              <div className="mt-2 grid grid-cols-[1fr_1fr_1fr_1.5fr] gap-1.5">
                {LEVELS.map((level) => <button key={level} type="button" aria-pressed={difficulty === level} onClick={() => setDifficulty(level)}
                  className={`h-[46px] whitespace-nowrap rounded-[10px] px-1 text-[13px] font-black transition active:translate-y-px ${level === 'hell'
                    ? difficulty === level ? 'bg-[#e23b57] text-white' : 'border border-[#ff5c7a]/35 bg-[#ff2d55]/[.06] text-[#ff8ea0]'
                    : difficulty === level ? 'bg-[#ffd166] text-[#17120a]' : 'border border-white/12 bg-white/[.04] text-white/60 hover:text-white'}`}>{t(`difficultyLevels.${level}`)}</button>)}
              </div>
            </div>
          )}
          {phase !== 'finished' && moves.length > 0 && (
            <PlayBar aim={aim} canPlace={canPlace} onPlace={placeHuman} peeksLeft={revealUses} peekSeconds={revealSeconds} canPeek={canPlace && revealUses > 0} onPeek={peek} />
          )}

          {/* the result's ad, 새 게임 under it (owner, 12/20), then the replay controls */}
          {phase === 'finished' && <>
            <ResultHead tone={tone} title={status} facts={[
              { label: t('factMoves'), value: t('factMovesValue', { n: moves.length }) },
              { label: t('factTime'), value: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` },
              { label: t('factPeeks'), value: `${PEEKS - revealUses}/${PEEKS}` },
            ]} />
            <ResultAd placement="result" />
            <button type="button" onClick={reset} className={`${BTN_ACCENT} w-full py-3`}><RotateCcw size={14} />{t('newGame')}</button>
            <GuideNudge path="/blind-gomoku" lost={winner === 'white'} className="mt-3" />
            <ReplayBar moves={moves} replay={replay} />
            <div className="mt-4"><GameReviews game="blind_gomoku" /></div>
          </>}
        </section>

        <aside className="flex flex-col gap-4">
          <section data-focus-hide={moves.length > 0 && phase !== 'finished' ? '' : undefined} className={PANEL}>
            <p className={PANEL_TITLE}>{t('handicap')}</p>
            <p className="mt-2 break-keep text-xs leading-5 text-white/60">{t('handicapDesc')}</p>
          </section>
          <PlayAreaAd only="mobile" />

          <section data-focus-hide className={PANEL}>
            <p className={PANEL_TITLE}>{t('quickRules')}</p>
            <ul className="mt-3 space-y-2.5 text-xs leading-5 text-white/55">
              {[t('ruleOne'), t('ruleTwo'), t('ruleThree')].map((rule) => <li key={rule} className="flex gap-2.5"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-[#ffd166]" />{rule}</li>)}
            </ul>
          </section>
        </aside>
      </main>
      <PlayAreaAd only="desktop" className="relative z-10 mx-auto w-full max-w-[1180px] px-6" />

      {showRules && <div role="dialog" aria-modal="true" aria-labelledby="blind-rules-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={() => setShowRules(false)}>
        <section className="w-full max-w-md rounded-[18px] border border-white/10 bg-[#15151a] p-6 shadow-[0_0_80px_rgba(255,209,102,.2)]" onClick={(event) => event.stopPropagation()}>
          <ShieldQuestion className="text-[#ffd166]" size={28} /><p className={KICKER + ' mt-4'}>{t('rulesKicker')}</p><h2 id="blind-rules-title" className="mt-1 text-2xl font-black text-white">{t('rulesTitle')}</h2>
          <ol className="mt-5 space-y-3">{(t.raw('fullRules') as string[]).map((rule, index) => <li key={rule} className="flex gap-3 text-sm leading-6 text-white/65"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#ffd166] text-[10px] font-black text-[#17120a]">{index + 1}</span><span className="break-keep">{rule}</span></li>)}</ol>
          <button type="button" onClick={() => setShowRules(false)} className={`${BTN_ACCENT} mt-6 w-full py-3`}>{t('understood')}</button>
        </section>
      </div>}
    </div>
    </MyPieces>
  );
}
