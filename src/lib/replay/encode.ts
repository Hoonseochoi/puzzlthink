// What the game pages import. Every encoder of encodeRaw.ts, with one promise added: it never throws. The moves are built
// in the same call that reports a game's result, so an error here (a state shape nobody expected, a browser without a
// newer method) must cost the replay only, never the result. A game that cannot be encoded answers null: no replay is kept.
import * as R from './encodeRaw';
import type { MatchMoves } from './encodeRaw';

export * from './encodeRaw';

const safe = <A extends unknown[]>(encode: (...args: A) => MatchMoves | null) => (...args: A): MatchMoves | null => {
  try { return encode(...args); } catch { return null; }
};

export const encodeJanggi = safe(R.encodeJanggi);
export const encodeRussianJanggi = safe(R.encodeRussianJanggi);
export const encodeBlindGomoku = safe(R.encodeBlindGomoku);
export const encodePointOmok = safe(R.encodePointOmok);
export const encodeFlipOmok = safe(R.encodeFlipOmok);
export const encodeThreeStory = safe(R.encodeThreeStory);
export const encodeLaser = safe(R.encodeLaser);
export const encodeMorris = safe(R.encodeMorris);
export const encodeMonorail = safe(R.encodeMonorail);
export const encodeColorLink = safe(R.encodeColorLink);
export const encodeWallGo = safe(R.encodeWallGo);
