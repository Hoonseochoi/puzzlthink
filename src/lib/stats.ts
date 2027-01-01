// Player records stored in Supabase (only for signed-in players) plus an anonymous play counter. All calls fail quietly.
import { walletChanged } from './pieceWallet';
import { getSupabase } from './supabase';
import { setMatchResult } from './matchStore';
import { noteRoomResult } from './roomNext';
import { announceGameFinished } from './gameFinished';
import { countPieces, pieceFor, setGuestPiece } from './guestPiece';
import { HARD_CLEAR_EVENT, type HardClearDetail, isHardClear } from './hardClear';
import { HELL_CLEAR_EVENT, type HellClearDetail, isHellClear } from './hell';
import type { MatchMoves } from './replay/encode';

export type GameId = 'puzzle_stage' | 'ox_quiz' | 'puzzle_half' | 'paint_it' | 'ice_delivery' | 'puzzle_cube' | 'puzzle_snug' | 'parking' | 'three_doors' | 'fog_slither' | 'mystery_sign' | 'choice_holdem' | 'hidden_word_liar' | 'proposition_go' | 'sniper_holdem' | 'hidden_word' | 'hidden_word_plus' | 'equation_signal' | 'equation_tower' | 'gradation' | 'card_janggi' | 'color_link_duel' | 'hit_stay' | 'time_auction' | 'mine_oblivion' | 'three_story_omok' | 'gold_silver_bronze' | 'point_omok' | 'merge2048' | 'magicswap' | 'blockstack' | 'blockglass' | 'four_three' | 'binairo' | 'onestroke' | 'colorlink' | 'starbattle' | 'nurikabe' | 'hitori' | 'kenken' | 'hexslither' | 'lightup' | 'kakuro' | 'masyu' | 'nonogram' | 'two_sided_poker' | 'monorail' | 'flip_omok' | 'nine_mens_morris' | 'wallgo2' | 'slitherlink' | 'gyulhap' | 'indian_poker' | 'wallgo' | 'janggi' | 'heavy13' | 'sudoku' | 'russian_roulette' | 'russian_janggi' | 'blind_gomoku' | 'laser_janggi' | 'nemo_count' | 'black_white' | 'black_white_2' | 'piggy_bank' | 'hexagon';
/** Wins needed before a player can appear in the Hall of Fame (same number as the SQL function). */
export const HALL_MIN_WINS = 1;
export const HALL_RANK_EVENT = 'puzzlthink:hall-rank';
export type HallRankDetail = { game: GameId; rank: number; delayMs: number };
export type GameMode = 'ai' | 'friend' | 'solo';
export type GameResult = 'win' | 'loss' | 'draw';
export type ResultRow = { game: GameId; mode: GameMode; result: GameResult; detail: Record<string, unknown>; played_at: string };
export type Profile = { nickname: string | null; full_name: string | null; avatar_url: string | null; show_in_hall: boolean; created_at: string; last_seen_at: string | null; total_seconds: number };
export type HallEntry = { game: GameId; rank: number; nickname: string; avatar_url: string | null; wins: number; games: number; prev_rank?: number | null };

const reported = new Set<string>();

/** AI/solo games opened beside a public waiting room are practice only, never part of records. */
function isOpenRoomPractice() {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('open') && window.location.hash === '#play';
}

// Signed-in players met in the current friend/open room (their account ids). Friend results carry them
// as `detail.vs`, so a player can later see their record against each opponent.
let roomOpponents: { uid: string; name: string }[] = [];
export function setRoomOpponents(list: { uid: string; name: string }[]) {
  roomOpponents = [...new Map(list.map((o) => [o.uid, o])).values()].slice(0, 8);
}
// Whether the current room was opened publicly (open match): its results count for the open ranking.
let roomOpen = false;
export function setRoomOpen(open: boolean) { roomOpen = open; }

export const OPEN_RESULT_EVENT = 'puzzlthink:open-result';
export type RankRow = { rank: number | null; nickname?: string | null; wins: number; losses: number; draws: number; is_me: boolean };
export type OpenResultDetail = {
  game: GameId; result: GameResult; open: boolean;
  revenge: { status: 'success' | 'fail'; names: string[] } | null;
  before: number | null; after: number | null; near: RankRow[];
};
const PENDING_KEY = 'puzzlthink_pending_game';
type Pending = { key: string; game: GameId; mode: GameMode; result: GameResult; detail: Record<string, unknown>; ticket?: string | null; moves?: MatchMoves | null };
type Supabase = NonNullable<ReturnType<typeof getSupabase>>;

/*
 * Result tickets. The server saves a result only with a ticket it issued for that game (report_game_result,
 * supabase/migrations/20271212000000_result_tickets.sql): one ticket per result, old enough for the game.
 * A ticket is armed when a game page opens (ResultTickets in the layout) and again right after each result,
 * so it is always older than the game it ends up on. A run that outlives the page (2048's 챌린지 도전) starts its
 * own with startGame and keeps it with the saved run. Signed out, a ticket is tied to this browser's key, so a game
 * finished signed out can still be saved after signing in.
 */
const CLIENT_KEY = 'puzzlthink_client_key';
/** This browser's random key (signed-out tickets and 히든 워드 games started signed out). */
export function clientKey(): string {
  try {
    let key = localStorage.getItem(CLIENT_KEY);
    if (!key || !/^[0-9a-f-]{36}$/.test(key)) { key = crypto.randomUUID(); localStorage.setItem(CLIENT_KEY, key); }
    return key;
  } catch { return crypto.randomUUID(); }
}
const tickets = new Map<GameId, Promise<string | null>>();
async function issueTicket(game: GameId, mode: GameMode | null = null, level: string | null = null): Promise<string | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('start_game_ticket', { p_game: game, p_mode: mode, p_level: level, p_key: clientKey() });
    return error || typeof data !== 'string' ? null : data;
  } catch { return null; }
}
/** Holds a ticket for this game unless one is held already (the game page opened). */
export function armGame(game: GameId) {
  if (!tickets.has(game)) tickets.set(game, issueTicket(game));
}
/** A run or match starts now: a ticket bound to it (mode, and level if given). Resolves to its id (to keep with a saved run). */
export function startGame(game: GameId, mode: GameMode, level: string | null = null): Promise<string | null> {
  const ticket = issueTicket(game, mode, level);
  tickets.set(game, ticket);
  return ticket;
}
/** Continues a saved run with the ticket it started with. */
export function resumeGame(game: GameId, ticket: string) {
  tickets.set(game, Promise.resolve(ticket));
}
/** Takes this game's ticket for a result and arms the next one at once (the next game starts after this moment). */
async function takeTicket(game: GameId): Promise<string | null> {
  const held = tickets.get(game);
  tickets.set(game, issueTicket(game));
  return held ? await held : null;
}

/** This player's Hall of Fame rank (1–3) in one game, or null. Null too if the server function is missing. */
async function myHallRank(supabase: Supabase, game: GameId): Promise<number | null> {
  const { data, error } = await supabase.rpc('my_hall_rank', { p_game: game });
  return error || typeof data !== 'number' ? null : data;
}

/** Sends one result with its ticket. The saved result's id, or null if the server refused it (e.g. a ticket from before the page was reloaded). */
async function saveResult(supabase: Supabase, userId: string, ticket: string | null, game: GameId, mode: GameMode, result: GameResult, detail: Record<string, unknown>): Promise<string | null> {
  if (ticket) {
    const { data, error } = await supabase.rpc('report_game_result', { p_ticket: ticket, p_game: game, p_mode: mode, p_result: result, p_detail: detail, p_key: clientKey() });
    // PGRST202: the server is older than this page (report_game_result not there yet): fall through to the old insert.
    if (!error) return (data as { ok?: boolean } | null)?.ok ? ticket : null; // a result is saved under its ticket's id
    if (error.code !== 'PGRST202') return null;
  }
  const id = crypto.randomUUID();
  const { error } = await supabase.from('game_results').insert({ id, user_id: userId, game, mode, result, detail });
  return error ? null : id;
}

/** Saves one result. A win that counts for the Hall of Fame and lifts the player into (or up) the top 3 fires HALL_RANK_EVENT. */
async function insertResult(supabase: Supabase, userId: string, ticket: string | null, game: GameId, mode: GameMode, result: GameResult, detail: Record<string, unknown>, delayMs = 900, moves: MatchMoves | null = null) {
  const counts = result === 'win' && (mode === 'ai' || (game === 'sudoku' && mode === 'solo'));
  const before = counts ? await myHallRank(supabase, game) : null;
  const id = await saveResult(supabase, userId, ticket, game, mode, result, detail);
  if (!id) return false;
  // The moves, for this player's own 복기 in 기록실. On their own call: whatever happens to it, the result stands.
  if (moves) supabase.rpc('my_match_save', { p_result: id, p_game: game, p_moves: moves }).then(() => {}, () => {});
  // A friend or open-match win may have earned the 친구 대전 / 오픈 대전 icon (given by a trigger): let IconUnlock look.
  if (mode === 'friend' && result === 'win') window.dispatchEvent(new CustomEvent('puzzlthink:icons-check', { detail: { delayMs: delayMs + 2500 } }));
  // First hard clear in this game: a numbered certificate ("N번째 클리어").
  if (isHardClear(game, mode, result, detail)) {
    supabase.rpc('claim_hard_clear', { p_game: game }).then(({ data }) => {
      const row = Array.isArray(data) ? (data[0] as { id: string; clear_no: number; is_new: boolean } | undefined) : undefined;
      if (row?.is_new) window.dispatchEvent(new CustomEvent<HardClearDetail>(HARD_CLEAR_EVENT, { detail: { game, id: row.id, no: row.clear_no, delayMs: delayMs + 300 } }));
    });
  }
  // First hell clear in this game: a numbered 매우 어려움 certificate (its own numbering).
  if (isHellClear(game, mode, result, detail)) {
    supabase.rpc('claim_hell_clear', { p_game: game }).then(({ data }) => {
      const row = Array.isArray(data) ? (data[0] as { id: string; clear_no: number; is_new: boolean } | undefined) : undefined;
      if (row?.is_new) window.dispatchEvent(new CustomEvent<HellClearDetail>(HELL_CLEAR_EVENT, { detail: { game, id: row.id, no: row.clear_no, delayMs: delayMs + 300 } }));
    });
  }
  if (counts) {
    const after = await myHallRank(supabase, game);
    if (after !== null && (before === null || after < before)) {
      window.dispatchEvent(new CustomEvent<HallRankDetail>(HALL_RANK_EVENT, { detail: { game, rank: after, delayMs } }));
    }
  }
  return true;
}

/**
 * Records one finished game. `key` prevents double reports of the same game in this tab.
 * Signed out: the game is kept as "pending" (latest one only) so signing in from the result screen still saves it.
 * `moves`: the game's moves for 복기 (src/lib/replay/encode.ts), kept beside the result and never part of it.
 */
export async function reportGame(key: string, game: GameId, mode: GameMode, result: GameResult, detail: Record<string, unknown> = {}, opts: { revealDelayMs?: number; moves?: MatchMoves | null } = {}) {
  if (isOpenRoomPractice()) return;
  if (reported.has(key)) return;
  // 복기 (`detail.replay`) is kept only for a human win against the 매우 어려움 AI; every other result drops it.
  // (3층 오목 had that level before it joined the black-piece contest on 12/31, when isHellClear takes over.)
  const tsoHellWin = game === 'three_story_omok' && mode === 'ai' && result === 'win' && detail.level === 'hell';
  if ('replay' in detail && !tsoHellWin && !isHellClear(game, mode, result, detail)) { const { replay: _drop, ...rest } = detail; void _drop; detail = rest; }
  reported.add(key);
  if (mode === 'friend') { setMatchResult(result); noteRoomResult(result); }
  // The "add to home screen" card listens for this and comes up once the result has landed (any result).
  announceGameFinished(result, opts.revealDelayMs);
  const opponents = mode === 'friend' ? roomOpponents : [];
  const open = mode === 'friend' && roomOpen;
  if (opponents.length) detail = { ...detail, vs: opponents.map((o) => o.uid) };
  if (open) detail = { ...detail, open: true };
  const supabase = getSupabase();
  if (!supabase) return;
  const ticket = takeTicket(game);
  // Play counter for every finished game, signed in or not (no personal data).
  supabase.rpc('count_play', { p_game: game, p_mode: mode }).then(() => {});
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  const piece = user ? null : pieceFor(game, mode, result, detail);
  setGuestPiece(piece && { game, kind: piece, state: 'offer' });
  if (!user) {
    // Signed out: show the certificate teaser now; signing in from it saves this game and gives the number.
    if (isHardClear(game, mode, result, detail)) window.dispatchEvent(new CustomEvent<HardClearDetail>(HARD_CLEAR_EVENT, { detail: { game, delayMs: (opts.revealDelayMs ?? 900) + 300 } }));
    if (isHellClear(game, mode, result, detail)) window.dispatchEvent(new CustomEvent<HellClearDetail>(HELL_CLEAR_EVENT, { detail: { game, delayMs: (opts.revealDelayMs ?? 900) + 300 } }));
    const pending: Pending = { key, game, mode, result, detail, ticket: await ticket, moves: opts.moves ?? null };
    try { sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending)); } catch { /* storage optional */ }
    return;
  }
  if (!opponents.length && !open) { await insertResult(supabase, user.id, await ticket, game, mode, result, detail, opts.revealDelayMs, opts.moves); return; }

  // Versus games: note revenge matches and the open-ranking place before saving, then compare after.
  const [lastResults, before] = await Promise.all([
    Promise.all(opponents.map((o) => lastResultAgainst(o.uid))),
    open ? myOpenPlace(game) : Promise.resolve(null),
  ]);
  const owed = opponents.filter((_, i) => lastResults[i] === 'loss'); // the last game against them was a loss
  const saved = await insertResult(supabase, user.id, await ticket, game, mode, result, detail, opts.revealDelayMs, opts.moves);
  if (!saved) return;
  const after = open ? await myOpenPlace(game) : null;
  const revenge = owed.length && result !== 'draw' ? { status: result === 'win' ? 'success' as const : 'fail' as const, names: owed.map((o) => o.name) } : null;
  if (!revenge && !open) return;
  window.dispatchEvent(new CustomEvent<OpenResultDetail>(OPEN_RESULT_EVENT, { detail: {
    game, result, open, revenge, before: before?.rank ?? null, after: after?.rank ?? null, near: after?.near ?? [],
  } }));
}

/** My last result against one player (from my own results that list them in `vs`). */
export async function lastResultAgainst(uid: string): Promise<GameResult | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.from('game_results').select('result').eq('mode', 'friend').contains('detail', { vs: [uid] }).order('played_at', { ascending: false }).limit(1);
  return (data?.[0] as { result: GameResult } | undefined)?.result ?? null;
}

/** My open-ranking place in one game and the players around me (names hidden). */
export async function myOpenPlace(game: GameId): Promise<{ rank: number | null; near: RankRow[] } | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('open_ranking_me', { p_game: game });
  if (error || !Array.isArray(data)) return null;
  const near = data as RankRow[];
  return { rank: near.find((row) => row.is_me)?.rank ?? null, near };
}

export type TopRow = { rank: number; nickname: string | null; avatar_url: string | null; wins: number; losses: number; draws: number; prev_rank?: number | null };
export async function fetchOpenTop(game: GameId, limit = 5): Promise<TopRow[] | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('open_ranking_top', { p_game: game, p_limit: limit });
  return error || !Array.isArray(data) ? null : (data as TopRow[]);
}

/** Saves the game finished while signed out, once the player signs in. Returns true if one was saved. */
export async function flushPendingGame(): Promise<boolean> {
  let pending: Pending | null = null;
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    sessionStorage.removeItem(PENDING_KEY);
    pending = raw ? JSON.parse(raw) : null;
  } catch { return false; }
  if (!pending) return false;
  const supabase = getSupabase();
  const { data } = (await supabase?.auth.getSession()) ?? { data: null };
  const user = data?.session?.user;
  if (!supabase || !user) return false;
  const { game, mode, result, detail } = pending;
  const kind = pieceFor(game, mode, result, detail);
  if (kind) setGuestPiece({ game, kind, state: 'saving' });
  const before = kind ? await countPieces(supabase, kind, game) : null;
  const saved = await insertResult(supabase, user.id, pending.ticket ?? null, game, mode, result, detail, 300, pending.moves);
  if (kind) {
    // The game's cap for today may have been used up already (a member who had signed out).
    const after = saved ? await countPieces(supabase, kind, game) : null;
    setGuestPiece({ game, kind, state: !saved ? 'failed' : before !== null && after !== null && after <= before ? 'full' : 'got' });
    if (saved) walletChanged();
  }
  return saved;
}

/** Forgets the signed-out game (e.g. the player starts another one instead of signing in). */
export function clearPendingGame() {
  setGuestPiece(null);
  try { sessionStorage.removeItem(PENDING_KEY); } catch { /* storage optional */ }
}

export async function fetchMyRecords(): Promise<{ profile: Profile | null; results: ResultRow[]; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { profile: null, results: [], error: 'unconfigured' };
  const [{ data: profile, error: e1 }, { data: results, error: e2 }] = await Promise.all([
    supabase.from('profiles').select('nickname, full_name, avatar_url, show_in_hall, created_at, last_seen_at, total_seconds').maybeSingle(),
    supabase.from('game_results').select('game, mode, result, detail, played_at').order('played_at', { ascending: false }).limit(1000),
  ]);
  return { profile: (profile as Profile) ?? null, results: (results as ResultRow[]) ?? [], error: e1?.message || e2?.message || null };
}

export async function fetchHallOfFame(): Promise<{ entries: HallEntry[]; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { entries: [], error: 'unconfigured' };
  const { data, error } = await supabase.rpc('hall_of_fame', { p_limit: 3 });
  return { entries: (data as HallEntry[]) ?? [], error: error?.message ?? null };
}

/** Whether a nickname is free (true/false), or null if it could not be checked. */
export async function nicknameAvailable(name: string): Promise<boolean | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('nickname_available', { p_nickname: name.trim() });
  return error || typeof data !== 'boolean' ? null : data;
}
export const isNicknameTaken = (message: string | null | undefined) => !!message && message.includes('nickname_taken');
/** The nickname filter (the same filter as comments and reviews) refused it: supabase/migrations/20271128010000_nickname_filter.sql. */
export const isNicknameRefused = (message: string | null | undefined) => !!message && message.includes('nickname_not_allowed');
export const NICKNAME_REFUSED = { ko: '쓸 수 없는 말이 들어 있는 닉네임이에요.', en: 'That nickname contains words that are not allowed.' } as const;

export async function saveProfile(nickname: string, showInHall: boolean) {
  const { error } = await getSupabase()!.rpc('update_profile', { p_nickname: nickname, p_show_in_hall: showInHall });
  return error?.message ?? null;
}

export type Tally = { win: number; loss: number; draw: number };
const tally = (rows: { result: GameResult }[]): Tally => ({
  win: rows.filter((r) => r.result === 'win').length, loss: rows.filter((r) => r.result === 'loss').length, draw: rows.filter((r) => r.result === 'draw').length,
});

/** My record in one game against one signed-in player (from my own results that list them in `vs`). */
export async function fetchHeadToHead(game: GameId, opponentId: string): Promise<Tally | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.from('game_results').select('result').eq('game', game).eq('mode', 'friend').contains('detail', { vs: [opponentId] }).limit(1000);
  return error ? null : tally((data as { result: GameResult }[]) ?? []);
}

/** A signed-in player's overall record in one game (counts only; needs the player_record function). */
export async function fetchPlayerRecord(game: GameId, userId: string): Promise<Tally | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('player_record', { p_user: userId, p_game: game });
  const row = Array.isArray(data) ? data[0] : data;
  return error || !row ? null : { win: Number(row.wins) || 0, loss: Number(row.losses) || 0, draw: Number(row.draws) || 0 };
}

/** A player's record against other people across every game (friend and open rooms). */
export async function fetchVersusRecord(userId: string): Promise<Tally | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('versus_record', { p_user: userId });
  const row = Array.isArray(data) ? data[0] : data;
  return error || !row ? null : { win: Number(row.wins) || 0, loss: Number(row.losses) || 0, draw: Number(row.draws) || 0 };
}

/** My record against one player in any game (from my own results that list them in `vs`). */
export async function fetchHeadToHeadAll(opponentId: string): Promise<Tally | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.from('game_results').select('result').eq('mode', 'friend').contains('detail', { vs: [opponentId] }).limit(1000);
  return error ? null : tally((data as { result: GameResult }[]) ?? []);
}
