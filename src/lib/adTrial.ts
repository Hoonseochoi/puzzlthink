"use client";

import { useState, useSyncExternalStore } from 'react';

/**
 * An ad placement on trial from 2026-12-31 (owner, 12/30: "보고서 보고 최적화 시작해"), switched by the day rather than compared week
 * against week, because a day's ad income swings more than the change being looked for: on phones, the `intro` and `list`
 * card units are sized by Google instead of a fixed 250px (AdSlot).
 *
 * The calendar repeats every 14 days: on for 7, with every day of the week once on and once off, spread over both weeks.
 * Days are Korean ones, as in AdSense's reports. To end the trial, make its winner permanent in AdSlot and delete this.
 * Judged on 2027-01-14.
 */
export const AD_TRIAL_FROM = Date.UTC(2026, 11, 31); // a Thursday
/** Turns the every-other-day pattern over on these days of the week (Thursday first). */
const CROSS = [false, false, true, true, false, false, true];
const DAY = 86_400_000, KST = 9 * 3_600_000;

export function trialOn(now: number): boolean {
  const day = Math.floor((now + KST - AD_TRIAL_FROM) / DAY);
  return day >= 0 && (day % 2 === 1) !== CROSS[day % 7];
}

const never = () => () => {};
/** Whether the trial is on today. Decided once per mount, so an ad on screen at midnight is not replaced; false on the server. */
export function useAdTrial(): boolean {
  const [read] = useState(() => { let on: boolean | undefined; return () => (on ??= trialOn(Date.now())); });
  return useSyncExternalStore(never, read, () => false);
}
