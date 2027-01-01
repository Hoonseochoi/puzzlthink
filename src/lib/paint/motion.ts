// Paint it: how a push moves on screen. Pure numbers (no drawing), so the feel can be tested and tuned.
//
// The rules run at once when a push comes in (the page always knows where the painter really is); what is drawn is a
// queue of moves that catches up. A move has two parts:
//   glide   from the start cell to the stop cell. Full speed almost at once, and longer slides are faster: the time grows
//           with the square root of the distance.
//   impact  the bump and the settle (squash, wobble, splashes). A push waiting in the queue cuts the settle short, so a
//           fast player never waits on an animation; with two or more waiting, the glide itself runs faster too.

export type Timing = { glide: number; impact: number };

export const FEEL = {
  /** glide ms = base + per·√cells */
  base: 58, per: 98,
  impact: 280,
  /** how much of the settle a waiting push lets play (the bump must still read) */
  cutTo: 45,
  /** glide speed-up with 2+ pushes waiting */
  rush: 0.6,
  /** the last push of a picture is drawn a touch slower */
  last: 1.18,
  /** share of the glide spent getting up to speed */
  accel: 0.14,
};

export function timing(cells: number, queued: number, last: boolean, reduced = false): Timing {
  let glide = FEEL.base + FEEL.per * Math.sqrt(cells);
  if (queued >= 2) glide *= FEEL.rush;
  else if (last && queued === 0) glide *= FEEL.last;
  let impact = queued >= 1 ? FEEL.cutTo : FEEL.impact;
  if (reduced) { glide = Math.min(glide, 140); impact = Math.min(impact, 80); }
  return { glide, impact };
}

/** Where along the slide (0…1) at u = share of the glide time: a short ramp, then full speed up to the stop. */
export function glideAt(u: number, accel = FEEL.accel): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  const a = accel, v = 1 / (1 - a / 2);
  return u < a ? (v * u * u) / (2 * a) : v * (a / 2) + v * (u - a);
}
/** Speed at u, from 0 to 1 (top speed = 1): drives the stretch and the brush tuft. */
export const speedAt = (u: number, accel = FEEL.accel) => (u <= 0 || u >= 1 ? 0 : Math.min(1, u / accel));

/** A push into a wall right there: in by `depth` cells and back, at u in 0…1. */
export const lungeAt = (u: number, depth = 0.1) => depth * Math.sin(Math.PI * Math.min(1, Math.max(0, u)));

/** The bump: a damped spring on the squash along the push. [along, across] scale factors at t ms after the stop. */
export function squashAt(t: number, power: number): [number, number] {
  if (t < 0) return [1, 1];
  const amp = 0.14 + 0.2 * Math.min(1, power);
  const s = amp * Math.exp(-t / 80) * Math.cos(t / 32);
  return [1 - s, 1 + s * 0.8];
}
/** A small kick back off the wall after the stop (cells), at t ms. */
export const reboundAt = (t: number, power: number) => (t < 0 ? 0 : -0.07 * Math.min(1, power) * Math.exp(-t / 70) * Math.sin(t / 30));
/** Screen shake in px for t ms after a bump of the given power, decaying quickly. */
export const shakeAt = (t: number, power: number) => (t < 0 ? 0 : 2.6 * Math.min(1, power) * Math.exp(-t / 65) * Math.sin(t / 9));
/** How strong a bump is from the slide length (cells). */
export const powerOf = (cells: number) => Math.min(1, 0.3 + cells / 7);
