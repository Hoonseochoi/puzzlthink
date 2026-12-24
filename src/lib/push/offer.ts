// "This would be a good moment to ask": a game says so with offerPush(place), and components/push/PushAsk decides whether
// the card really comes up. Nothing else to import on a game page.
import type { AskPlace } from './askRules';

export const PUSH_OFFER_EVENT = 'puzzlthink:push-offer';
/** `episode`: which 퍼즐 크라임 case was closed (episode-done only). */
export type PushOffer = { places: AskPlace[]; delayMs: number; episode?: string };
/** Several places at once: the first that may ask gets the moment. `delayMs`: how long the result still takes to land. */
export function offerPush(places: AskPlace | AskPlace[], delayMs = 0, episode?: string) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<PushOffer>(PUSH_OFFER_EVENT, { detail: { places: Array.isArray(places) ? places : [places], delayMs, episode } }));
}
