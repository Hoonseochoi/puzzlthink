"use client";

import { useState, useSyncExternalStore } from 'react';

/**
 * Two ad placements on trial from 2026-12-31 (owner, 12/30: "보고서 보고 최적화 시작해"). Each is switched by the day rather than
 * compared week against week, because a day's ad income swings more than the change being looked for.
 * - `noBottom`: phones, a game being played without the small banner under its last control (PlayAreaAd).
 * - `fluid`: phones, the `intro` and `list` card units sized by Google instead of a fixed 250px (AdSlot).
 *
 * The calendar repeats every 14 days. In them each trial is on for 7 days, has every day of the week once on and once off,
 * and the two are crossed, so one can be read without the other. Days are Korean ones, as in AdSense's reports.
 * To end a trial, make its winner permanent where it is used and delete it here. Judged on 2027-01-14.
 */
export type AdTrial = 'noBottom' | 'fluid';
export const AD_TRIAL_FROM = Date.UTC(2026, 11, 31); // a Thursday
/** By day of the week (Thursday first): `fluid` differs from `noBottom` on these, so its days are mixed over both weeks. */
const CROSS = [false, false, true, true, false, false, true];
const DAY = 86_400_000, KST = 9 * 3_600_000;

export function trialOn(trial: AdTrial, now: number): boolean {
  const day = Math.floor((now + KST - AD_TRIAL_FROM) / DAY);
  if (day < 0) return false;
  const odd = day % 2 === 1;
  return trial === 'noBottom' ? odd : odd !== CROSS[day % 7];
}

const never = () => () => {};
/** Whether the trial is on today. Decided once per mount, so an ad on screen at midnight is not replaced; false on the server. */
export function useAdTrial(trial: AdTrial): boolean {
  const [read] = useState(() => { let on: boolean | undefined; return () => (on ??= trialOn(trial, Date.now())); });
  return useSyncExternalStore(never, read, () => false);
}
