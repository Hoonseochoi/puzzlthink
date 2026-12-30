// 명예의 전당 특전 (owner 12/30): what a member's 누적 종합 score gives. From 500 points no ad when a game ends (and in the popups
// after play); from 1,000 points no ads anywhere, for good. The server keeps the tier (member_perks, my_perks()); a copy in
// localStorage lets the first paint know it: the head script (src/lib/playApp.ts) sets <html data-perk> and, on tier 2, never
// loads AdSense. Signing out clears it.
import { useSyncExternalStore } from 'react';
import { PERK_KEY } from './playApp';

export const PERK_POINTS = [500, 1000] as const;
/** 새해 이벤트 (owner 12/31): 1,000 points give the no-ads-for-good perk only until 2027-01-31 24:00 KST (perk_tick in SQL). */
export const PERK_EVENT_ENDS = Date.parse('2027-02-01T00:00:00+09:00');
/** `now` is useNow(): 0 = not known yet, taken as open. */
export const perkEventOn = (now: number) => now < PERK_EVENT_ENDS;
/** Members from here on are told of the hall once. */
export const PERK_NOTICE = 100;
export type PerkTier = 0 | 1 | 2;
export type Perk = { tier: PerkTier; score: number; rank: number | null };
type Kept = Perk & { u: string };

const EVENT = 'puzzlthink:perk';
let kept: Kept | null | undefined;
function read(): Kept | null {
  if (kept !== undefined) return kept;
  try { const o = JSON.parse(localStorage.getItem(PERK_KEY) ?? 'null') as Kept | null; kept = o && typeof o.u === 'string' && [0, 1, 2].includes(o.tier) ? o : null; } catch { kept = null; }
  return kept;
}
/** Keep what the server said (or, signed out, nothing) and tell the page. */
export function keepPerk(next: Kept | null) {
  const had = read();
  if (JSON.stringify(had) === JSON.stringify(next)) return;
  kept = next;
  try { if (next) localStorage.setItem(PERK_KEY, JSON.stringify(next)); else localStorage.removeItem(PERK_KEY); } catch { /* storage optional */ }
  const html = document.documentElement;
  if (next?.tier) html.setAttribute('data-perk', String(next.tier)); else html.removeAttribute('data-perk');
  window.dispatchEvent(new Event(EVENT));
}
export const perkTier = (): PerkTier => read()?.tier ?? 0;

const subscribe = (tell: () => void) => { window.addEventListener(EVENT, tell); return () => window.removeEventListener(EVENT, tell); };
/** The member's kept perk; null on the server, while hydrating and when signed out. */
export const usePerk = (): Perk | null => useSyncExternalStore(subscribe, read, () => null);
export const usePerkTier = (): PerkTier => useSyncExternalStore(subscribe, perkTier, () => 0);

/** Which ads a tier takes away: 1 = the end-of-game units, 2 = every unit. */
export const adHidden = (tier: PerkTier, placement: string) => tier === 2 || (tier === 1 && (placement === 'result' || placement === 'puzzle'));

/** A game's end screen is up (ResultAd, whether or not it shows an ad): the "+1 피스" line looks for new pieces. */
export const RESULT_EVENT = 'puzzlthink:result-shown';
