// 3개의 문, real records: the numbers behind the column three-doors-real-runs. Read from the live database once, read-only,
// at 2026-12-27 00:20 KST (the game opened on 2026-12-18). Counts only: no nicknames, ids or times that point at a person.
// Hand-kept snapshot: nothing here updates by itself. Everything not in "raw" is worked out below from it, and each
// derived line says what it comes to, so the column can be checked by hand. No imports: client components read it too.

// ─── raw ─────────────────────────────────────────────────────────────────────────────────────────────────────────
export const SNAPSHOT = '2026-12-27';
export const STARTED = 13_961; // members 12,047 + guests 1,914
export const MEMBER_RUNS = 12_047;
export const GUEST_RUNS = 1_914;
export const MEMBERS = 295;
export const GUESTS = 178; // signed-out browsers
export const ABANDONED = 184;
export const PICKS = 40_998;
export const PASSED = 27_242;

/** Rooms passed when the run ended at the 헬 door → runs. Rooms not listed: none. */
export const ENDED: Readonly<Record<number, number>> = {
  0: 4607, 1: 3052, 2: 2107, 3: 1291, 4: 906, 5: 605, 6: 421, 7: 279, 8: 161, 9: 117, 10: 70, 11: 54, 12: 30, 13: 15,
  14: 19, 15: 9, 16: 7, 17: 2, 20: 1, 21: 1, 22: 1, 26: 1,
};
/** Members' best run → members. One member whose best is an unranked 21 is left out (so 294 of the 295). */
export const BESTS: Readonly<Record<number, number>> = {
  0: 11, 1: 19, 2: 17, 3: 22, 4: 41, 5: 31, 6: 23, 7: 24, 8: 20, 9: 25, 10: 16, 11: 14, 12: 10, 13: 3, 14: 6, 15: 4,
  16: 3, 17: 2, 20: 1, 22: 1, 26: 1,
};
/** Runs started per KST day. They add up to 13,956; the other 5 started on 12/27 between 00:00 and the snapshot. */
export const DAYS: readonly (readonly [string, number])[] = [
  ['12/18', 121], ['12/19', 1655], ['12/20', 3869], ['12/21', 2426], ['12/22', 3023], ['12/23', 783], ['12/24', 613], ['12/25', 675], ['12/26', 791],
];
/** The first place's runs in order; the 16th is the record. They played one more afterwards (17 in all). */
export const FIRST_PLACE = [3, 3, 3, 0, 1, 3, 0, 5, 1, 6, 0, 2, 6, 0, 1, 26] as const;
/** Doors left, middle, right: picks, pass rate %, share of a run's first picks %, how often the 헬 door was there %. */
export const DOORS = [
  { picks: 12_285, passed: 66.86, first: 28.4, hell: 33.13 },
  { picks: 14_938, passed: 65.79, first: 38.3, hell: 33.68 },
  { picks: 13_775, passed: 66.79, first: 33.3, hell: 33.19 },
] as const;
/** After passing a room: % who pick the same door again, % who pick the door that had just been 헬. */
export const AGAIN = { same: 40.1, hell: 30.6 } as const;
/** Runs played and best run of the ranking's top three and of the players with the most runs whose best is known. */
export const PLAYERS = [
  { id: 'first', runs: 17, best: 26 }, { id: 'second', runs: 89, best: 22 }, { id: 'third', runs: 88, best: 20 },
  { id: 'most', runs: 2020, best: 17 }, { id: 'most2', runs: 1221, best: 16 }, { id: 'most3', runs: 514, best: 12 }, { id: 'most5', runs: 436, best: 14 },
] as const;

// ─── worked out ──────────────────────────────────────────────────────────────────────────────────────────────────
const Q = 2 / 3;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const entries = Object.entries(ENDED).map(([k, n]) => [Number(k), n] as const);

/** Runs that ended at the 헬 door: the counts add up to 13,756 = 40,998 picks − 27,242 passes (each such run has one failed
 *  pick). 13,961 − 13,756 − 184 abandoned = 21 runs still open at the snapshot. */
export const FINISHED = sum(entries.map(([, n]) => n));
export const STILL_OPEN = STARTED - FINISHED - ABANDONED;
/** 27,093 rooms / 13,756 runs = 1.9695 (theory: (2/3) / (1/3) = 2). */
export const MEAN_ROOMS = sum(entries.map(([k, n]) => k * n)) / FINISHED;
/** 27,242 / 40,998 = 66.447% (theory 66.667%). */
export const PASS_RATE = (100 * PASSED) / PICKS;

/** Finished runs that passed at least k rooms. ≥1: 9,149 · ≥3: 3,990 · ≥5: 1,793 · ≥6: 1,188 · ≥9: 327 · ≥10: 210 · ≥12: 86 ·
 *  ≥15: 22 · ≥19: 4 · ≥20: 4 · ≥23: 1 · ≥26: 1 · ≥28: 0 · ≥35: 0. */
export const reached = (k: number) => sum(entries.filter(([r]) => r >= k).map(([, n]) => n));
export const endedAt = (k: number) => ENDED[k] ?? 0;
/** Theory: 13,756 × (1/3)(2/3)^k runs end at exactly k. 0: 4,585.3 · 1: 3,056.9 · 2: 2,037.9 · 3: 1,358.6 · 4: 905.7 · 5: 603.8. */
export const expectedAt = (k: number) => (FINISHED * Q ** k) / 3;
/** Theory: 13,756 × (2/3)^k runs pass at least k. 5: 1,811.5 · 10: 238.6 · 15: 31.4 · 20: 4.1 · 26: 0.36. */
export const expectedReach = (k: number) => FINISHED * Q ** k;
/** % of finished runs: 3: 29.0 · 6: 8.64 · 9: 2.38 · 12: 0.63 · 15: 0.16 · 19: 0.029 · 23: 0.0073. */
export const reachedShare = (k: number) => (100 * reached(k)) / FINISHED;

/** The chance (%) that at least one of `runs` runs passes `rooms`: 100 × (1 − (1 − (2/3)^rooms)^runs).
 *  26 in 13,756 runs: 30.45 · 26 in 16: 0.0422 · 22 in 49: 0.653 · 20 in 24: 0.719 · 26 in 2,020: 5.19 · 17 in 2,020: 87.1. */
export const chance = (rooms: number, runs: number) => 100 * (1 - (1 - Q ** rooms) ** runs);
/** The best record you would expect from `runs` runs (median): the most rooms with a chance of 50% or more.
 *  6 runs: 5 · 2,020 runs: 19 · 13,756 runs: 24. */
export const typicalBest = (runs: number) => { let k = 0; while (chance(k + 1, runs) >= 50) k++; return k; };

/** After passing, the third option (the other safe door): 100 − 40.1 − 30.6 = 29.3%. */
export const AGAIN_OTHER = Math.round(10 * (100 - AGAIN.same - AGAIN.hell)) / 10;
/** All picks: left 12,285 / 40,998 = 30.0%, middle 36.4%, right 33.6%. */
export const pickShare = (i: number) => (100 * DOORS[i].picks) / PICKS;

/**
 * People who saw the doors of the last themes. The four finished runs of 19+ rooms are 20, 21, 22 and 26, one each, and they
 * belong to four different members: BESTS has one member each at 20, 22 and 26, and the one left out is the 21
 * (294 + 1 = 295 members). So 4 people saw the doors that start after 19 rooms, 1 the ones after 23, nobody 28 or 35.
 */
export const PEOPLE_SAW: Readonly<Record<number, number>> = { 19: 4, 23: 1, 28: 0, 35: 0 };
