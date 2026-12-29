"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, BookOpen, Hammer, RotateCcw, Vibrate, VibrateOff, Volume2, VolumeX } from 'lucide-react';
import { type AiDifficulty, type ModeId, type PieceKind, type PlayerId, getTerritory } from '@/lib/wallgo';
import GameMusic from '../gameMusic';
import { EndRevealGate } from '../ui/EndReveal';
import { ReplayControls, ReplayHeader } from '../ui/ReplayBar';
import { useLookCopy } from './copy';
import { LAND_AT, LAND_STEP, playBreak, playLand, playStep, playWall, setFeel, useCanBuzz, useFeel } from './feel';
import LookBoard from './LookBoard';
import LookPiece, { SEATS } from './LookPiece';
import LookResult from './LookResult';
import type { LastTurn } from './scenes';
import { readTurns, wallAt } from './turns';
import type { LookId, WallGoViewProps } from './types';

/** What the trial page adds around a game: the look, the way back, ad-sized blanks, and a turn to play by itself. */
export type LookStage = { look: LookId; onExit: () => void; adTop: ReactNode; adBelow: ReactNode; adResult: ReactNode; auto: { turn: LastTurn; run: number } | null };
export const LookStageContext = createContext<LookStage | null>(null);

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** A number that runs to its new value as the land under it fills. */
export function CountUp({ value, wait = 0, ms = 600 }: { value: number; wait?: number; ms?: number }) {
  const ref = useRef<HTMLSpanElement>(null), was = useRef(value);
  useEffect(() => {
    const el = ref.current, from = was.current;
    was.current = value;
    if (!el) return;
    if (from === value || still()) { el.textContent = String(value); return; }
    let frame = 0;
    const start = performance.now() + wait;
    const run = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - start) / ms));
      el.textContent = String(Math.round(from + (value - from) * k));
      if (k < 1) frame = requestAnimationFrame(run);
    };
    frame = requestAnimationFrame(run);
    return () => { cancelAnimationFrame(frame); el.textContent = String(value); };
  }, [value, wait, ms]);
  return <span ref={ref}>{value}</span>;
}

const LEVELS: AiDifficulty[] = ['easy', 'normal', 'hard'];

/** One look's game screen, both games, from placing the pieces to the result and its replay. */
export default function LookPlay(p: WallGoViewProps) {
  const stage = useContext(LookStageContext)!, { look } = stage;
  const t = useTranslations('WallGo'), tc = useTranslations('Common'), c = useLookCopy(), locale = useLocale();
  const boardRef = useRef<HTMLDivElement>(null);
  const sound = useFeel('sound'), buzz = useFeel('buzz'), canBuzz = useCanBuzz();

  const allTurns = useMemo(() => readTurns(p.frames, p.mode), [p.frames, p.mode]);
  const turns = useMemo(() => (p.replaying ? allTurns.filter((x) => x.end <= p.replay.at) : allTurns), [allTurns, p.replaying, p.replay.at]);
  const last = turns.at(-1);
  // Land is counted when a turn ends. Between a move and its wall a square can look closed for a moment.
  const settled = last ? p.frames[last.end] : null;
  const land = useMemo(() => (settled ? getTerritory(settled.pieces, new Set(settled.walls), p.mode.totalPieces) : p.territory), [settled, p.mode.totalPieces, p.territory]);
  const mine = p.phase !== 'finished' && p.currentPlayer === 0 && !p.replaying;
  const wave = last?.gained.length ? Math.max(...last.gained.map((g) => g.step)) : 0;
  const fillMs = LAND_AT + wave * LAND_STEP;

  // Weight: each new turn on the live board knocks it, sounds and buzzes.
  const count = allTurns.length, placed = p.pieces.length, moved = p.wallPieceId, game = p.gameNo;
  const seen = useRef({ game: -1, count: 0, placed: 0, moved: null as string | null });
  useEffect(() => {
    const was = seen.current;
    seen.current = { game, count, placed, moved };
    if (was.game !== game || p.replaying) return;
    if (count > was.count) {
      const turn = allTurns[count - 1], steps = turn.gained.length ? Math.max(...turn.gained.map((g) => g.step)) : 0;
      if (turn.broken && turn.player !== 0) playBreak();
      playWall(look, turn.player === 0);
      if (turn.gained.length) playLand(steps, p.phase === 'finished');
      const el = boardRef.current, w = wallAt(turn.wall);
      if (el?.animate && !still()) {
        const push = w.dir === 'v' ? [turn.to.col < w.col ? 1 : -1, 0] : [0, turn.to.row < w.row ? 1 : -1], far = turn.player === 0 ? 4 : 2.5;
        el.animate([{ transform: 'none' }, { transform: `translate(${push[0] * far}px, ${push[1] * far}px)`, offset: 0.25 }, { transform: `translate(${-push[0]}px, ${-push[1]}px)`, offset: 0.6 }, { transform: 'none' }], { duration: 260, delay: look === 'lamp' ? 150 : 90, easing: 'ease-out' });
      }
    } else if (placed > was.placed || (moved && moved !== was.moved)) playStep();
  }, [game, count, placed, moved, allTurns, look, p.phase, p.replaying]);

  // The trial's 마지막 수 두기: the same taps a player would make.
  const latest = useRef(p);
  useEffect(() => { latest.current = p; });
  const auto = stage.auto;
  useEffect(() => {
    if (!auto?.run) return;
    const { from, to, wall } = auto.turn;
    const timers = [
      window.setTimeout(() => latest.current.onCell(from.row, from.col), 200),
      window.setTimeout(() => latest.current.onCell(to.row, to.col), 1000),
      window.setTimeout(() => latest.current.onWall(wall), 1900),
    ];
    return () => timers.forEach((x) => window.clearTimeout(x));
  }, [auto]);

  // 이 장면부터 복기: opening the replay starts it from the first position, so the jump waits for that.
  const [jump, setJump] = useState<number | null>(null);
  const [replayed, setReplayed] = useState(-1); // back from its replay, a game shows its result at once
  const { go } = p.replay, { replaying } = p;
  useEffect(() => {
    if (jump === null || !replaying) return;
    const timer = window.setTimeout(() => { go(jump); setJump(null); }, 0);
    return () => window.clearTimeout(timer);
  });

  const now = p.phase === 'finished' ? c.now.over : p.currentPlayer !== 0 ? c.now.wait(p.names[p.currentPlayer])
    : p.phase === 'placement' ? c.now.place : p.wallPieceId ? c.now.wall : p.selectedPieceId ? c.now.go : c.now.pick;
  const total = p.mode.totalPieces / p.mode.players.length;
  const name = locale === 'ko' ? tc(p.variant === 2 ? 'wallgo2' : 'wallgo') : p.variant === 2 ? 'WALL GO II' : 'WALL GO';
  const urgent = mine && p.phase === 'playing' && p.seconds <= 15;
  const begun = p.phase === 'playing' || p.pieces.length > p.mode.fixedPieces.length;

  const result = <LookResult {...p} look={look} turns={allTurns} ad={stage.adResult} onExit={stage.onExit} onReplay={(at) => { setReplayed(p.gameNo); setJump(at); p.setReplaying(true); }} />;

  return (
    <div className="wgl" data-look={look} data-v={p.variant} style={{ '--p0': SEATS[look][p.variant][0], '--p1': SEATS[look][p.variant][1], '--p2': SEATS[look][p.variant][2] } as CSSProperties}>
      {stage.adTop}
      <header className="wgl-head">
        <button type="button" onClick={stage.onExit} className="wgl-tool" aria-label={c.home}><ArrowLeft /></button>
        <strong className="wgl-name">{name}</strong>
        <div className="wgl-tools">
          <button type="button" onClick={p.onHowTo} className="wgl-tool" aria-label={t('howToPlay')} title={t('howToPlay')}><BookOpen /></button>
          <span className="wgl-music"><GameMusic game={p.variant === 2 ? 'wallgo2' : 'wallgo'} playing={p.phase !== 'finished'} dark={look === 'lamp'} /></span>
          <button type="button" onClick={() => setFeel('sound', !sound)} className="wgl-tool" aria-pressed={sound} aria-label={sound ? c.soundOff : c.soundOn} title={sound ? c.soundOff : c.soundOn}>{sound ? <Volume2 /> : <VolumeX />}</button>
          {canBuzz && <button type="button" onClick={() => setFeel('buzz', !buzz)} className="wgl-tool" aria-pressed={buzz} aria-label={buzz ? c.buzzOff : c.buzzOn} title={buzz ? c.buzzOff : c.buzzOn}>{buzz ? <Vibrate /> : <VibrateOff />}</button>}
          <button type="button" onClick={() => p.onNew()} className="wgl-tool" data-main="" aria-label={t('playAgain')} title={t('playAgain')}><RotateCcw /></button>
        </div>
      </header>

      <main className="wgl-main">
        <section className="wgl-stage">
          {p.replaying ? <div className="wgl-replay"><ReplayHeader player={p.replay} caption={p.frames[p.replay.at]?.caption} onClose={() => p.setReplaying(false)} /></div> : (
            <div className="wgl-now" data-mine={mine ? '' : undefined}>
              <h2 aria-live="polite">{now}</h2>
              <span className="wgl-time" data-on={mine && p.phase === 'playing' ? '' : undefined} data-urgent={urgent ? '' : undefined} data-off={p.phase === 'finished' ? '' : undefined}>
                {Math.floor(p.seconds / 60)}:{String(p.seconds % 60).padStart(2, '0')}
                <i aria-hidden><b style={{ transform: `scaleX(${p.seconds / 90})` }} /></i>
              </span>
            </div>
          )}
          <ol className="wgl-seats" data-count={p.mode.players.length}>
            {p.mode.players.map((player) => {
              const gained = last?.gained.filter((g) => g.owner === player).length ?? 0, note = last?.lead === player ? c.lead : gained ? c.locked(gained) : null;
              return (
                <li key={player} className="wgl-seat" data-p={player} data-on={p.phase !== 'finished' && !p.replaying && p.currentPlayer === player ? '' : undefined}>
                  <LookPiece look={look} variant={p.variant} player={player} />
                  <span className="wgl-who">{p.names[player]}</span>
                  <span className="wgl-score">
                    {p.phase === 'placement' ? <>{p.pieces.filter((x) => x.player === player).length}<small>/{total}</small></>
                      : <><CountUp value={land.scores[player]} wait={gained ? LAND_AT : 0} ms={200 + wave * LAND_STEP} /><small>{c.unit}</small></>}
                  </span>
                  {p.mode.wallBreak && <Hammer className="wgl-breaks" data-used={p.breaks[player] ? undefined : ''} aria-label={p.breaks[player] ? c.breakLeft : c.breakUsed} />}
                  {note && !p.replaying && <em key={`${last!.end}`} aria-hidden className="wgl-note">{note}</em>}
                </li>
              );
            })}
          </ol>
          <Ledger scores={land.scores} players={p.mode.players} />
          {p.kindsLeft.length > 0 && <KindRow left={p.kindsLeft} value={p.kind} onChange={p.onKind} look={look} names={{ square: t('v2Square'), circle: t('v2Circle') }} />}
          <LookBoard look={look} variant={p.variant} pieces={p.pieces} walls={p.walls} owners={land.cellOwners} turns={turns} frameRef={boardRef}
            turn={p.phase === 'finished' || p.replaying ? null : p.currentPlayer}
            play={p.replaying ? undefined : {
              names: p.names, me: 0, canPlace: p.phase === 'placement' && mine, movable: mine ? p.movable : [], selected: p.selectedPieceId, moves: p.moves, wallPiece: mine ? p.wallPieceId : null,
              breakOptions: p.breakOptions, pendingBreak: p.pendingBreak, onCell: p.onCell, onWall: p.onWall, onBreak: p.onBreak,
            }} />
          {p.replaying && <div className="wgl-replay"><ReplayControls player={p.replay} onShowResult={() => p.setReplaying(false)} /></div>}
        </section>
        {stage.adBelow}
        <aside className="wgl-side">
          <section className="wgl-card" data-focus-hide={begun ? '' : undefined}>
            <h2>{t('mode')}</h2>
            <div className="wgl-picks">{(['three', 'two'] as ModeId[]).map((id) => <button key={id} type="button" aria-pressed={p.modeId === id} onClick={() => p.onNew(p.difficulty, id)}>{t(id === 'two' ? 'modeTwo' : 'modeThree')}</button>)}</div>
          </section>
          <section className="wgl-card" data-focus-hide={begun ? '' : undefined}>
            <h2>{t('difficulty')}</h2>
            {/* As many as there are: each takes a third of the row, and the rest wrap. */}
            <div className="wgl-picks" data-thirds="">{[...LEVELS, ...(p.modeId === 'two' ? ['hell' as const] : [])].map((level) => <button key={level} type="button" aria-pressed={p.difficulty === level} onClick={() => p.onNew(level)}>{t(`difficulty${level[0].toUpperCase()}${level.slice(1)}`)}</button>)}</div>
          </section>
          {p.log.length > 0 && <section className="wgl-card wgl-log">
            <h2>{t('matchLog')}</h2>
            <ul>{p.log.slice(0, 5).map((line, i) => <li key={`${line}${i}`}>{line}</li>)}</ul>
          </section>}
        </aside>
      </main>

      {p.phase === 'finished' && !p.replaying && p.winners.length > 0 && (
        replayed === p.gameNo ? result : <EndRevealGate endKey={`${p.gameNo}`} color={SEATS[look][p.variant][p.winners[0]]} ms={Math.min(3400, fillMs + 1500)} text={p.winners.length > 1 ? c.shared : p.winners[0] === 0 ? t('youWin') : t('playerWins', { player: p.names[p.winners[0]] })}>
          {result}
        </EndRevealGate>
      )}
    </div>
  );
}

/** Every square of the board in one line, by owner: what is settled, and how much land is still open. */
export function Ledger({ scores, players }: { scores: number[]; players: PlayerId[] }) {
  const before = (i: number) => players.slice(0, i).reduce<number>((sum, player) => sum + scores[player], 0);
  return (
    <div aria-hidden className="wgl-ledger">
      {players.map((player, i) => <i key={player} data-p={player} style={{ transform: `translateX(${(before(i) / 49) * 100}%) scaleX(${scores[player] / 49})` }} />)}
    </div>
  );
}

function KindRow({ left, value, onChange, names, look }: { left: PieceKind[]; value?: PieceKind; onChange: (kind: PieceKind) => void; names: Record<PieceKind, string>; look: LookId }) {
  return (
    <div className="wgl-kinds">
      {(['square', 'circle'] as PieceKind[]).filter((kind) => left.includes(kind)).map((kind) => (
        <button key={kind} type="button" aria-pressed={value === kind} onClick={() => onChange(kind)}><LookPiece look={look} variant={2} player={0} kind={kind} />{names[kind]}</button>
      ))}
    </div>
  );
}
