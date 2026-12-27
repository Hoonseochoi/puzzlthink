// OX:실력과운: the calls to the server and what this browser keeps. A question arrives only when it starts; the answer, the
// explanation and the source only after the answer is locked.
// STAGE 1 (prototype): the calls go to /api/ox-dev, a stand-in that runs on the developer's machine only. Stage 2 swaps `call`
// for the database functions with the same names and shapes.
import type { Beat, Pick, StageId } from './ox/rules';

export type Words = { ko: string; en: string };
/** A question as it is asked: nothing here tells the answer or what others chose. `deadline` and `now` are server time in ms. */
export type OxQuestion = { idx: number; stage: StageId; topic: Words; text: Words; choices: Words[] | null; deadline: number; now: number; pick: Pick | null };
/** How many confirmed answers each choice has, in the order O, X or 1–5. Comes with the answer, never before the lock. */
export type OxShares = { counts: number[] };
export type OxMark = { idx: number; pick: Pick | null; ok: boolean; ms: number };
export type OxAnswer = OxMark & { answer: Pick; note: Words; shares: OxShares; score: number; time: number; beat: Beat; outcome: OxOutcome | null };
export type OxOutcome = { rank: number; players: number };
export type OxRunView = { id: string; day: string; over: boolean; void: boolean; marks: OxMark[]; beat: Beat | null; open: OxQuestion | null; outcome: OxOutcome | null; sample: boolean };

type Rpc<T> = { data: T | null; error: string | null };
async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  try {
    const r = await fetch('/api/ox-dev', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name, args }) });
    const j = await r.json();
    return r.ok ? { data: j as T, error: null } : { data: null, error: j?.error ?? 'network' };
  } catch { return { data: null, error: 'network' }; }
}
const FINAL = /rate|sign_in|JWT|not_found|not_ready|order|closed|void/;
/** Asks again on a bad line. Safe for every call here: the server takes one answer a question. */
async function insist<T>(name: string, args: Record<string, unknown>): Promise<Rpc<T>> {
  let r: Rpc<T> = { data: null, error: 'network' };
  for (const wait of [0, 400, 1000, 2200, 4000]) {
    if (wait) await new Promise((ok) => setTimeout(ok, wait));
    r = await call<T>(name, args);
    if (r.data || FINAL.test(r.error ?? '')) break;
  }
  return r;
}

export const oxStart = (fresh = false) => insist<OxRunView>('ox_start', { fresh, at: Number(new URLSearchParams(window.location.search).get('at') ?? 1) }); // at: the prototype's own checks
/** Starts the clock of the next question and hands it out (again, with the same deadline, if it is already running). */
export const oxOpen = (run: string, idx: number) => insist<OxQuestion>('ox_open', { run, idx });
/** The choice as it stands: the server takes it if the time runs out. Says nothing back about the others. */
export const oxPick = (run: string, idx: number, pick: Pick) => call<{ ok: true }>('ox_pick', { run, idx, pick });
export const oxLock = (run: string, idx: number, pick: Pick | null) => insist<OxAnswer>('ox_lock', { run, idx, pick });
/** Off the screen / back on it. Sent as a beacon: a page on its way out still gets it through. */
export function oxAway(run: string, idx: number, away: boolean) {
  const body = JSON.stringify({ name: 'ox_away', args: { run, idx, away } });
  try { if (!navigator.sendBeacon?.('/api/ox-dev', body)) void fetch('/api/ox-dev', { method: 'POST', body, keepalive: true }); } catch { /* the page's own count voids the run as well */ }
}
export const oxVoid = (run: string) => insist<{ ok: true }>('ox_void', { run });
export const oxReport = (run: string, idx: number, why: string) => call<{ ok: true }>('ox_report', { run, idx, why });

const SEEN = 'puzzlthink_ox_seen';
export const rulesSeen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch { return false; } };
export const markRulesSeen = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* optional */ } };
