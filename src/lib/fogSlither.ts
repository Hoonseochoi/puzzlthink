// 안개 슬리더 (Fog Slither): the calls to the server, which alone holds the board (fog_* in
// supabase/migrations/20271226100000_fog_slither.sql). The browser never gets a hidden number or the answer: it sends
// each settled edge and gets back whether it was right and which cells came out of the fog.
//
// Board strings from the server: `shown` per cell ('?' fog, '.' blank, '0'–'3'), `known` per edge ('.' open, '0' no line,
// '1' line). Edges are numbered as src/lib/slitherlink.ts geometry() (horizontals row by row, then verticals).
import { keepaliveRpc } from './keepaliveRpc';
import { STEAL_LIST_SIZE } from './myMaps';
import { geometry, type Geometry } from './slitherlink';
import { getSupabase } from './supabase';

export const FOG_SIZES = [5, 7, 10] as const;
export type FogSize = (typeof FOG_SIZES)[number];
/** Map sizes (all 'normal'): each has its own new maps, steal list and ranking (20280101007800_fog_map_sizes.sql). */
export const FOG_MAP_SIZES = [8, 9, 10] as const;
export type FogMapSize = (typeof FOG_MAP_SIZES)[number];
/** Which ranking: 0 is the overall one (maps held on every size together), the game's main one (20280101014000_fog_total_ranking.sql). */
export type FogRankBoard = 0 | FogMapSize;
export const FOG_RANK_BOARDS: readonly FogRankBoard[] = [0, ...FOG_MAP_SIZES];
export const fogMapSize = (n: unknown): FogMapSize => FOG_MAP_SIZES.find((s) => s === Number(n)) ?? 8;
/** Score penalties: per mistake and per 새벽바람. */
export const FOG_MISTAKE_MS = 30_000;
export const FOG_HINT_MS = 20_000;

/** What a finished map run did: won = the map is the player's now (claimed or taken). */
export type FogOutcome = { won: boolean; rival: string | null; rank: number | null; maps: number; total: number | null; holder: string | null; holderMs: number | null };
/** A 대항전 run on a fog board (20271226200000_rw_fog_season.sql): its cell, and how it was left. */
export type FogRegionInfo = { season: number; idx: number; retry: boolean; flag: string | null; awayMs: number };
export type FogView = {
  id: string; mode: 'map' | 'practice' | 'region'; kind: 'new' | 'beat' | null; map: string | null; n: number; level: 'easy' | 'normal' | 'hard';
  limitMs: number | null; holder: string | null;
  shown: string; known: string; lives: number; maxLives: number; mistakes: number; hints: number; maxHints: number;
  startedAt: number; now: number; over: boolean; result: 'clear' | 'fail' | null; ended: 'clear' | 'lamps' | 'slow' | 'giveup' | 'left' | 'away' | null;
  ms: number; scoreMs: number | null; outcome: FogOutcome | null; region?: FogRegionInfo | null;
  member: boolean; answer: string | null; scars: number[];
};
/** One move's outcome: [edge, 1 right | 0 wrong | -1 already settled, the edge's real value]. */
export type FogResult = [number, 1 | 0 | -1, 0 | 1];
export type FogReveal = [number, string];
export type FogMoveReply = { results: FogResult[]; reveal: FogReveal[]; view: FogView };
/** `map`: the holder's map to go for (a size's ranking). `n8`–`n10`: how many of each size (the overall one). */
export type FogRankRow = { rank: number; nickname: string; maps: number; best_ms: number; is_me: boolean; prev_rank: number | null; map?: string | null; map_ms?: number | null; tried?: boolean; n8?: number; n9?: number; n10?: number };
export type FogMapRow = { id: string; holder: string; holder_ms: number; first_name: string; attempts: number; takeovers: number; published_at: string; tried: boolean; mine: boolean; /** Board size (the my-maps list leaves it out). */ n?: number };
export type FogHistoryRow = { nth: number; kind: 'new' | 'beat'; nickname: string; ms: number; at: string; is_me: boolean; took: boolean };
export type FogMe = { rank: number; maps: number; total: number };

type Rpc<T> = { data: T | null; error: string | null };
async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<Rpc<T>> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  try {
    const { data, error } = await supabase.rpc(name, args);
    return error ? { data: null, error: error.message } : { data: data as T, error: null };
  } catch { return { data: null, error: 'network' }; }
}

const KEY_KEY = 'puzzlthink_fog_key';
const RUN_KEY = 'puzzlthink_fog_practice_run';
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key: string, value: string | null) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* optional */ } };

/** This browser's key: a signed-out player acts on their practice run with it. */
function browserKey() {
  let key = read(KEY_KEY);
  if (!key || !/^[0-9a-f-]{36}$/.test(key)) { key = crypto.randomUUID(); write(KEY_KEY, key); }
  return key;
}
/** The practice run this browser left open (to carry on after a reload). */
export const savedPracticeRun = () => read(RUN_KEY);
export const forgetPracticeRun = () => write(RUN_KEY, null);
const keepPractice = (v: FogView) => { if (v.mode === 'practice') write(RUN_KEY, v.over ? null : v.id); };
// `keep` false: a run that is not this browser's practice (a 퍼즐의 탑 floor's run is a practice run the server started)
// is never offered to carry on from the practice picker.

const done = <T,>(res: Rpc<T>): T | { error: string } => (res.error || !res.data ? { error: res.error ?? 'network' } : res.data);

export async function fogMapNew(n: FogMapSize) { return done(await rpc<FogView>('fog_map_new', { p_n: n })); }
export async function fogMapBeat(map: string) { return done(await rpc<FogView>('fog_map_beat', { p_map: map })); }
/** The member's open map run, or null. */
export async function fogCurrent() { const res = await rpc<FogView | null>('fog_current'); return res.error ? { error: res.error } : { run: res.data }; }
export async function fogPracticeStart(n: FogSize) {
  const res = done(await rpc<FogView>('fog_practice_start', { p_n: n, p_key: browserKey() }));
  if (!('error' in res)) keepPractice(res);
  return res;
}
export async function fogView(run: string) { return done(await rpc<FogView>('fog_view', { p_run: run, p_key: browserKey() })); }
export async function fogMove(run: string, moves: [number, 0 | 1][], keep = true) {
  const res = done(await rpc<FogMoveReply>('fog_move', { p_run: run, p_moves: moves, p_key: browserKey() }));
  if (!('error' in res) && keep) keepPractice(res.view);
  return res;
}
export async function fogHint(run: string, cell: number) {
  return done(await rpc<{ reveal: FogReveal[]; view: FogView }>('fog_hint', { p_run: run, p_cell: cell, p_key: browserKey() }));
}
export async function fogGiveUp(run: string, keep = true) {
  const res = done(await rpc<FogView>('fog_giveup', { p_run: run, p_key: browserKey() }));
  if (!('error' in res) && keep) keepPractice(res);
  return res;
}
/**
 * 대항전 fog runs: leaving the board (back = false; also sent as keepalive, so a phone that freezes the page still reports
 * it) and coming back (back = true). `left`: away 5 s or more, so the run is over and not counted.
 */
export async function fogAway(run: string, back: boolean) {
  if (!back) keepaliveRpc('fog_away', { p_run: run, p_back: false });
  return done(await rpc<{ left: boolean; view: FogView }>('fog_away', { p_run: run, p_back: back }));
}
export async function fogRanking(n: FogRankBoard, limit = 10) { const res = await (n ? rpc<FogRankRow[]>('fog_ranking', { p_limit: limit, p_n: n }) : rpc<FogRankRow[]>('fog_ranking_total', { p_limit: limit })); return res.data ?? null; }
export async function fogMe(n: FogRankBoard) { const res = await rpc<FogMe[]>('fog_me', { p_n: n }); return res.data?.[0] ?? null; }
/** 맵 뺏기, one size: the longest records first, 30 at most; signed in, only maps I can still challenge. With `map`, that one map (mine or tried too) whatever its size. */
export async function fogMaps(n: FogMapSize, limit = STEAL_LIST_SIZE, map?: string) { const res = await rpc<FogMapRow[]>('fog_maps_list', { p_limit: limit, p_map: map ?? null, p_n: n }); return res.data ?? null; }
export async function fogMapHistory(map: string) { const res = await rpc<FogHistoryRow[]>('fog_map_history', { p_map: map }); return res.data ?? null; }
export const countFogPlay = () => { getSupabase()?.rpc('count_play', { p_game: 'fog_slither', p_mode: 'solo' }).then(() => {}, () => {}); };

// ---------------------------------------------------------------- board helpers
export const fogGeometry = (n: number): Geometry => geometry(n, n);

/** Per cell: -2 fog, -1 blank (out of the fog, no number), 0–3 a number. */
export const parseShown = (s: string) => Array.from(s, (ch) => (ch === '?' ? -2 : ch === '.' ? -1 : Number(ch)));
/** Per edge: -1 open, 0 no line, 1 line. */
export const parseKnown = (s: string) => Array.from(s, (ch) => (ch === '.' ? -1 : Number(ch)));

/** The one or two cells an edge touches (the cells its settling lifts the fog off). */
export function edgeCells(n: number, e: number): number[] {
  const h = (n + 1) * n;
  if (e < h) {
    const r = Math.floor(e / n), c = e % n;
    return [r > 0 ? (r - 1) * n + c : -1, r < n ? r * n + c : -1].filter((x) => x >= 0);
  }
  const j = e - h, r = Math.floor(j / (n + 1)), c = j % (n + 1);
  return [c > 0 ? r * n + c - 1 : -1, c < n ? r * n + c : -1].filter((x) => x >= 0);
}

/** The settled lines in drawing order around the loop (for the clear's light run). */
export function loopOrderOf(n: number, lines: ArrayLike<number>): number[] {
  const g = fogGeometry(n);
  let first = -1;
  for (let e = 0; e < g.edgeCount; e++) if (lines[e] === 1) { first = e; break; }
  if (first < 0) return [];
  const order = [first];
  const used = new Set([first]);
  let at = g.ends[first][1];
  for (;;) {
    const next = g.dotEdges[at].find((x) => lines[x] === 1 && !used.has(x));
    if (next === undefined) break;
    order.push(next); used.add(next);
    const [a, b] = g.ends[next];
    at = a === at ? b : a;
  }
  return order;
}

export const fmtClock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
};

/** The share line after a map run: lamps left, score, what happened to the map. No board, no hint of the answer. */
export function shareText(v: FogView, en: boolean, url: string) {
  const lamps = '🏮'.repeat(Math.max(0, v.lives)) + '▫️'.repeat(Math.max(0, v.maxLives - v.lives));
  if (v.result !== 'clear') return en ? `Fog Slither — the fog won this time ${lamps}\n${url}` : `안개 슬리더 — 이번엔 안개가 이겼어요 ${lamps}\n${url}`;
  const score = fmtClock(v.scoreMs ?? v.ms);
  const o = v.outcome;
  const what = !o?.won ? (en ? 'cleared' : '안개를 걷었어요') : v.kind === 'beat' ? (en ? `took a map${o.rival ? ` from ${o.rival}` : ''}` : `${o.rival ? `${o.rival}님의 ` : ''}맵을 뺏었어요`) : (en ? 'claimed a new map' : '새 맵을 차지했어요');
  return en
    ? `Fog Slither 🌅 ${what} in ${score}${o?.maps ? ` · ${o.maps} maps held` : ''}\n${lamps} ${v.mistakes} miss · ${v.hints} wind\n${url}`
    : `안개 슬리더 🌅 ${score}에 ${what}${o?.maps ? ` · 내 맵 ${o.maps}개` : ''}\n${lamps} 실수 ${v.mistakes} · 바람 ${v.hints}\n${url}`;
}
