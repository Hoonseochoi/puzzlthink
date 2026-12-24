// When an ask card may come up: the waiting rules alone, no browser and no imports (scripts/push/ask.test.ts).
// The numbers come from the database (push_config: ask_waits, ask_shown_rest, ask_after_yes, ask_same_place).
export type PushKind = 'steal' | 'daily' | 'region' | 'news';
/** Every place that may ask. New-game news is never asked about by a card: it is advertising and has its own switch only. */
export const ASK_PLACES = { 'map-taken': 'steal', 'my-maps': 'steal', 'cube-done': 'daily', 'maps-done': 'daily', 'region-try': 'region' } as const;
export type AskPlace = keyof typeof ASK_PLACES;
/** Days. waits: until the next ask after the 1st, 2nd, 3rd … 나중에 (the last one repeats). */
export type AskNumbers = { waits: number[]; shownRest: number; afterYes: number; samePlace: number };
/** What this browser remembers. off: the browser's own dialog was answered with no, so no card ever again. */
export type AskState = { laters: number; next: number; last: AskPlace | null; at: number; off: boolean };
export const NEVER_ASKED: AskState = { laters: 0, next: 0, last: null, at: 0, off: false };
export type AskAnswer = 'shown' | 'yes' | 'later' | 'dismissed' | 'refused' | 'failed' | 'howto';

const DAY = 24 * 3600_000;

export function mayAsk(s: AskState, place: AskPlace, n: AskNumbers, now: number): boolean {
  if (s.off || now < s.next) return false;
  // the place that asked last rests: the next ask comes up somewhere else
  return s.last !== place || now - s.at >= n.samePlace * DAY;
}

export function afterAsk(s: AskState, place: AskPlace, answer: AskAnswer, n: AskNumbers, now: number): AskState {
  const till = (days: number) => Math.max(s.next, now + days * DAY);
  switch (answer) {
    case 'shown': return { ...s, last: place, at: now, next: till(n.shownRest) }; // left unanswered, it counts as this much
    case 'yes': return { ...s, next: till(n.afterYes) };
    case 'refused': return { ...s, off: true };
    case 'failed': return { ...s, next: till(n.waits[0] ?? 3) };
    default: { // 나중에, the browser's dialog closed without an answer, the iPhone how-to read
      const laters = s.laters + 1;
      return { ...s, laters, next: till(n.waits[Math.min(laters, n.waits.length) - 1] ?? 30) };
    }
  }
}
