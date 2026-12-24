// 산타의 빙판 배달: how a push moves on screen. Pure numbers (no drawing), so the feel can be tested and tuned.
//
// The rules run at once when a push comes in (the page always knows where Santa really is); what is drawn is a queue
// of moves that catches up. A move has three parts:
//   charge  (우주산타 only) a short wind-up against the push: the sleigh draws back, Rudolph's nose flares.
//   glide   from the start cell to the stop cell. He is at full speed almost at once (ice!), and longer slides are
//           faster: duration grows with the square root of the distance.
//   impact  the bump and the settle (squash, wobble). A push waiting in the queue cuts the settle short, so a fast
//           player never waits on an animation; with two or more waiting, the glide itself runs faster too.

export type Timing = { charge: number; glide: number; impact: number };

export const FEEL = {
  /** glide ms = base + per·√cells (normal), ×heavy for 우주산타 */
  base: 70, per: 120, heavy: 1.28,
  /** a push that does not move (delivering to a house right beside him): a lunge into it and back */
  lunge: 150,
  impact: 300, heavyImpact: 380,
  charge: 120,
  /** how much of the settle a waiting push lets play (the bump must still read) */
  cutTo: 55,
  /** glide speed-up with 2+ pushes waiting */
  rush: 0.62,
  /** undo: a quick glide back */
  undo: 0.5,
  /** share of the glide spent getting up to speed */
  accel: 0.16,
};

export function timing(cells: number, heavy: boolean, queued: number, reduced = false): Timing {
  const k = heavy ? FEEL.heavy : 1;
  let glide = cells > 0 ? (FEEL.base + FEEL.per * Math.sqrt(cells)) * k : FEEL.lunge;
  if (queued >= 2) glide *= FEEL.rush;
  const charge = heavy && queued === 0 && !reduced ? FEEL.charge : 0;
  let impact = heavy ? FEEL.heavyImpact : FEEL.impact;
  if (queued >= 1) impact = FEEL.cutTo;
  if (reduced) { glide = Math.min(glide, 140); impact = Math.min(impact, 90); }
  return { charge, glide, impact };
}

/**
 * Where along the slide he is (0…1) at u = share of the glide time. Quick start (a short quadratic ramp), then full
 * speed up to the stop: on ice he does not slow down before he hits something. Continuous and increasing.
 */
export function glideAt(u: number, accel = FEEL.accel): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const a = accel, v = 1 / (1 - a / 2);   // top speed so that the whole run covers 1
  return u < a ? (v * u * u) / (2 * a) : v * (a / 2) + v * (u - a);
}
/** Speed at u, from 0 to 1 (top speed = 1): drives the lean and the stretch. */
export const speedAt = (u: number, accel = FEEL.accel) => (u <= 0 || u >= 1 ? 0 : Math.min(1, u / accel));

/** The lunge of a push that does not move: in by `depth` cells and back, at u in 0…1. */
export const lungeAt = (u: number, depth = 0.28) => depth * Math.sin(Math.PI * Math.min(1, Math.max(0, u)));

/**
 * The bump: a damped spring on the squash along the push. Returns [along, across] scale factors at t ms after the
 * stop (1, 1 = rest). Stronger for longer slides and for 우주산타.
 */
export function squashAt(t: number, power: number): [number, number] {
  if (t < 0) return [1, 1];
  const amp = 0.1 + 0.16 * Math.min(1, power);
  const s = amp * Math.exp(-t / 85) * Math.cos(t / 34);
  return [1 - s, 1 + s * 0.8];
}

/** A small kick back off the obstacle after the stop (cells), at t ms. */
export const reboundAt = (t: number, power: number) => (t < 0 ? 0 : -0.07 * Math.min(1, power) * Math.exp(-t / 70) * Math.sin(t / 30));

/** Screen shake in px for t ms after a bump of the given power, decaying quickly. */
export const shakeAt = (t: number, power: number, heavy: boolean) => (t < 0 ? 0 : (heavy ? 5 : 2.4) * Math.min(1, power) * Math.exp(-t / 70) * Math.sin(t / 9));

/** How strong a bump is from the slide length (cells). */
export const powerOf = (cells: number) => Math.min(1, 0.35 + cells / 7);

/** Total ms of a move as queued (charge + glide + impact). */
export const total = (t: Timing) => t.charge + t.glide + t.impact;
