// A place inside a full-screen result for the ask card (components/push/PushSlot): such a screen covers the card's usual
// spot at the bottom of the window. PushAsk draws the card into it.
import { useSyncExternalStore } from 'react';

let slot: HTMLElement | null = null;
const subs = new Set<() => void>();
export function setPushSlot(el: HTMLElement | null) { if (el !== slot) { slot = el; subs.forEach((fn) => fn()); } }
export const usePushSlot = () => useSyncExternalStore((fn) => { subs.add(fn); return () => { subs.delete(fn); }; }, () => slot, () => null);
