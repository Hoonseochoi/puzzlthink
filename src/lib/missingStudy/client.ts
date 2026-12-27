"use client";

// Browser side of 「사라진 퍼즐 작가의 서재」: the ms_* calls (20271213000000_missing_study.sql) and the local save.
// The server keeps the run (what is solved, tokens, hints, time); the browser keeps only the run id and what the
// player looked at, pinned and read, so a reload or another day resumes where they left off.
import { getSupabase } from '@/lib/supabase';
import { crimeLang } from './say';
import type { CaseLink, CharId, Clue, Ending, EndingId, HintTarget, LockId, Nature, ReportField, Reveal, Sealed, StatementView, WatchView } from './types';

export type Checks = { nature: boolean; culprit: boolean; motive: boolean; place: boolean; drawer: boolean };
/** Why a 신고 field was or was not proven (20271219400000_puzzle_crime_ep1_polish.sql): ok, weak (the answer was
 *  right, the evidence not enough), none (right answer, no evidence), answer (another answer), skip (not asked). It
 *  never says which card would have counted. */
export type Why = 'ok' | 'weak' | 'none' | 'answer' | 'skip';
export type MsResult = {
  ending: EndingId;
  checks: Checks | null;
  /** Per field (EP.1); absent on an older server and null for an episode judged by rules. */
  why?: Partial<Record<ReportField, Why>> | null;
  bonus: boolean;
  score: number;
  time_ms: number;
  tokens: number;
  ranked: boolean;
  rank: number | null;
  answers: { nature: Nature; culprit: string | null; motive: string | null; place: string | null; drawer: string | null };
  script: Ending;
  bonus_script: Ending['bonus'] | null;
  /** 20271215500000_missing_study_rewards.sql: older servers leave these out. */
  grade?: MsGrade;
  collection?: MsCollection;
  /** this run is the first time this member reached its ending */
  first_ending?: boolean;
  /** the episode's 퍼즐 크라임 icons the member now holds (EP.1 pc-*, EP.2 pm-*, EP.3 pg-*: clear, true, grades, places, the later episodes' badges) */
  icons?: string[];
};
export type Grade = 'S' | 'A' | 'B' | 'C';
/** What a run lacked for the next grade, worded by the browser (see GRADE_NEED in Panels). */
export type GradeNeed = 'true' | 'bonus' | 'culprit' | 'help0' | 'help3' | 'help5' | 'wrongs3' | 'time45' | 'time75' | 'map80';
/** capped: the run used 증거 수사 건너뛰기, so its grade stops at B and there is no next grade (20271216900000). */
/** The numbers the run was actually graded against. An episode may set its own (a 60-step case cannot be held to a
 *  17-step one's minutes); where it sets none, these are the long-standing values, so nothing reads differently. */
export type MsGradeLimits = { s_help?: number; s_wrongs?: number; s_min?: number; a_help?: number; a_min?: number; bonus_label?: string | null };
export type MsGrade = { grade: Grade; hints: number; peeks: number; help: number; wrongs: number; time_ms: number; next: Grade | null; need: GradeNeed[]; capped?: boolean; limits?: MsGradeLimits };
/** The five ending slots; an unseen one carries only its END label. */
export type EndingSlot = { id: EndingId | null; sub: string; title: string | null; seen: boolean; bonus: boolean };
export type MsCollection = { seen: number; total: number; slots: EndingSlot[] };
export type MsRecords = {
  member: boolean;
  collection: MsCollection | null;
  runs: number;
  best: { grade: Grade; score: number; time_ms: number; ending: EndingId } | null;
  first: { grade: Grade; score: number; time_ms: number; rank: number } | null;
  icons: string[];
};
export type MsState = {
  run: string;
  episode: string;
  member: boolean;
  tokens: number;
  solved: LockId[];
  found: string[];
  hints: Partial<Record<HintTarget, string[]>>;
  tiers: Partial<Record<HintTarget, number>>;
  wrongs: Partial<Record<LockId, number>>;
  active_ms: number;
  penalty_ms: number;
  /** EP.3: locks got around (일부) — their cards are the smaller set the server sent. */
  parts?: string[];
  reveals: Partial<Record<LockId, Reveal>>;
  /** Deduction cards this run has made (ms_combine). */
  deductions: Clue[];
  /** The player's cards that still combine with something (never which partner): a puzzle-piece mark. */
  combinable?: string[];
  /** The sealed ??? cards whose area is open (study, phone, an app…), by number. */
  sealed?: Sealed[];
  /** EP.2: per held card, the topics of the combinations it can still take part in (the 조합 tab), for an episode that
   *  shows them (20271219500000_puzzle_crime_combine_topics.sql). EP.1 never gets them. */
  card_topics?: Record<string, string[]>;
  /** EP.3: pairs listed once both cards are held (or made), and how many are still hidden (20271230200000_puzzle_crime_pair_slots.sql). */
  pair_slots?: { id: string; made: boolean; cards: [string, string] }[];
  pair_more?: number;
  /** 진술 sheets as far as this run has got (lines said, broken ones with their reaction and card). */
  statements?: StatementView[];
  /** The culprit's moves that have started, and whether this run caught them. */
  watch?: WatchView[];
  /** Statement lines broken, and moves caught (ids): also what a result screen can count. */
  broken?: string[];
  events?: string[];
  /** EP.2's 목표 line, only the step the run is on (20271217100000_puzzle_crime_goal_line.sql): its text and the ids
   *  that finish it; a smaller second line. Absent for an episode without goals. */
  goal?: { text: string; done: string[] };
  goal_sub?: { text: string };
  /** EP.2: whether the 신고 is open yet (20271217300000_puzzle_crime_report_gate.sql). It opens once the episode's
   *  evidence has pointed at someone; absent for EP.1 (always open). */
  report_open?: boolean;
  /** EP.2 (20271219800000_puzzle_crime_lies_left.sql): per person, the lines said so far that are still standing and
   *  can be turned; and, on a statement step of the 목표, the fewest lines still to turn to finish it. */
  lies?: Record<string, number>;
  flips?: number;
  /** EP.2 (20271219900000_puzzle_crime_line_picks.sql): per turnable line still standing, five held cards to choose
   *  from, a right one among them ([] while the player holds none that turns it). */
  picks?: Record<string, string[]>;
  /** EP.2's 관계도: the lines this run has met (20271216700000_puzzle_crime_starbox_map.sql). */
  links?: CaseLink[];
  finished: boolean;
  result: MsResult | null;
};
export type TryResult = { ok: boolean; error?: string; again?: boolean; reveal?: Reveal; tokens: number; penalty_ms: number; wrongs?: Partial<Record<LockId, number>>;
  /** EP.2's star box: how close a wrong word was (%), its rank among the near ones, whether the chairman crossed it out. */
  score?: WordScore;
  /** Someone's word on this wrong code (EP.3's sheets), told only once the code is marked wrong. */
  react?: { who: CharId; text: string } };
export type WordScore = { p: number; r?: number; x?: boolean };
export type HintResult = { ok: boolean; error?: 'run' | 'target' | 'order' | 'tokens' | 'signin' | 'funds' | 'done'; texts?: string[]; tokens: number; pieces?: number | null };
export type RankRow = { rank: number; nickname: string; avatar_url: string | null; score: number; time_ms: number; ending: string; is_me: boolean; grade?: Grade | null };
/** 추리 랭킹 (ms_true_ranking): TRUE END runs by grade. 'first' = members' 1st finished run (the ranked one), 'second' = their best TRUE END
 * among later runs. finished_at in ms; first_play = the 'first' board. */
export type TrueBoard = 'first' | 'second';
export type TrueRankRow = { rank: number; nickname: string; stone: string | null; grade: Grade; time_ms: number; hints: number; peeks: number; wrongs: number; finished_at: number; first_play: boolean; is_me: boolean;
  /** The member's run number (1 = 첫 플레이) and the replay time penalty already in time_ms (3회차 +3분, then +2분 a run). */
  run_no?: number; penalty_ms?: number };

/** 퍼즐 크라임 is supporters-first until the owner opens it: may this player start a run? Null when it cannot be asked. */
export async function puzzleCrimeOpen(): Promise<boolean | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('puzzle_crime_open');
  return error ? null : data === true;
}

/** May this player start a run of this episode? Each new episode has its own door (ms_episode_cfg: off → early access →
 *  the series door), 20271216400000_puzzle_crime_episode_gate.sql. Null when it cannot be asked (an older server too). */
export async function episodeOpen(episode: string): Promise<boolean | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('ms_episode_open', { p_episode: episode });
  return error ? null : data === true;
}

/** Is the caller the maker, looking at an episode still in draft (its door 'off')? Only then does a draft show anywhere
 *  (20271224100000_puzzle_crime_ep3_draft.sql). False when it cannot be asked: a missing function hides the draft. */
export async function episodeMaker(episode: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('ms_episode_maker', { p_episode: episode });
  return !error && data === true;
}

/** May this episode be played in this language? Its words live on the server (ms_l10n*, 20280101002000_puzzle_crime_l10n.sql);
 *  until they are all there the game opens in Korean. False when it cannot be asked. */
export async function episodeLangReady(episode: string, lang: string): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase) return false;
  for (let i = 0; i < 2; i++) { // one more try: a dropped request should not open an English player's game in Korean
    const { data, error } = await supabase.rpc('ms_lang_ready', { p_episode: episode, p_lang: lang });
    if (!error) return data === true;
  }
  return false;
}

/** The calls that carry the episode's words. In another language they go through ms_in_lang, which runs the very same
 *  call and gives its strings back in that language (and takes a typed word in it). The rest carry ids and numbers. */
const WORDED = new Set(['ms_start', 'ms_state', 'ms_try', 'ms_present', 'ms_combine', 'ms_event', 'ms_hint', 'ms_report2', 'ms_skip', 'ms_redo', 'ms_records']);

async function call<T>(name: string, args: Record<string, unknown>, lang: string = crimeLang()): Promise<{ data: T | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  const worded = lang !== 'ko' && WORDED.has(name);
  let { data, error } = await (worded ? supabase.rpc('ms_in_lang', { p_lang: lang, p_fn: name, p_args: args }) : supabase.rpc(name, args));
  if (worded && error?.code === 'PGRST202') ({ data, error } = await supabase.rpc(name, args)); // a server without ms_in_lang yet
  if (error) return { data: null, error: error.message };
  const d = data as { error?: string } | null;
  if (d && typeof d === 'object' && !Array.isArray(d) && typeof d.error === 'string' && !('ok' in d)) return { data: null, error: d.error };
  return { data: data as T, error: null };
}

export const msStart = (episode: string, fresh: boolean) => call<MsState>('ms_start', { p_episode: episode, p_fresh: fresh });
export const msState = (run: string) => call<MsState>('ms_state', { p_run: run });
export const msPing = (run: string) => call<{ active_ms: number; penalty_ms: number }>('ms_ping', { p_run: run });
export const msTry = (run: string, lock: LockId, code: string) => call<TryResult>('ms_try', { p_run: run, p_lock: lock, p_code: code });
/** EP.3: two held cards put together (20271227200000_puzzle_crime_pairs.sql). A miss says only miss: true. */
export const msPair = (run: string, a: string, b: string) => call<TryResult & { lock?: string; miss?: boolean }>('ms_pair', { p_run: run, p_a: a, p_b: b });
/** A picture the server keeps for a card (20271216800000_puzzle_crime_card_art.sql): sent once the run holds the card. */
export const msArt = (run: string, card: string) => call<{ ok: boolean; mime?: string; data?: string; error?: string }>('ms_art', { p_run: run, p_card: card });
/** 신고: per field, the held cards that field offers (20271216900000_puzzle_crime_report_picks_skip.sql). ok false (an
 *  older server, an episode without picks): the screen offers every card, as before. */
export const msPicks = (run: string) => call<{ ok: boolean; picks?: Partial<Record<ReportField, string[]>> }>('ms_picks', { p_run: run });
/** 증거 수사 건너뛰기, a member's replay only (same migration). dry: only ask whether it is open, nothing changes. */
export type SkipResult = { ok: boolean; error?: string; again?: boolean; skipped?: boolean; state?: MsState };
export const msSkip = (run: string, dry = false) => call<SkipResult>('ms_skip', { p_run: run, p_dry: dry });
/** 수사만 다시 (same migration): a member's finished run short of the TRUE END goes on as a new run that keeps every
 *  lock, card, deduction, statement, hint and minute, plus 5 minutes, and starts at the investigation again. */
export const msRedo = (run: string) => call<SkipResult>('ms_redo', { p_run: run });
export const msFound = (run: string, clue: string) => call<{ ok: boolean; again?: boolean; tokens: number }>('ms_found', { p_run: run, p_clue: clue });
export const msHint = (run: string, target: HintTarget, tier: number, pay: 'token' | 'piece') => call<HintResult>('ms_hint', { p_run: run, p_target: target, p_tier: tier, p_pay: pay });
export type Evidence = { nature?: string[]; culprit?: string; motive?: string; place?: string; drawer?: string };
export type ReportAnswers = { nature: Nature; culprit?: string; motive?: string; place?: string; drawer?: string };
export const msReport = (run: string, a: ReportAnswers, evidence: Evidence) =>
  call<MsResult>('ms_report', { p_run: run, p_nature: a.nature, p_culprit: a.culprit ?? null, p_motive: a.motive ?? null, p_place: a.place ?? null, p_drawer: a.drawer ?? null, p_evidence: evidence });
export type CombineResult = { ok: boolean; error?: string; again?: boolean; card?: Clue; penalty_ms?: number };
export const msCombine = (run: string, a: string, b: string) => call<CombineResult>('ms_combine', { p_run: run, p_a: a, p_b: b });
/** 진술: present a held card against a statement line. ok → the reaction (and maybe a card); wrong → a brush-off, +10 s. */
export type PresentResult = { ok: boolean; error?: string; again?: boolean; react?: import('./types').Reaction; gives?: Clue | null; brush?: string; penalty_ms?: number; /** EP.3: no penalty, a soft word instead of the brush-off */ soft?: 'firm' | 'miss' };
export const msPresent = (run: string, line: string, card: string) => call<PresentResult>('ms_present', { p_run: run, p_line: line, p_card: card });
/** The culprit's move: take its card. late = after the countdown ran out (+30 s). */
export type EventResult = { ok: boolean; error?: string; again?: boolean; card?: Clue; penalty_ms?: number };
export const msEvent = (run: string, event: string, late: boolean) => call<EventResult>('ms_event', { p_run: run, p_event: event, p_late: late });
/** 타임라인: uncover a deduction's conclusion for one 돋보기 (1 피스 when out). clue null only reads what is uncovered. */
export type PeekResult = { ok: boolean; error?: 'run' | 'done' | 'card' | 'tokens' | 'signin' | 'funds'; peeks: string[]; tokens: number; pieces?: number | null };
export const msPeek = (run: string, clue: string | null, pay: 'token' | 'piece' = 'token') => call<PeekResult>('ms_peek', { p_run: run, p_clue: clue, p_pay: pay });
/** The 신고 of a later episode (EP.2): answers and evidence per field; the server judges them by rules (ms_report2). */
export const msReport2 = (run: string, answers: Record<string, string>, evidence: Record<string, string[]>) =>
  call<MsResult>('ms_report2', { p_run: run, p_answers: answers, p_evidence: evidence });
export const msRanking = (episode: string, limit = 20) => call<RankRow[]>('ms_ranking', { p_episode: episode, p_limit: limit });
export const msTrueRanking = (episode: string, limit = 50, board: TrueBoard = 'first') => call<TrueRankRow[]>('ms_true_ranking', { p_episode: episode, p_limit: limit, p_board: board });
/** lang: the page's language (the records are also shown outside the game). */
export const msRecords = (episode: string, lang?: string) => call<MsRecords>('ms_records', { p_episode: episode }, lang);
/** The server's stand-in for a member without a nickname, in the page's language. */
export const nickIn = (nickname: string, locale: string) => (locale === 'en' && nickname === '탐정' ? 'Detective' : nickname);

// ── Local save ───────────────────────────────────────────────────────────────────────────────────────────────────

export type LocalSave = {
  v: 1;
  run: string | null;
  /** Clue cards collected (shown in the notebook), in order found. */
  clues: string[];
  /** Cards not opened in the notebook yet (the red dot). */
  fresh: string[];
  /** Pins on the suspect board: clue → suspect. */
  pins: Record<string, CharId>;
  /** Study spots looked at (unvisited ones glow after a while). */
  seen: string[];
  /** Intro letter read. */
  letter: boolean;
  /** Tutorial bubbles already shown. */
  tips: string[];
  /** Where the player was (서재 · 휴대폰 · 사건 노트), so a reload lands there again. */
  tab?: 'study' | 'phone' | 'notebook';
  /** The report's picks (and the evidence attached) while the player is still choosing. */
  draft?: Partial<ReportAnswers> & { evidence?: Evidence };
  /** Statement lines the player has seen on a 진술 screen (new ones get a badge on the suspect board). */
  heard?: string[];
  /** EP.1: this run used 증거 수사 건너뛰기 (the result says why its grade stops at B). */
  skipped?: boolean;
  // ── EP.2's evidence box ──
  /** ★ 핵심 cards. */
  stars?: string[];
  /** Card pairs already tried in the combine slots ("a+b", sorted). */
  tried?: string[];
  /** The act each card was collected in (막별 view). */
  acts?: Record<string, number>;
  /** The report's picks while the player is still choosing (field → option, field → cards). */
  draft2?: { answers: Record<string, string>; evidence: Record<string, string[]> };
  // ── EP.3's own sheet ──
  /** The suspect board as the PLAYER filled it: person → column → their mark. The game never writes here; every
   *  mark is a tap of theirs, and the judging only reads what they file on the warrant. */
  board?: Record<string, Record<string, 'o' | 'x'>>;
  /** The badges the player lit beside a face (same rule: theirs, not the game's). */
  badges?: Record<string, string[]>;
  /** The opening briefing has been read once. */
  brief?: boolean;
  /** EP.2: a timed absence (WatchShow.away) — the move that began it → the run clock (active + penalty ms) when it
   *  began, and whether its goal (the return move's `until`) was met before the time ran out. */
  away?: Record<string, { at: number; ok?: boolean }>;
};

/** One save per episode (EP.1's key is the one it always had). */
export const saveKey = (episode = 'ep1') => `puzzlthink:missing-study:${episode}`;
export const emptySave = (): LocalSave => ({ v: 1, run: null, clues: [], fresh: [], pins: {}, seen: [], letter: false, tips: [] });
export function loadSave(episode = 'ep1'): LocalSave {
  try {
    const raw = localStorage.getItem(saveKey(episode));
    if (!raw) return emptySave();
    const s = JSON.parse(raw) as LocalSave;
    return s && s.v === 1 ? { ...emptySave(), ...s } : emptySave();
  } catch { return emptySave(); }
}
export function writeSave(s: LocalSave, episode = 'ep1') {
  try { localStorage.setItem(saveKey(episode), JSON.stringify(s)); } catch { /* storage full or blocked: play goes on */ }
}

export const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
};
