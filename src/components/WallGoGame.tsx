"use client";

import BugReport from '@/components/BugReport';
import StoneIconToggle from '@/components/StoneIconToggle';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFocusPlay } from './focus/focusStore';
import { useHellMood } from './hell/HellMood';
import { useTranslations } from 'next-intl';
import { ArrowLeft, BookOpen, RotateCcw } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { reportGame } from '@/lib/stats';
import { encodeWallGo } from '@/lib/replay/encode';
import { useReplayFrames, useReplayPlayer } from '@/hooks/useReplayFrames';
import {
  type AiDifficulty,
  type Direction,
  type ModeId,
  type Piece,
  type PieceKind,
  type PlayerId,
  type Variant,
  applyMove,
  chooseBotAction,
  chooseBotKind,
  chooseBotPlacement,
  chooseTrioAction,
  kindsToPlace,
  MODES as MODES1,
  MODES2,
  modeWinners,
  getMoveOptions,
  getTerritory,
  getWallOptions,
  getBreakOptions,
  isOccupied,
  nextPlayerOf,
  noOneCanMove,
  placementOrder,
  sameMove,
} from '@/lib/wallgo';
import { askHell, cancelHell } from '@/lib/wallgoHellClient';
import type { StyleResult } from '@/lib/wallgoStyle';
import LanguageSwitcher from './LanguageSwitcher';
import GameMusic from '@/components/gameMusic';
import ResultActions from './ResultActions';
import WallGoStyleScene, { type StyleScene } from './WallGoStyleScene';
import { MyPieces } from './PieceStone';
import WallGoTutorial from './WallGoTutorial';
import { ReplayButton } from './ui/ReplayBar';
import { LookCard, lookUnasked, useWallLook } from './wallgo/look';
import LookAsk from './wallgo/LookAsk';
import WallResult from './wallgo/WallResult';
import WallTable, { WallPage, WallTools } from './wallgo/WallTable';
import GameUpdates from '@/components/GameUpdates';
import PlayAreaAd from '@/components/PlayAreaAd';
import PlayerStrip from './ui/PlayerStrip';
import { useTowerPlay } from '@/lib/puzzleTower/towerContext';
import { TowerActions, TowerBackLink, TowerTitle } from './puzzleTower/TowerHeaderBits';

const DIFFICULTIES: AiDifficulty[] = ['easy', 'normal', 'hard'];
/** The AIs that play 1:1 only, each a row of its own under the three levels (as many as there are). Both search in the worker (wallgoHellClient.ts). */
const DUEL_LEVELS = [{ level: 'hell', hint: 'difficultyHellHint' }, { level: 'top', hint: 'difficultyTopHint', about: 'difficultyTopDesc' }] as const;
const searches = (level: AiDifficulty) => level === 'hell' || level === 'top';
type MatchRecord = { id: number; won: boolean; score: number; difficulty: AiDifficulty; date: string; mode?: ModeId };

/** 벽바둑 (variant 1) and 벽바둑 II (variant 2) vs AI. II: square/round pieces, no staying put, the wall break crosses a wall on the path. */
export default function WallGoGame({ variant = 1 }: { variant?: Variant }) {
  const t = useTranslations('WallGo');
  const old = useWallLook() === 'old';
  const tc = useTranslations('Common');
  // 퍼즐의 탑 floor: always the 1:1 AI game (the only mode with 매우 어려움) at the floor's level, nothing saved or chosen.
  const tower = useTowerPlay();
  const towerLevel: AiDifficulty | null = !tower ? null : (['easy', 'normal', 'hard', 'hell'] as const).find((level) => level === tower.level) ?? 'normal';
  const towerReported = useRef(false);
  const v2 = variant === 2;
  const MODES = v2 ? MODES2 : MODES1;
  const RECORD_KEY = v2 ? 'puzzlthink_wallgo2_records' : 'puzzlthink_wallgo_records';
  const MODE_KEY = v2 ? 'puzzlthink_wallgo2_mode' : 'puzzlthink_wallgo_mode';
  const TUTORIAL_KEY = v2 ? 'puzzlthink_wallgo2_tutorial_seen' : 'puzzlthink_wallgo_tutorial_seen';
  const GAME = v2 ? 'wallgo2' : 'wallgo';
  const PATH = v2 ? '/wallgo-2' : '/wallgo';
  /** 벽바둑 II wording for keys whose rules differ ("v2" + Key). */
  const tv = (key: string) => (v2 && t.has(`v2${key[0].toUpperCase()}${key.slice(1)}`) ? t(`v2${key[0].toUpperCase()}${key.slice(1)}`) : t(key));
  const [modeId, setModeId] = useState<ModeId>('three');
  const [order, setOrder] = useState<PlayerId[]>(() => placementOrder(MODES1.three, 0));
  const [placeKind, setPlaceKind] = useState<PieceKind>('circle');
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [walls, setWalls] = useState<Set<string>>(new Set());
  const [placementIndex, setPlacementIndex] = useState(0);
  const [phase, setPhase] = useState<'placement' | 'playing' | 'finished'>('placement');
  const [currentPlayer, setCurrentPlayer] = useState<PlayerId>(0);
  const [turnStep, setTurnStep] = useState<'move' | 'wall'>('move');
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [movedPieceId, setMovedPieceId] = useState<string | null>(null);
  const [breakAvailable, setBreakAvailable] = useState<[boolean, boolean, boolean]>([true, true, true]);
  const [seconds, setSeconds] = useState(90);
  const [winner, setWinner] = useState<PlayerId | null>(null);
  const [winners, setWinners] = useState<PlayerId[]>([]); // a tie for most squares is a shared win
  const [pendingBreak, setPendingBreak] = useState<string | null>(null); // wall picked to knock down before moving
  // The board just before my move, so I can take the move back (tap another piece) until the wall goes down.
  const [undoMove, setUndoMove] = useState<{ pieces: Piece[]; walls: Set<string>; breaks: [boolean, boolean, boolean]; history: string[] } | null>(null);
  const [history, setHistory] = useState<string[]>(() => [t('logFirst')]);
  const [turnNumber, setTurnNumber] = useState(1);
  const [difficulty, setDifficulty] = useState<AiDifficulty>('normal');
  const [records, setRecords] = useState<MatchRecord[]>([]);
  const [showTutorial, setShowTutorial] = useState(false);
  const [askLook, setAskLook] = useState(false);
  const [gameNo, setGameNo] = useState(0); // bumps on every new game, so the replay starts over
  const [replaying, setReplaying] = useState(false);
  const [styleScene, setStyleScene] = useState<StyleScene | null>(null); // the 1위 스타일 AI's most typical turn so far
  // 전체 모드 from the start; once the first stone is down, leaving loses the game (src/components/focus).
  const begun = phase === 'playing' || (phase === 'placement' && placementIndex > 0);
  useFocusPlay(phase !== 'finished', phase !== 'finished' && begun ? 'game' : false);
  useHellMood(difficulty === 'hell');

  const mode = MODES[modeId];
  const playerNames = [t('you'), 'LEO', 'NOVA'];
  const canBreak = (player: PlayerId) => mode.wallBreak && breakAvailable[player];
  // Territory only means something once every piece is on the board.
  const territory = useMemo(() => getTerritory(phase === 'placement' ? [] : pieces, walls, mode.totalPieces), [phase, pieces, walls, mode.totalPieces]);
  const allMoves = useMemo(() => phase === 'playing' && currentPlayer === 0 && turnStep === 'move' ? getMoveOptions(pieces, walls, 0, mode.wallBreak && breakAvailable[0], mode.variant) : [], [phase, currentPlayer, turnStep, pieces, walls, breakAvailable, mode.wallBreak, mode.variant]);
  const selectedPiece = pieces.find((piece) => piece.id === selectedPieceId);
  // Walls next to the selected piece that it may knock down (only those that still leave a move).
  const breakOptions = !v2 && selectedPiece && canBreak(0) ? getBreakOptions(walls, selectedPiece).filter((option) => allMoves.some((move) => move.pieceId === selectedPiece.id && move.brokenWall === option.key)) : [];
  const activeBreak = breakOptions.some((option) => option.key === pendingBreak) ? pendingBreak : null;
  // 벽바둑 II: every destination of the selected piece at once; a square reachable only by breaking a wall is marked as a break move.
  const selectedMoves = !selectedPieceId ? [] : v2
    ? allMoves.filter((move) => move.pieceId === selectedPieceId)
      .sort((a, b) => Number(!!a.brokenWall) - Number(!!b.brokenWall))
      .filter((move, i, list) => list.findIndex((other) => other.to.row === move.to.row && other.to.col === move.to.col) === i)
    : allMoves.filter((move) => move.pieceId === selectedPieceId && (move.brokenWall ?? null) === activeBreak);
  const myKindsLeft = phase === 'placement' ? kindsToPlace(mode, pieces, 0) : [];
  const humanKind: PieceKind | undefined = myKindsLeft.length ? (myKindsLeft.includes(placeKind) ? placeKind : myKindsLeft[0]) : undefined;
  const modeRecords = records.filter((record) => (record.mode ?? 'three') === modeId);
  const games = modeRecords.length;
  const wins = modeRecords.filter((record) => record.won).length;


  // 복기: one snapshot per placement, move and wall (a turn's move and wall are separate steps).
  const frames = useReplayFrames(`${gameNo}`, { pieces, walls: [...walls], breaks: breakAvailable, caption: history[0] ?? '' },
    `${pieces.map((p) => `${p.id}${p.row}${p.col}`).join('')}|${[...walls].sort().join()}`);
  const replay = useReplayPlayer(Math.max(0, frames.length - 1), replaying);
  const frame = replaying ? frames[replay.at] : null;
  const shownPieces = frame?.pieces ?? pieces;
  const shownWalls = useMemo(() => (frame ? new Set(frame.walls) : walls), [frame, walls]);

  const directionLabel = (direction: Direction) => t(direction);
  const addLog = (message: string) => setHistory((items) => [message, ...items].slice(0, 8));

  const saveRecord = (result: PlayerId[], resultTerritory: ReturnType<typeof getTerritory>, finalPieces: Piece[], finalWalls: Set<string>) => {
    const record: MatchRecord = { id: Date.now(), won: result.includes(0), score: resultTerritory.scores[0], difficulty, date: new Date().toISOString(), mode: modeId };
    const outcome = !result.includes(0) ? 'loss' : result.length > 1 ? 'draw' : 'win';
    reportGame(`${GAME}-ai-${record.id}`, GAME, 'ai', outcome, { players: MODES[modeId].players.length, difficulty, score: resultTerritory.scores[0], replay: wallgoReplay([...frames, { pieces: finalPieces, walls: [...finalWalls] }]) },
      { moves: encodeWallGo([...frames, { pieces: finalPieces, walls: [...finalWalls] }], { mode: modeId, me: 0, winners: result, fixed: MODES[modeId].fixedPieces.length }) });
    if (tower) {
      // The floor's margin is my territory against the AI's (best other seat, should a 3-player game ever be a floor).
      if (!towerReported.current) {
        towerReported.current = true;
        const opp = Math.max(...MODES[modeId].players.filter((p) => p !== 0).map((p) => resultTerritory.scores[p]));
        tower.report({ result: outcome, me: resultTerritory.scores[0], opp, detail: { level: difficulty, variant, mode: modeId, first: order[0], turns: turnNumber } });
      }
      return; // nothing kept on this device for a tower floor
    }
    setRecords((current) => {
      const next = [record, ...current].slice(0, 30);
      localStorage.setItem(RECORD_KEY, JSON.stringify(next));
      return next;
    });
  };

  const resetGame = (wantedDifficulty: AiDifficulty = difficulty, nextModeId: ModeId = modeId) => {
    const nextMode = MODES[nextModeId];
    const nextDifficulty: AiDifficulty = searches(wantedDifficulty) && nextModeId !== 'two' ? 'hard' : wantedDifficulty;
    cancelHell();
    // A tower floor starts with me, unless its challenge is to play second (the AI places and moves first).
    const first: PlayerId = nextModeId === 'two' ? (tower ? (tower.challenge?.kind === 'second' ? 1 : 0) : Math.random() < 0.5 ? 0 : 1) : 0;
    const nextOrder = placementOrder(nextMode, first);
    if (!tower) try { localStorage.setItem(MODE_KEY, nextModeId); } catch { /* Optional preference. */ }
    setGameNo((n) => n + 1); setReplaying(false); setStyleScene(null);
    setModeId(nextModeId); setOrder(nextOrder);
    setDifficulty(nextDifficulty); setPieces(nextMode.fixedPieces); setWalls(new Set()); setPlacementIndex(0); setPhase('placement');
    setCurrentPlayer(nextOrder[0]); setTurnStep('move'); setSelectedPieceId(null); setMovedPieceId(null);
    setBreakAvailable([true, true, true]); setSeconds(90); setWinner(null); setWinners([]); setPendingBreak(null); setUndoMove(null);
    setHistory(nextModeId === 'two' ? [t('logDraw', { player: playerNames[first] })] : [t('logFirst')]); setTurnNumber(1);
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      // A tower floor ignores links, saved mode, records and the first-visit tutorial.
      if (towerLevel) { resetGame(towerLevel, 'two'); return; }
      // Played here before (the entry screen marks the tutorial as seen on a first visit too, so that says nothing).
      const knows = !!(localStorage.getItem(RECORD_KEY) || localStorage.getItem(MODE_KEY));
      try { setRecords(JSON.parse(localStorage.getItem(RECORD_KEY) || '[]')); } catch { /* Optional local history. */ }
      // ?mode= from the home screen wins over the last mode played here.
      const params = new URLSearchParams(window.location.search);
      const requested = params.get('mode');
      const wanted = requested === 'two' || requested === 'three' ? requested : localStorage.getItem(MODE_KEY);
      // ?difficulty=hell (헬모드 links) starts the 1:1 매우 어려움 game directly; ?difficulty=top the 1위 스타일 one.
      const linkedLevel = wanted === 'two' ? (['hell', 'top'] as const).find((level) => level === params.get('difficulty')) : undefined;
      if (wanted === 'two') resetGame(linkedLevel ?? difficulty, 'two');
      const linked = params.has('difficulty');
      params.delete('difficulty');
      if (requested || linked) { params.delete('mode'); window.history.replaceState(null, '', `${window.location.pathname}${params.size ? `?${params}` : ''}${window.location.hash}`); }
      if (requested === 'three') try { localStorage.setItem(MODE_KEY, 'three'); } catch { /* Optional preference. */ }
      if (!localStorage.getItem(TUTORIAL_KEY)) setShowTutorial(true);
      else if (knows && lookUnasked()) setAskLook(true);
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Remembers the AI's turn if it showed the style more than any before it. */
  const keepScene = (result: StyleResult, scene: Omit<StyleScene, 'habit' | 'score' | 'turn'>) => {
    const { habit, habitScore: score = 0 } = result ?? {};
    if (habit) setStyleScene((kept) => (kept && kept.score >= score ? kept : { ...scene, habit, score, turn: phase === 'placement' ? 0 : turnNumber }));
  };

  const finishOrAdvance = (nextPieces: Piece[], nextWalls: Set<string>, actingPlayer: PlayerId, log: string) => {
    const nextTerritory = getTerritory(nextPieces, nextWalls, mode.totalPieces);
    setPieces(nextPieces); setWalls(nextWalls); addLog(log);
    setSelectedPieceId(null); setMovedPieceId(null); setTurnStep('move'); setSeconds(90); setPendingBreak(null); setUndoMove(null);
    if (nextTerritory.separated || noOneCanMove(nextPieces, nextWalls, mode, breakAvailable)) {
      const result = modeWinners(nextTerritory, mode);
      setWinner(result[0]); setWinners(result); setPhase('finished'); saveRecord(result, nextTerritory, nextPieces, nextWalls);
      addLog(result.length > 1 ? t('logCoWinners', { players: result.map((p) => playerNames[p]).join(', ') }) : t('logWinner', { player: playerNames[result[0]] }));
      return;
    }
    const nextPlayer = nextPlayerOf(mode, actingPlayer);
    setCurrentPlayer(nextPlayer);
    if (nextPlayer === order[0]) setTurnNumber((turn) => turn + 1);
  };

  const advancePlacement = (nextPieces: Piece[]) => {
    const nextIndex = placementIndex + 1;
    setPieces(nextPieces); setPlacementIndex(nextIndex);
    if (nextIndex >= order.length) {
      setPhase('playing'); setCurrentPlayer(order[0]); setSeconds(90); addLog(t(order[0] === 0 ? 'logPlacementDone' : 'logPlacementDoneBot'));
    } else setCurrentPlayer(order[nextIndex]);
  };

  useEffect(() => {
    if (phase !== 'placement') return;
    const player = order[placementIndex];
    if (player === 0) return;
    let cancelled = false, searching = false;
    const place = (position: { row: number; col: number }, kind: PieceKind | undefined) => {
      const count = pieces.filter((piece) => piece.player === player).length;
      const nextPieces: Piece[] = [...pieces, { id: `${player}-${count}`, player, ...position, ...(kind ? { kind } : {}) }];
      addLog(t('logPlaced', { player: playerNames[player], cell: `${String.fromCharCode(65 + position.col)}${position.row + 1}` }));
      advancePlacement(nextPieces);
    };
    const timer = window.setTimeout(() => {
      if (searches(difficulty) && modeId === 'two') {
        searching = true;
        void askHell({ variant, pieces, walls: [], toMove: player, placeQueue: order.slice(placementIndex), firstMover: order[0] }, difficulty === 'top').then((result) => {
          searching = false;
          if (cancelled) return;
          if (result?.type === 'place' && !isOccupied(pieces, result.position)) {
            keepScene(result, { pieces: [...pieces, { id: 'scene', player, ...result.position }], walls: [], pieceId: 'scene', to: result.position });
            place(result.position, result.kind ?? chooseBotKind(mode, pieces, player));
          } else place(chooseBotPlacement(pieces, player, 'hard', mode), chooseBotKind(mode, pieces, player));
        });
        return;
      }
      place(chooseBotPlacement(pieces, player, difficulty, mode), chooseBotKind(mode, pieces, player));
    }, difficulty === 'easy' ? 380 : searches(difficulty) ? 260 : 560);
    return () => { cancelled = true; window.clearTimeout(timer); if (searching) cancelHell(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, placementIndex, pieces, order]);

  useEffect(() => {
    if (phase !== 'playing' || currentPlayer === 0) return;
    let cancelled = false, searching = false;
    const act = (action: ReturnType<typeof chooseBotAction>) => {
      if (!action) {
        const next = nextPlayerOf(mode, currentPlayer);
        addLog(t('logSkipped', { player: playerNames[currentPlayer] })); setCurrentPlayer(next);
        if (next === order[0]) setTurnNumber((turn) => turn + 1);
        return;
      }
      if (action.move.brokenWall) setBreakAvailable((available) => { const next = [...available] as [boolean, boolean, boolean]; next[currentPlayer] = false; return next; });
      finishOrAdvance(action.pieces, action.walls, currentPlayer, t('logBotTurn', {
        player: playerNames[currentPlayer], breakText: action.move.brokenWall ? t('logBroke') : '',
        cell: `${String.fromCharCode(65 + action.move.to.col)}${action.move.to.row + 1}`, direction: directionLabel(action.direction),
      }));
    };
    const timer = window.setTimeout(() => {
      if (searches(difficulty) && modeId === 'two') {
        searching = true;
        void askHell({ variant, pieces, walls: [...walls], toMove: currentPlayer, placeQueue: [], firstMover: order[0] }, difficulty === 'top').then((result) => {
          searching = false;
          if (cancelled) return;
          // The search works on its own board copy: check its answer against the rules before playing it.
          const legal = result?.type === 'move' ? getMoveOptions(pieces, walls, currentPlayer, false, mode.variant).find((move) => sameMove(move, result.move.pieceId, result.move.to)) : undefined;
          const moved = legal && applyMove(pieces, walls, legal);
          if (result?.type === 'move' && legal && moved && getWallOptions(moved.pieces, moved.walls, legal.pieceId).some((option) => option.key === result.wall)) {
            keepScene(result, { pieces: moved.pieces, walls: [...moved.walls, result.wall], pieceId: legal.pieceId, wall: result.wall, from: legal.from, to: legal.to });
            act({ move: legal, wall: result.wall, direction: result.direction, pieces: moved.pieces, walls: new Set(moved.walls).add(result.wall), value: result.score });
          } else act(chooseBotAction(pieces, walls, currentPlayer, false, 'hard', mode));
        });
        return;
      }
      if (difficulty === 'hard' && modeId === 'three') { act(chooseTrioAction(pieces, walls, currentPlayer, breakAvailable, mode)); return; }
      act(chooseBotAction(pieces, walls, currentPlayer, canBreak(currentPlayer), difficulty, mode));
    }, difficulty === 'easy' ? 420 : searches(difficulty) ? 300 : difficulty === 'hard' ? 900 : 700);
    return () => { cancelled = true; window.clearTimeout(timer); if (searching) cancelHell(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, currentPlayer, pieces, walls, breakAvailable, difficulty, modeId]);

  // Like the AI (and friend rooms), I skip a turn when none of my pieces can move — otherwise the game froze.
  useEffect(() => {
    if (phase !== 'playing' || currentPlayer !== 0 || turnStep !== 'move' || allMoves.length) return;
    const timer = window.setTimeout(() => {
      const next = nextPlayerOf(mode, 0);
      addLog(t('logSkipped', { player: playerNames[0] })); setCurrentPlayer(next); setSeconds(90); setSelectedPieceId(null);
      if (next === order[0]) setTurnNumber((turn) => turn + 1);
    }, 900);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, currentPlayer, turnStep, allMoves]);

  useEffect(() => {
    if (phase !== 'playing' || currentPlayer !== 0) return;
    const timer = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [phase, currentPlayer]);

  useEffect(() => {
    if (seconds !== 0 || phase !== 'playing' || currentPlayer !== 0 || tower?.over) return;
    const timer = window.setTimeout(() => {
      if (turnStep === 'wall' && movedPieceId) {
        const options = getWallOptions(pieces, walls, movedPieceId);
        const wall = options[Math.floor(Math.random() * options.length)];
        if (wall) finishOrAdvance(pieces, new Set(walls).add(wall.key), 0, t('logTimeoutWall'));
        return;
      }
      // An automatic move only spends the one-time wall break when nothing else is possible.
      const plain = getMoveOptions(pieces, walls, 0, false, mode.variant);
      const options = plain.length ? plain : getMoveOptions(pieces, walls, 0, canBreak(0), mode.variant);
      const move = options[Math.floor(Math.random() * options.length)];
      if (!move) return;
      const moved = applyMove(pieces, walls, move);
      const wallOptions = getWallOptions(moved.pieces, moved.walls, move.pieceId);
      const wall = wallOptions[Math.floor(Math.random() * wallOptions.length)];
      if (!wall) return;
      if (move.brokenWall) setBreakAvailable((available) => [false, available[1], available[2]]);
      finishOrAdvance(moved.pieces, new Set(moved.walls).add(wall.key), 0, t('logTimeoutTurn'));
    }, 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds]);

  const handleCellClick = (row: number, col: number) => {
    if (tower?.over) return; // the floor has ended (time up or reported)
    if (phase === 'placement' && currentPlayer === 0) {
      if (isOccupied(pieces, { row, col })) return;
      const count = pieces.filter((piece) => piece.player === 0).length;
      const nextPieces: Piece[] = [...pieces, { id: `0-${count}`, player: 0, row, col, ...(humanKind ? { kind: humanKind } : {}) }];
      addLog(t('logPlaced', { player: playerNames[0], cell: `${String.fromCharCode(65 + col)}${row + 1}` })); advancePlacement(nextPieces); return;
    }
    if (phase !== 'playing' || currentPlayer !== 0) return;
    const clickedPiece = pieces.find((piece) => piece.row === row && piece.col === col);
    // Before the wall goes down, tapping one of my pieces takes the move back and picks that piece instead.
    if (turnStep === 'wall') {
      if (clickedPiece?.player !== 0 || !undoMove) return;
      const before = undoMove.pieces.find((piece) => piece.row === row && piece.col === col)?.id ?? clickedPiece.id;
      setPieces(undoMove.pieces); setWalls(undoMove.walls); setBreakAvailable(undoMove.breaks); setHistory(undoMove.history);
      setUndoMove(null); setMovedPieceId(null); setTurnStep('move'); setSelectedPieceId(before); setPendingBreak(null);
      return;
    }
    const move = selectedMoves.find((option) => option.to.row === row && option.to.col === col);
    // Tapping another of my pieces selects it; tapping the selected piece again means "stay here".
    if (clickedPiece?.player === 0 && !(move && clickedPiece.id === selectedPieceId)) { setSelectedPieceId(clickedPiece.id); setPendingBreak(null); return; }
    if (!move) return;
    const moved = applyMove(pieces, walls, move);
    setUndoMove({ pieces, walls, breaks: breakAvailable, history });
    setPieces(moved.pieces); setWalls(moved.walls); setMovedPieceId(move.pieceId); setSelectedPieceId(null); setPendingBreak(null); setTurnStep('wall');
    if (move.brokenWall) { setBreakAvailable((available) => [false, available[1], available[2]]); addLog(t('logBreakUsed')); }
    addLog(t(move.distance === 0 ? 'logStayed' : 'logMoved'));
  };

  const placeHumanWall = (direction: Direction) => {
    if (phase !== 'playing' || currentPlayer !== 0 || turnStep !== 'wall' || !movedPieceId || tower?.over) return;
    const option = getWallOptions(pieces, walls, movedPieceId).find((item) => item.direction === direction);
    if (!option) return;
    const movedPiece = pieces.find((piece) => piece.id === movedPieceId)!;
    finishOrAdvance(pieces, new Set(walls).add(option.key), 0, t('logWall', { cell: `${String.fromCharCode(65 + movedPiece.col)}${movedPiece.row + 1}`, direction: directionLabel(direction) }));
  };

  const say = phase === 'finished' ? t('nowOver') : currentPlayer !== 0 ? t('nowWait', { player: playerNames[currentPlayer] })
    : phase === 'placement' ? t('nowPlace') : turnStep === 'wall' ? t('nowWall') : t(selectedPieceId ? 'nowGo' : 'nowPick');
  const title = winners.length > 1 ? t('coWin', { players: winners.map((p) => playerNames[p]).join(' · ') }) : winner === 0 ? t('youWin') : t('playerWins', { player: playerNames[winner ?? 1] });
  const tied = v2 && winners.length === 1 && mode.players.some((p) => p !== winners[0] && territory.scores[p] === territory.scores[winners[0]]);
  const levelName = (level: AiDifficulty) => t(`difficulty${level[0].toUpperCase()}${level.slice(1)}`);

  const closeTutorial = () => { localStorage.setItem(TUTORIAL_KEY, '1'); setShowTutorial(false); };

  return (
    <MyPieces seat={0}><WallPage variant={variant}>
      {showTutorial && <WallGoTutorial onClose={closeTutorial} variant={variant} />}
      {askLook && <LookAsk onClose={() => setAskLook(false)} variant={variant} />}
      <header className="wgl-head">
        <TowerBackLink><Link href="/" className="wgl-back" aria-label="PUZZLTHINK"><ArrowLeft size={17} /><span className="hidden sm:inline">PUZZLTHINK</span></Link></TowerBackLink>
        <strong className="wgl-name"><TowerTitle />{tc(GAME)}</strong>
        <TowerActions>
          <div className="wgl-tools">
            <button type="button" onClick={() => setShowTutorial(true)} aria-label={t('howToPlay')} title={t('howToPlay')}><BookOpen /></button>
            <GameMusic game={GAME} playing={phase !== 'finished'} dark={old} /><WallTools /><GameUpdates game={GAME} /><BugReport dark={old} /><StoneIconToggle tight dark={old} /><LanguageSwitcher compact />
          </div>
          <button type="button" onClick={() => resetGame()} className="wgl-new" aria-label={t('playAgain')} title={t('playAgain')}><RotateCcw /></button>
        </TowerActions>
      </header>
      <PlayerStrip me={0} tone={old ? 'dark' : 'light'} players={mode.players.map((seat) => ({ seat, name: seat === 0 ? '' : playerNames[seat], ai: seat !== 0 }))} />

      <main className="wgl-main">
        <WallTable
          variant={variant} mode={mode} phase={phase} gameKey={`${gameNo}`} names={playerNames} me={0} say={say}
          pieces={shownPieces} walls={shownWalls} breaks={frame?.breaks ?? breakAvailable} current={currentPlayer} seconds={seconds} clock={phase === 'playing' && currentPlayer === 0}
          selected={selectedPieceId} moves={selectedMoves} movable={[...new Set(allMoves.map((move) => move.pieceId))]} wallPiece={turnStep === 'wall' ? movedPieceId : null}
          breakOptions={turnStep === 'move' ? breakOptions : []} pendingBreak={activeBreak} kindsLeft={v2 && phase === 'placement' && currentPlayer === 0 ? myKindsLeft : []} kind={humanKind} onKind={setPlaceKind}
          onCell={handleCellClick} onWall={placeHumanWall} onBreak={(key) => setPendingBreak((current) => (current === key ? null : key))}
          frames={frames} replay={replaying ? replay : null} caption={replay.at === 0 ? tc('replayStart') : frame?.caption} onReplayClose={() => setReplaying(false)}
        />
        <PlayAreaAd grid tone={old ? 'dark' : 'light'} />

        <aside className="wgl-side">
          {!tower && <section className="wgl-card" data-focus-hide={begun ? '' : undefined}>
            <h2>{t('mode')}</h2>
            <div className="wgl-picks">{(['three', 'two'] as ModeId[]).map((id) => <button key={id} type="button" aria-pressed={modeId === id} onClick={() => resetGame(difficulty, id)}>{t(id === 'two' ? 'modeTwo' : 'modeThree')}<small>{tv(id === 'two' ? 'modeTwoDesc' : 'modeThreeDesc')}</small></button>)}</div>
          </section>}
          {!tower && <section className="wgl-card" data-focus-hide={begun ? '' : undefined}>
            <h2>{t('difficulty')}</h2>
            <div className="wgl-picks" data-thirds="">
              {DIFFICULTIES.map((level) => <button key={level} type="button" aria-pressed={difficulty === level} onClick={() => resetGame(level)}>{levelName(level)}</button>)}
              {modeId === 'two' && DUEL_LEVELS.map(({ level, hint, ...more }) => <button key={level} type="button" data-row="" data-hell={level === 'hell' ? '' : undefined} aria-pressed={difficulty === level} onClick={() => resetGame(level)}>{levelName(level)}<small>{tv(hint)}</small>{'about' in more && <small>{tv(more.about)}</small>}</button>)}
            </div>
          </section>}
          <LookCard />
          <section className="wgl-card" data-focus-hide><h2>{t('howToPlay')}</h2><WallRules keys={modeId === 'two' ? DUEL_RULES : SOLO_RULES} word={tv} /></section>
          {!tower && <section className="wgl-card" data-focus-hide>
            <h2>{t('record')}</h2>
            {games ? <div className="wgl-stats"><p><small>{t('recordGames')}</small><b>{games}</b></p><p><small>{t('recordWins')}</small><b>{wins}</b></p><p><small>{t('recordRate')}</small><b>{Math.round(wins / games * 100)}%</b></p></div> : <p className="wgl-hint">{t('recordEmpty')}</p>}
          </section>}
          <section className="wgl-card wgl-log"><h2>{t('matchLog')}</h2><ul>{history.slice(0, 4).map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></section>
        </aside>
      </main>

      {phase === 'finished' && winners.length > 0 && (
        <WallResult variant={variant} mode={mode} gameKey={`${gameNo}`} winners={winners} names={playerNames} title={title} note={tied ? t('v2TieBreak') : null}
          frames={frames} replay={replay} replaying={replaying} setReplaying={setReplaying}>
          {(openReplay) => <>
            {difficulty === 'top' && styleScene && <WallGoStyleScene variant={variant} scene={styleScene} name={playerNames[1]} />}
            <ResultActions replay={frames.length > 1 && <ReplayButton onClick={openReplay} />} won={winners.includes(0)} hardWin={difficulty === 'hard' || searches(difficulty)} onAgain={tower ? undefined : () => resetGame()} gamePath={PATH} primaryClass={WALL_PRIMARY} />
          </>}
        </WallResult>
      )}
    </WallPage></MyPieces>
  );
}

/** 다시 하기 in the result, on both screens. */
export const WALL_PRIMARY = 'rounded-[12px] bg-(--accent) text-(--accent-ink) hover:brightness-110';
export const SOLO_RULES = ['rule1', 'rule2', 'rule3', 'breakAvailableHint'], DUEL_RULES = ['duelRule1', 'rule1', 'rule2', 'duelRule3'];
/** The rules in short, beside the board. */
export function WallRules({ keys, word }: { keys: string[]; word: (key: string) => string }) {
  return <ol className="wgl-rules">{keys.map((key, i) => <li key={key}><b>{i + 1}</b><span>{word(key)}</span></li>)}</ol>;
}

/** 복기 for a 매우 어려움 win: each step as [player, kind, row, col] per piece plus the wall keys (stats.ts keeps it only for hell wins). */
function wallgoReplay(frames: { pieces: Piece[]; walls: string[] }[]) {
  return frames.map((f) => ({ p: f.pieces.map((x) => [x.player, x.kind ?? null, x.row, x.col]), w: f.walls }));
}
