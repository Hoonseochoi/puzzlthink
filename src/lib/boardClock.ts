/**
 * The clock that times a challenge board, in ms. Unlike Date.now() it never goes back: a device that corrects its time
 * can step Date.now() back by a few hundred ms, which stamped a move before the one made just before it and made the
 * server refuse real clears (12/06). Only differences of it are used (run clock = boardNow() - start).
 */
export const boardNow = (): number =>
  typeof performance !== 'undefined' && typeof performance.now === 'function' ? (performance.timeOrigin || 0) + performance.now() : Date.now();
