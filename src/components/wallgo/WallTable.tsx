"use client";

import './wallgo.css';
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Hammer, Vibrate, VibrateOff, Volume2, VolumeX } from 'lucide-react';
import { type Direction, type GameMode, type MoveOption, type Piece, type PieceKind, type PlayerId, type Variant, getTerritory } from '@/lib/wallgo';
import type { ReplayPlayer } from '@/hooks/useReplayFrames';
import { ReplayControls, ReplayHeader } from '../ui/ReplayBar';
import { accentVars } from '../ui/gameUi';
import { accentOf, seatsOf } from '../wallgoTheme';
import { LAND_AT, LAND_STEP, playBreak, playLand, playStep, playWall, setFeel, useCanBuzz, useFeel } from './feel';
import { LookSwitch, useWallLook } from './look';
import { type Frame, type Turn, readTurns, wallAt } from './turns';
import WallBoard from './WallBoard';
import WallPiece from './WallPiece';

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const lastStep = (turn?: Turn) => (turn?.gained.length ? Math.max(...turn.gained.map((g) => g.step)) : 0);
/** How long a turn's land takes to come up after its wall. */
export const fillTime = (turn?: Turn) => LAND_AT + lastStep(turn) * LAND_STEP;

/** The page around a game of 벽바둑 (variant 1) or 벽바둑 II (2): its ground, its seat colours and its accent. */
export function WallPage({ variant, children }: { variant: Variant; children: ReactNode }) {
  const look = useWallLook(), [p0, p1, p2] = seatsOf(variant, look);
  return <div className="wgl" data-v={variant} data-look={look} style={{ ...accentVars(accentOf(variant, look)), '--p0': p0, '--p1': p1, '--p2': p2 } as CSSProperties}>{children}</div>;
}

/** The switches for the look, the board's own sounds and, on phones that can, its buzz. */
export function WallTools() {
  const t = useTranslations('WallGo');
  const sound = useFeel('sound'), buzz = useFeel('buzz'), canBuzz = useCanBuzz();
  return <>
    <LookSwitch />
    <button type="button" onClick={() => setFeel('sound', !sound)} aria-pressed={sound} aria-label={t(sound ? 'soundOff' : 'soundOn')} title={t(sound ? 'soundOff' : 'soundOn')}>{sound ? <Volume2 /> : <VolumeX />}</button>
    {canBuzz && <button type="button" onClick={() => setFeel('buzz', !buzz)} aria-pressed={buzz} aria-label={t(buzz ? 'buzzOff' : 'buzzOn')} title={t(buzz ? 'buzzOff' : 'buzzOn')}>{buzz ? <Vibrate /> : <VibrateOff />}</button>}
  </>;
}

/** A number that runs to its new value as the land under it fills. */
function CountUp({ value, wait = 0, ms = 600 }: { value: number; wait?: number; ms?: number }) {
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

export type WallTableProps = {
  variant: Variant; mode: GameMode; phase: 'placement' | 'playing' | 'finished';
  /** Names one game: a new one starts the sounds and the counting over. */
  gameKey: string;
  /** Names by seat, and the seat this player sits on (null: watching). */
  names: string[]; me: PlayerId | null;
  pieces: Piece[]; walls: Set<string>; breaks: boolean[]; current: PlayerId;
  /** What to do now, or whose turn it is. */
  say: string;
  /** Seconds left; `clock` says whether they run now. */
  seconds: number; clock: boolean;
  /** Everything I can tap now. */
  selected: string | null; moves: MoveOption[]; movable: string[]; wallPiece: string | null;
  breakOptions: { direction: Direction; key: string }[]; pendingBreak: string | null;
  kindsLeft: PieceKind[]; kind?: PieceKind; onKind: (kind: PieceKind) => void;
  onCell: (row: number, col: number) => void; onWall: (direction: Direction) => void; onBreak: (key: string) => void;
  /** The positions so far, and the replay while it is open (pieces, walls and breaks are then the step's). */
  frames: Frame[]; replay: ReplayPlayer | null; caption?: string; onReplayClose: () => void;
};

/**
 * The game itself, against the AI and in friend rooms: whose turn, the players and their land, the board, and while a
 * finished game is replayed its controls. The rules and the state stay with the caller.
 */
export default function WallTable(p: WallTableProps) {
  const t = useTranslations('WallGo');
  const boardRef = useRef<HTMLDivElement>(null), flat = useWallLook() === 'old'; // the old look's board stands still
  const { mode, me, replay } = p, replaying = !!replay, at = replay?.at ?? 0;

  const allTurns = useMemo(() => readTurns(p.frames, mode), [p.frames, mode]);
  const turns = useMemo(() => (replaying ? allTurns.filter((x) => x.end <= at) : allTurns), [allTurns, replaying, at]);
  const last = turns.at(-1);
  // Land is counted when a turn ends. Between a move and its wall a square can look closed for a moment.
  const settled = last ? p.frames[last.end] : null;
  const land = useMemo(() => {
    const pieces = settled?.pieces ?? p.pieces;
    return getTerritory(pieces.length >= mode.totalPieces ? pieces : [], settled ? new Set(settled.walls) : p.walls, mode.totalPieces);
  }, [settled, p.pieces, p.walls, mode.totalPieces]);
  const live = p.phase !== 'finished' && !replaying, mine = live && me !== null && p.current === me;

  // Weight: each new turn on the live board knocks it, sounds and buzzes.
  const count = allTurns.length, placed = p.pieces.length, moved = p.wallPiece, game = p.gameKey, over = p.phase === 'finished';
  const seen = useRef({ game: '', count: 0, placed: 0, moved: null as string | null });
  useEffect(() => {
    const was = seen.current;
    seen.current = { game, count, placed, moved };
    if (was.game !== game || replaying) return;
    if (count > was.count) {
      const turn = allTurns[count - 1], own = turn.player === me;
      if (turn.broken && !own) playBreak();
      playWall(own);
      if (turn.gained.length) playLand(lastStep(turn), over);
      const el = boardRef.current, w = wallAt(turn.wall);
      if (el?.animate && !flat && !still()) {
        const push = w.dir === 'v' ? [turn.to.col < w.col ? 1 : -1, 0] : [0, turn.to.row < w.row ? 1 : -1], far = own ? 4 : 2.5;
        el.animate([{ transform: 'none' }, { transform: `translate(${push[0] * far}px, ${push[1] * far}px)`, offset: 0.25 }, { transform: `translate(${-push[0]}px, ${-push[1]}px)`, offset: 0.6 }, { transform: 'none' }], { duration: 260, delay: 90, easing: 'ease-out' });
      }
    } else if (placed > was.placed || (moved && moved !== was.moved)) playStep();
  }, [game, count, placed, moved, allTurns, over, replaying, me, flat]);

  const each = mode.totalPieces / mode.players.length;
  const urgent = mine && p.clock && p.seconds <= 15;
  return (
    <section className="wgl-stage">
      {replay ? <div className="wgl-replay"><ReplayHeader player={replay} caption={p.caption} onClose={p.onReplayClose} /></div> : (
        <div className="wgl-now" data-mine={mine ? '' : undefined}>
          <h2 aria-live="polite">{p.say}</h2>
          <span className="wgl-time" data-on={p.clock ? '' : undefined} data-urgent={urgent ? '' : undefined} data-off={over ? '' : undefined}>
            {Math.floor(p.seconds / 60)}:{String(p.seconds % 60).padStart(2, '0')}
            <i aria-hidden><b style={{ transform: `scaleX(${Math.min(1, p.seconds / 90)})` }} /></i>
          </span>
        </div>
      )}
      <ol className="wgl-seats" data-count={mode.players.length}>
        {mode.players.map((player) => {
          const gained = last?.gained.filter((g) => g.owner === player).length ?? 0, note = last?.lead === player ? t('takesLead') : gained ? t('gained', { n: gained }) : null;
          return (
            <li key={player} className="wgl-seat" data-p={player} data-on={live && p.current === player ? '' : undefined}>
              <WallPiece variant={p.variant} player={player} />
              <span className="wgl-who">{p.names[player]}</span>
              <span className="wgl-score">
                {p.phase === 'placement' ? <>{p.pieces.filter((x) => x.player === player).length}<small>/{each}</small></>
                  : <><CountUp value={land.scores[player]} wait={gained ? LAND_AT : 0} ms={200 + lastStep(last) * LAND_STEP} /><small>{t('landUnit')}</small></>}
              </span>
              {mode.wallBreak && <Hammer className="wgl-breaks" data-used={p.breaks[player] ? undefined : ''} aria-label={t(p.breaks[player] ? 'breakLeft' : 'breakUsedHint')} />}
              {note && !replaying && <em key={last!.end} aria-hidden className="wgl-note">{note}</em>}
            </li>
          );
        })}
      </ol>
      <Ledger scores={land.scores} players={mode.players} />
      {p.kindsLeft.length > 0 && <KindRow left={p.kindsLeft} value={p.kind} onChange={p.onKind} seat={me ?? 0} />}
      <WallBoard variant={p.variant} pieces={p.pieces} walls={p.walls} owners={land.cellOwners} turns={turns} frameRef={boardRef} turn={live ? p.current : null}
        play={replaying ? undefined : {
          names: p.names, me, canPlace: p.phase === 'placement' && mine, movable: mine ? p.movable : [], selected: p.selected, moves: p.moves, wallPiece: mine ? p.wallPiece : null,
          breakOptions: p.breakOptions, pendingBreak: p.pendingBreak, onCell: p.onCell, onWall: p.onWall, onBreak: p.onBreak,
        }} />
      {replay && <div className="wgl-replay"><ReplayControls player={replay} onShowResult={p.onReplayClose} /></div>}
    </section>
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

/** 벽바둑 II placement: which piece goes on the board next (square or round), while both are still in hand. */
function KindRow({ left, value, onChange, seat }: { left: PieceKind[]; value?: PieceKind; onChange: (kind: PieceKind) => void; seat: PlayerId }) {
  const t = useTranslations('WallGo');
  return (
    <div role="group" aria-label={t('v2PlaceKind')} className="wgl-kinds">
      {(['square', 'circle'] as PieceKind[]).filter((kind) => left.includes(kind)).map((kind) => (
        <button key={kind} type="button" aria-pressed={value === kind} onClick={() => onChange(kind)}><WallPiece variant={2} player={seat} kind={kind} />{t(kind === 'square' ? 'v2Square' : 'v2Circle')}</button>
      ))}
    </div>
  );
}
