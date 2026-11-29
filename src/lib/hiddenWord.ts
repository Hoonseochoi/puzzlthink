// 히든 워드 AI match: the server (hw_* functions) runs the game, the browser only shows it.
import { getSupabase } from './supabase';
import { clientKey } from './stats';

export type HwHint = { w: string; s: number; stage: number; by: 'me' | 'ai' | 'reveal' };
export type HwGuess = { w: string[]; s: number[]; stage: number; by: 'me' | 'ai'; ok: boolean };
/** One turn: `set` = I hide a word and the AI guesses, `guess` = the AI hides one and I guess. */
export type HwTurn = {
  kind: 'set' | 'guess'; word?: string; stage: number; hints: HwHint[]; guesses: HwGuess[];
  chance: boolean; me: number; ai: number; solved?: number; round?: number;
};
export type HwCfg = { cut: number; stages: number; maxHints: number; setPoints: number[]; guessPoints: number[]; hintSecs: number; guessSecs: number };
export type HwPhase = 'envelope' | 'pick' | 'hint' | 'guess' | 'turnEnd' | 'over';
/** 기본 = the first 60-word pool; 확장 = the larger, harder pool. Each level has its own ranking. */
export type HwLevel = 'basic' | 'plus';
export const HW_LEVELS: HwLevel[] = ['basic', 'plus'];
export const isHwLevel = (value: unknown): value is HwLevel => value === 'basic' || value === 'plus';
export type HwView = {
  id: string; phase: HwPhase; hand: string[];
  /** Missing on a server from before levels: 기본. */
  level?: HwLevel; envelope?: number; first: 'set' | 'guess';
  round: number; turnNo: number; me: number; ai: number; t?: HwTurn; history: HwTurn[];
  deadline: number | null; now: number; cfg: HwCfg; recorded?: boolean;
  /** My 피스 left in the running 경쟁전 week (0 when signed out): a second answer costs one. */
  pieces?: number;
  /** 현자의 징표 among `pieces` (spent first). */
  tokens?: number;
  /** Why the last word was refused (nothing changed). */
  error?: 'invalid' | 'secret' | 'duplicate' | 'unknown' | 'missing' | 'unavailable' | 'nopiece' | 'login'; word?: string;
};
export type HwAction =
  | { t: 'envelope'; i: number } | { t: 'pick'; word: string } | { t: 'hint'; word: string }
  | { t: 'guess'; words: string[] } | { t: 'timeout' } | { t: 'next' };
/** Ranking score = `avg` (points per match) + `bonus` (0.3 per match, up to 20 matches). `rank` is null until HW_RANK_MIN finished matches. */
export type HwRankRow = { rank: number | null; nickname: string; avatar_url: string | null; points: number; games: number; best: number; wins: number; is_me: boolean; avg: number; bonus: number; score: number };
export const HW_RANK_MIN = 3;

export const HW_ENVELOPES = 6;
export const isHwWord = (word: string) => /^[가-힣]{1,8}$/.test(word);
export const hwClean = (word: string) => word.trim().normalize('NFC');

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    let { data, error } = await supabase.rpc(name, args);
    // A server from before game keys (PGRST202: no such signature): the same call without the key.
    if (error?.code === 'PGRST202' && 'p_key' in args) { const { p_key: _key, ...rest } = args; void _key; ({ data, error } = await supabase.rpc(name, rest)); }
    return error ? null : (data as T);
  } catch { return null; }
}

// A match started signed out stays with this browser: its key (clientKey) goes with every call.
export const hwStart = (level: HwLevel = 'basic') => rpc<HwView>('hw_start', level === 'basic' ? { p_key: clientKey() } : { p_level: level, p_key: clientKey() });
export const hwState = (game: string) => rpc<HwView | null>('hw_state', { p_game: game, p_key: clientKey() });
export const hwAct = (game: string, action: HwAction) => rpc<HwView>('hw_act', { p_game: game, p_action: action, p_key: clientKey() });
export const hwRanking = (limit = 20, level: HwLevel = 'basic') => rpc<HwRankRow[]>('hw_ranking', level === 'basic' ? { p_limit: limit } : { p_limit: limit, p_level: level });

/** Everything shown on the clue board, in the order it happened: each stage's hints, then its answer. */
export type HwEntry = { key: string; stage: number } & ({ hint: HwHint } | { guess: HwGuess });
export function hwTimeline(turn: HwTurn | undefined, stages: number): HwEntry[] {
  if (!turn) return [];
  const out: HwEntry[] = [];
  for (let stage = 1; stage <= stages; stage++) {
    turn.hints.forEach((hint, i) => { if (hint.stage === stage) out.push({ key: `h${i}`, stage, hint }); });
    turn.guesses.forEach((guess, i) => { if (guess.stage === stage) out.push({ key: `g${i}`, stage, guess }); });
  }
  return out;
}

/** Colour of a similarity number: cold when far, hot at the cut. */
export function hwHeat(score: number, cut = 95): string {
  if (score >= cut) return '#ff5d73';
  if (score >= 90) return '#ffc857';
  if (score >= 80) return '#a8ef70';
  if (score >= 60) return '#3fd0c9';
  if (score >= 40) return '#5aa9e6';
  return '#6b7388';
}
