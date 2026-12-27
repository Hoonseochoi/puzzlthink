"use client";

// 퍼즐의 탑: how a game knows it is being played as a tower floor.
//
// The tower's play page (/puzzle-tower/play) renders the game's own component inside <TowerContext.Provider>. A game
// reads useTowerPlay(): null everywhere else, so nothing changes outside the tower. Inside it, the game:
//   - plays at `level` (its own AI level id, set by the floor) and never lets the player change it;
//   - hides what a floor must not have: the level picker, new game / again, hints, undo-to-solution, answer reveal,
//     resume of an old game, its own result screen's "again" button;
//   - calls `report(...)` once when the game ends (next to its usual reportGame), and stops taking input once `over`.
// Leaving the page ends the attempt (the tower's page does that), so a game never needs to save anything for later.
import { createContext, useContext } from 'react';
import type { TowerChallenge, TowerGame } from './floors';

export type TowerOutcome = {
  result: 'win' | 'loss' | 'draw';
  /** Score games: my points and the best opponent's points (the margin challenge reads me − opp). */
  me?: number;
  opp?: number;
  /** Table games: my place at the end, 1 = first. */
  place?: number;
  /** Anything worth keeping with the attempt for review (kept small). */
  detail?: Record<string, unknown>;
};

export type TowerPlay = {
  floor: number;
  game: TowerGame;
  /** The floor's AI level / game level, in the game's own ids. */
  level?: string;
  /** Board size, for sized games. */
  size?: number;
  limitSec: number;
  /** When the floor's time runs out (Date.now() clock). */
  deadlineAt: number;
  /** The game shows its own clock, which ends the floor: the tower's countdown stays hidden (floors.ts hasOwnClock). */
  ownClock?: boolean;
  challenge?: TowerChallenge;
  /** The server's attempt id. */
  attempt: string;
  /** Server-run games: the run the server started for this attempt (안개 슬리더 run id, 히든 워드 match id). */
  ref?: string | null;
  /** The floor has ended (reported, time up or left): stop taking input. */
  over: boolean;
  /** Call once at the end of the game. */
  report: (outcome: TowerOutcome) => void;
};

export const TowerContext = createContext<TowerPlay | null>(null);

/** The tower floor this game is being played as, or null outside the tower. */
export const useTowerPlay = () => useContext(TowerContext);
