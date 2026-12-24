// When an ask card may come up: the waiting rules alone, no browser and no imports (scripts/push/ask.test.ts).
// The numbers come from the database (push_config: ask_waits, ask_shown_rest, ask_after_yes, ask_same_place).
export const PUSH_KINDS = ['steal', 'daily', 'region', 'news', 'episode'] as const;
export type PushKind = (typeof PUSH_KINDS)[number];
/** Advertising (정보통신망법 제50조): new games, and the next 퍼즐 크라임 episode. Each is agreed to by itself, with the words
 *  of adConsent() (components/push/pushText.ts) on the screen where the tap happens. */
export const AD_KINDS = ['news', 'episode'] as const;
export type AdKind = (typeof AD_KINDS)[number];
export const isAd = (k: PushKind): k is AdKind => (AD_KINDS as readonly string[]).includes(k);
export const anyOn = (m: Partial<Record<PushKind, boolean | null>>) => PUSH_KINDS.some((k) => !!m[k]);
/** Every place that may ask: the question follows from what the player just did. */
export const ASK_PLACES = { 'map-taken': 'steal', 'my-maps': 'steal', 'cube-done': 'daily', 'maps-done': 'daily', 'region-try': 'region', 'new-done': 'news', 'episode-done': 'episode' } as const;
export type AskPlace = keyof typeof ASK_PLACES;
/** Places that may ask on a first visit too: somebody who has just closed a whole case (an hour or more) is no passer-by. */
export const FIRST_VISIT_OK: readonly AskPlace[] = ['episode-done'];
/** One result, several reasons to ask: the one about this very map or day first, new games only when no other may ask. */
export const byWeight = (places: AskPlace[]) => [...new Set(places)].sort((a, b) => Number(a === 'new-done') - Number(b === 'new-done'));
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
