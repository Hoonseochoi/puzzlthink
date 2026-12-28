// OX:실력과운: the calls to the server (ox_* in supabase/migrations/20280101004300_ox_quiz.sql and …4800_ox_points.sql) and what this browser keeps.
// A question arrives only when it starts; the answer, the explanation and what the others chose only after the lock.
// The daily run, solo, and the unranked sets (practice, a day gone by) look the same to the screen: OxPlayer.
import { getSupabase } from './supabase';
import { keepaliveRpc, watchToken } from './keepaliveRpc';
import { ANSWER_MS, LEAD_MS, type Beat, type Pick, type StageId } from './ox/rules';

export type Words = { ko: string; en: string };
/** A question as it is asked: nothing here tells the answer or what others chose. `deadline` and `now` are server time in ms. */
export type OxQuestion = { idx: number; stage: StageId; topic: string; text: Words; choices: Words[] | null; deadline: number; now: number; pick: Pick | null };
export type OxMark = { idx: number; pick: Pick | null; ok: boolean; ms: number };
/** What comes with the lock. shares: how many confirmed answers each choice has, in the order O, X or 1–5. */
export type OxTold = { q: string; answer: Pick; note: Words; shares: { counts: number[] } };
/** How many got to each stage today, to the last question, and past it. */
export type OxReach = number[];
export type OxOutcome = { score: number; ms: number; rank: number | null; players: number; flag: string | null };
/** 솔로: where I am. The place goes by total = acc + bonus (1 % for ten questions, 5 % at most), 100 % at most; 7350 = 73.5 %.
 *  need = answers still missing for the ranking; left = questions I have not seen. */
export type OxSoloMe = { n: number; hits: number; acc: number | null; bonus: number; total: number | null; min: number; need: number; rank: number | null; players: number; left: number };
export type OxAnswer = OxMark & OxTold & { score?: number; time?: number; beat?: Beat; outcome?: OxOutcome | null; reach?: OxReach | null; badges?: string[]; me?: OxSoloMe; /** solo: the screen was left */ gone?: boolean };
export type OxRunView = { id: string; day: string; over: boolean; void: boolean; marks: OxMark[]; beat: Beat | null; open: OxQuestion | null; outcome: OxOutcome | null; reach: OxReach | null; closesAt: number; now: number };
export type OxRow = { rank: number; name: string | null; stone: string | null; score: number; ms: number; me: boolean; day?: string; /** what the place got (a day that is over) */ points?: number | null };
/** 누적 순위: the points of all closed days (1st to 10th of a day: 10 to 1). */
export type OxPointsRow = { rank: number; name: string | null; stone: string | null; points: number; wins: number; days: number; me: boolean };
export type OxPoints = { days: number; last: string | null; players: number; ranking: OxPointsRow[]; me: OxPointsRow | null };
export type OxDayBoard = { day: string; /** its points are given */ settled: boolean; players: number; ranking: OxRow[]; me: OxRow | null };
export type OxLobby = {
  day: string; no: number | null; open: boolean; opensOn: string | null; closesAt: number; now: number;
  me: { n: number; score: number; ms: number; over: boolean; void: boolean; running: boolean; rank: number | null } | null;
  late: { n: number; day: string; until: number } | null;
  players: number; reach: OxReach | null; ranking: OxRow[]; yesterday: OxRow[]; best: OxRow[]; history: { day: string; score: number }[] | null;
  /** the days that can be played again, unranked */ past: { first: string; last: string } | null; practice: boolean; solo: boolean;
};
export type OxSoloRow = { rank: number; name: string | null; stone: string | null; acc: number; bonus: number; total: number; n: number; me: boolean };
export type OxSoloBoard = { open: boolean; min: number; players: number; ranking: OxSoloRow[]; me: OxSoloMe | null };
/** A question with its answer: only for sets nobody is ranked on. */
export type OxCardQ = OxTold & { idx: number; stage: StageId; topic: string; text: Words; choices: Words[] | null };
export type OxSet = { day: string | null; questions: OxCardQ[] };

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'network' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message || 'network' } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}
const FINAL = /rate|sign_in|permission denied|JWT|not_found|not_ready|order|closed|void/;
/** Asks again on a bad line. Safe for every call here: the server takes one answer a question. */
async function insist<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  let r: Rpc<T> = { data: null, error: 'network' };
  for (const wait of [0, 400, 1000, 2200, 4000]) {
    if (wait) await new Promise((ok) => setTimeout(ok, wait));
    r = await rpc<T>(name, args);
    if (r.data || FINAL.test(r.error ?? '')) break;
  }
  return r;
}
const text = (p: Pick | null) => (p === null ? null : String(p));

export const oxLobby = () => rpc<OxLobby>('ox_lobby');
export const oxPoints = () => rpc<OxPoints>('ox_points');
export const oxDayBoard = (day: string) => rpc<OxDayBoard>('ox_day_board', { p_day: day });
export const oxSoloBoard = () => rpc<OxSoloBoard>('ox_solo_board');
export const oxReport = (q: string, why: string) => { void rpc('ox_report', { p_q: q, p_why: why }); };
export const countOxPlay = () => { getSupabase()?.rpc('count_play', { p_game: 'ox_quiz', p_mode: 'solo' }).then(() => {}, () => {}); };

// ── playing ──
/** daily: today's run, or yesterday's that may still go on. solo: one question after another. set: practice, or a day gone by. */
export type OxMode = { kind: 'daily'; day?: string } | { kind: 'solo' } | { kind: 'set'; day: string | null; last?: boolean };
export type OxStart = { run: OxRunView | null; me: OxSoloMe | null; total: number; /** solo: a question left running, counted since */ missed: { q: OxQuestion; answer: OxAnswer } | null; /** solo: a question whose clock runs already */ running?: OxQuestion | null; done: boolean };
/** Where the questions come from and where the answers go. */
export type OxPlayer = {
  start(): Promise<Rpc<OxStart>>;
  /** Starts the clock of question n and hands it out (again, with the same deadline, if it is already running). null data and no error: none is left. */
  open(n: number): Promise<Rpc<OxQuestion>>;
  /** The choice as it stands: the server takes it if the time runs out. Says nothing back about the others. */
  pick(n: number, pick: Pick): void;
  lock(n: number, pick: Pick | null): Promise<Rpc<OxAnswer>>;
  /** Off the screen / back on it: sent so that a page on its way out still gets it through. */
  away(n: number, away: boolean): void;
  /** Gone too long, or given up, while question n runs. */
  leave(n: number): Promise<unknown>;
};
type SoloOpen = { me: OxSoloMe; q: OxQuestion | null; missed: (OxAnswer & { stage: StageId; topic: string; text: Words }) | null };
let seq = 0;
/** Two ways out at once: the keepalive one gets through when the page is frozen, the plain one where the first is refused. */
const twice = (name: string, args: Record<string, unknown>) => { keepaliveRpc(name, args); void rpc(name, args); };

function dailyPlayer(day?: string): OxPlayer {
  let run = '';
  watchToken();
  return {
    async start() { const { data, error } = await insist<OxRunView>('ox_start', day ? { p_day: day } : {}); if (data) run = data.id; return { data: data && { run: data, me: null, total: 20, missed: null, done: false }, error }; },
    open: (n) => insist('ox_open', { p_run: run, p_idx: n }),
    pick: (n, p) => { void rpc('ox_pick', { p_run: run, p_idx: n, p_pick: text(p) }); },
    async lock(n, p) { const r = await insist<OxAnswer & { void?: boolean }>('ox_lock', { p_run: run, p_idx: n, p_pick: text(p) }); return r.data?.void ? { data: null, error: 'void' } : r; },
    away: (n, a) => twice('ox_away', { p_run: run, p_idx: n, p_away: a, p_seq: ++seq }),
    leave: () => insist('ox_void', { p_run: run }),
  };
}
function soloPlayer(): OxPlayer {
  watchToken();
  const missedOf = (m: NonNullable<SoloOpen['missed']>) => ({ q: { idx: m.idx, stage: m.stage, topic: m.topic, text: m.text, choices: null, deadline: 0, now: 0, pick: m.pick }, answer: m });
  return {
    async start() {
      // only a look: a question drawn here would lose the time that the opening card takes
      const { data, error } = await insist<SoloOpen>('ox_solo_open', { p_peek: true }); if (!data) return { data: null, error };
      return { data: { run: null, me: data.me, total: 0, missed: data.missed ? missedOf(data.missed) : null, running: data.q, done: !data.q && !data.missed && data.me.left === 0 }, error: null };
    },
    async open() {
      const r = await insist<SoloOpen>('ox_solo_open'); return { data: r.data?.q ?? null, error: r.error };
    },
    pick: (n, p) => { void rpc('ox_solo_pick', { p_no: n, p_pick: text(p) }); },
    async lock(n, p) { const r = await insist<OxAnswer & { skip?: boolean }>('ox_solo_lock', { p_no: n, p_pick: text(p) }); return r.data?.skip ? { data: null, error: 'skip' } : r; },
    away: (n, a) => twice('ox_solo_away', { p_no: n, p_away: a, p_seq: ++seq }),
    leave: (n) => insist('ox_solo_leave', { p_no: n }),
  };
}
/** Everything on this page: nothing is recorded, a wrong answer ends nothing. */
function setPlayer(day: string | null, last: boolean): OxPlayer {
  let qs: OxCardQ[] = [], at = 0;
  return {
    async start() {
      const { data, error } = day || last ? await insist<OxSet | null>('ox_past', day ? { p_day: day } : {}) : await insist<OxSet | null>('ox_practice');
      if (!data?.questions?.length) return { data: null, error: error ?? 'not_ready' };
      qs = data.questions;
      return { data: { run: null, me: null, total: qs.length, missed: null, done: false }, error: null };
    },
    async open(n) { const q = qs[n - 1]; if (!q) return { data: null, error: null }; at = performance.now(); return { data: { idx: n, stage: q.stage, topic: q.topic, text: q.text, choices: q.choices, deadline: at + LEAD_MS + ANSWER_MS, now: at, pick: null }, error: null }; },
    pick: () => {},
    async lock(n, p) { const q = qs[n - 1]; return { data: { idx: n, pick: p, ok: p === q.answer, ms: p === null ? ANSWER_MS : Math.max(0, Math.min(ANSWER_MS, Math.round(performance.now() - at - LEAD_MS))), q: q.q, answer: q.answer, note: q.note, shares: q.shares }, error: null }; },
    away: () => {},
    leave: async () => undefined,
  };
}
export const oxPlayer = (m: OxMode): OxPlayer => (m.kind === 'daily' ? dailyPlayer(m.day) : m.kind === 'solo' ? soloPlayer() : setPlayer(m.day, !!m.last));

// ── this browser ──
const SEEN = 'puzzlthink_ox_seen';
export const rulesSeen = () => { try { return localStorage.getItem(SEEN) === '1'; } catch { return false; } };
export const markRulesSeen = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* optional */ } };
