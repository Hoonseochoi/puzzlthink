/**
 * "A game just ended" signal for the page (no records, no network). reportGame (src/lib/stats.ts) sends it for every
 * recorded game; games or modes that record nothing (practice boards, 카쿠로, 라이트업, 안개 슬리더, 미스터리 사인 solo, the
 * liar party) call announceGameFinished themselves at their end. The "add to home screen" card (InstallBanner) listens
 * for it and comes up a little after the result screen has landed.
 */
export const GAME_FINISHED_EVENT = 'puzzlthink:game-finished';

export type GameFinishedDetail = {
  /** The player's result, when the game has one (a party game may not). */
  result?: 'win' | 'loss' | 'draw';
  /** How long the game takes to show its result after this call (its reveal animation), if it knows. */
  delayMs?: number;
};

export function announceGameFinished(result?: GameFinishedDetail['result'], delayMs?: number) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<GameFinishedDetail>(GAME_FINISHED_EVENT, { detail: { result, delayMs } }));
}
