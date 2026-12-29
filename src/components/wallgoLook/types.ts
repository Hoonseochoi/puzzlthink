import type { ComponentType } from 'react';
import type { AiDifficulty, Direction, GameMode, ModeId, MoveOption, Piece, PieceKind, PlayerId, TerritoryResult, Variant } from '@/lib/wallgo';
import type { ReplayPlayer } from '@/hooks/useReplayFrames';

/** The three looks on trial: 솟는 땅 (a model of the land), 지적도 (a printed parcel map), 불 켜진 방 (a floor plan at night). */
export type LookId = 'rise' | 'print' | 'lamp';
export const LOOKS: readonly LookId[] = ['rise', 'print', 'lamp'];

export type Frame = { pieces: Piece[]; walls: string[]; breaks?: boolean[]; caption?: string };

/** Everything a screen needs to show and play one game against the AI. WallGoGame keeps the rules and the state. */
export type WallGoViewProps = {
  variant: Variant; mode: GameMode; modeId: ModeId; difficulty: AiDifficulty;
  phase: 'placement' | 'playing' | 'finished';
  pieces: Piece[]; walls: Set<string>; territory: TerritoryResult;
  currentPlayer: PlayerId; turnStep: 'move' | 'wall'; turnNumber: number; seconds: number;
  winners: PlayerId[]; gameNo: number;
  selectedPieceId: string | null; moves: MoveOption[]; movable: string[]; wallPieceId: string | null;
  breakOptions: { direction: Direction; key: string }[]; pendingBreak: string | null; breaks: boolean[];
  kindsLeft: PieceKind[]; kind?: PieceKind; onKind: (kind: PieceKind) => void;
  names: string[]; instruction: string; log: string[];
  frames: Frame[]; replay: ReplayPlayer; replaying: boolean; setReplaying: (on: boolean) => void;
  onCell: (row: number, col: number) => void; onWall: (direction: Direction) => void; onBreak: (key: string) => void;
  onNew: (difficulty?: AiDifficulty, mode?: ModeId) => void; onHowTo: () => void;
};

/** A position to open a trial game on: the turns played so far, ending with my turn. */
export type TrialScene = { frames: Frame[]; breaks: [boolean, boolean, boolean]; first: PlayerId };

/** A game for trying a look: played as usual, but nothing is saved, sent or counted. */
export type WallGoTrial = { View: ComponentType<WallGoViewProps>; mode: ModeId; difficulty?: AiDifficulty; scene?: TrialScene | null };

