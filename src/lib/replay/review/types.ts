// What the advice in 복기 says about one game. Only my own moves are judged.
import type { Action as JanggiAction } from '../../janggi';
import type { Action as RJAction } from '../../russianJanggi';
import type { FlipMove } from '../../flipOmok';
import type { TsoAction } from '../../threeStoryOmok';
import type { LaserAction } from '../../laserJanggi';
import type { Move as MorrisMove } from '../../morris';
import type { RailTile } from '../../monorail';
import type { CldPaths } from '../../colorLinkDuel';
import type { PoBets, PoSeat } from '../../pointOmok';
import type { MoveOption } from '../../wallgo';

/** The move the engine prefers, in the game's own terms; each viewer draws its own on its board. */
export type Better =
  | { g: 'janggi'; a: JanggiAction }
  | { g: 'russian_janggi'; a: RJAction }
  | { g: 'blind_gomoku'; at: number }
  | { g: 'flip_omok'; a: FlipMove }
  | { g: 'three_story_omok'; a: TsoAction }
  | { g: 'laser_janggi'; a: LaserAction }
  | { g: 'nine_mens_morris'; a: MorrisMove }
  | { g: 'point_omok'; bets: PoBets; owners: PoSeat[] }
  | { g: 'monorail'; call: true } | { g: 'monorail'; tiles: RailTile[] }
  | { g: 'color_link_duel'; call: true } | { g: 'color_link_duel'; stones: [number, number][] } | { g: 'color_link_duel'; paths: CldPaths }
  | { g: 'wallgo'; move: MoveOption; wall: string };

/** win: a sure win was there. save: this move gave the other side a sure win. swing: the balance tipped. */
export type PointKind = 'win' | 'save' | 'swing';
export type ReviewPoint = {
  /** The position after my move, and the one before it (where the better move is shown). */
  at: number; from: number;
  kind: PointKind;
  /** How much of the winning chance the move cost, 0…1. */
  drop: number;
  better: Better;
  /** The guide tip that fits (src/lib/replay/tips.ts). */
  topic: string;
};
export type Review = {
  /** At most three, in the order they were played. */
  points: ReviewPoint[];
  /** Index in `points` of the move that cost the most; -1 when nothing did. */
  turning: number;
  /** How many of my moves were looked at (the latest ones), out of how many. */
  judged: number; total: number;
};
