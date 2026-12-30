// 퍼즐띵크 지역대전 (PUZZLTHINK Region War; ids say region war, was 슬리더링크 대항전): the client side of
// 20271217500000_slither_region_war.sql … 20280101003700_rw_newyear.sql. The server decides every capture (rw_on_finish
// after the slither-finish Edge Function's replay, fog_move / fog_end, rw_td_take, rw_board_finish); this file only reads the map and starts runs.
import { getSupabase } from './supabase';
import type { ReplayStep, SlitherRun } from './slitherChallenge';
import type { FogView } from './fogSlither';
import type { TdPick, TdRun } from './threeDoors';
import { keepaliveRpc } from './keepaliveRpc';

/**
 * The nine teams, in the order the server sorts them (rw_teams.sort). Colours: neon on the dark board; the board shows
 * colour only, so they were picked within each family (pink, blue, cyan, orange, purple, yellow, lime, mint, silver) for
 * the widest spread: every pair ≥ 26 CIEDE2000 apart, ≥ 6 under simulated deutan/protan vision (was 18 and 0.8).
 * Tags, chips and rows elsewhere also carry the team's mark.
 */
export const TEAMS = [
  { id: 'seoul', ko: '서울', en: 'Seoul', short: { ko: '서울', en: 'SEL' }, mark: { ko: '서', en: 'SE' }, color: '#ff1f6b' }, // hot pink
  { id: 'gyeonggi', ko: '경기', en: 'Gyeonggi', short: { ko: '경기', en: 'GG' }, mark: { ko: '경', en: 'GG' }, color: '#2482ff' }, // cyber blue
  { id: 'incheon', ko: '인천', en: 'Incheon', short: { ko: '인천', en: 'ICN' }, mark: { ko: '인', en: 'IC' }, color: '#00cdfd' }, // cyan
  { id: 'busan', ko: '부산·울산·경남', en: 'Busan·Ulsan·Gyeongnam', short: { ko: '부울경', en: 'BUG' }, mark: { ko: '부', en: 'BU' }, color: '#ff7a1f' }, // orange
  { id: 'daegu', ko: '대구·경북', en: 'Daegu·Gyeongbuk', short: { ko: '대경', en: 'DGB' }, mark: { ko: '대', en: 'DG' }, color: '#e228ff' }, // violet magenta
  { id: 'chungcheong', ko: '대전·세종·충청', en: 'Daejeon·Sejong·Chungcheong', short: { ko: '충청', en: 'CC' }, mark: { ko: '충', en: 'CC' }, color: '#e6bf00' }, // neon gold
  { id: 'honam', ko: '광주·전라', en: 'Gwangju·Jeolla', short: { ko: '호남', en: 'HN' }, mark: { ko: '호', en: 'HN' }, color: '#95ff0a' }, // lime
  { id: 'gangwon_jeju', ko: '강원·제주', en: 'Gangwon·Jeju', short: { ko: '강원제주', en: 'GWJ' }, mark: { ko: '강', en: 'GJ' }, color: '#05e6c3' }, // mint
  { id: 'overseas', ko: '해외', en: 'Overseas', short: { ko: '해외', en: 'INTL' }, mark: { ko: '해', en: 'OS' }, color: '#e8edff' }, // white silver
] as const;
export type TeamId = (typeof TEAMS)[number]['id'];
export const teamOf = (id: string | null | undefined) => TEAMS.find((t) => t.id === id) ?? null;
export const teamName = (id: string | null | undefined, locale: string) => { const t = teamOf(id); return t ? (locale === 'en' ? t.en : t.ko) : ''; };
export const teamShort = (id: string | null | undefined, locale: string) => { const t = teamOf(id); return t ? t.short[locale === 'en' ? 'en' : 'ko'] : ''; };
/** The team's mark on the map (one letter in Korean, two in English): the cue that doesn't rely on colour. */
export const teamMark = (id: string | null | undefined, locale: string) => { const t = teamOf(id); return t ? t.mark[locale === 'en' ? 'en' : 'ko'] : ''; };

/** The map: SIZE × SIZE cells, idx = r * SIZE + c; the throne in the middle (rw_settings on the server). */
export const SIZE = 11;
export const THRONE = 60;
export const rowCol = (idx: number) => [Math.floor(idx / SIZE), idx % SIZE] as const;
/** How a cell is named to players: (row, column), counted from 1. */
export const cellLabel = (idx: number) => { const [r, c] = rowCol(idx); return `(${r + 1},${c + 1})`; };
export const neighbours = (idx: number) => {
  const [r, c] = rowCol(idx);
  return [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => y >= 0 && y < SIZE && x >= 0 && x < SIZE).map(([y, x]) => y * SIZE + x);
};

/** A cell's game (PUZZLTHINK seasons deal them at random; older seasons are all 'slither' or all 'fog'). */
export type CellGame = 'slither' | 'fog' | BoardGame | 'td';
/** The games played on a board of the war's own pool (rw_boards): from the eight-game seasons on. */
export type BoardGame = 'lightup' | 'nonogram' | 'snug' | 'colorlink' | 'hexslither';
/** The eight games in the order they are named to players: six main ones, then the two rare ones. */
export const EIGHT: readonly CellGame[] = ['slither', 'fog', 'lightup', 'nonogram', 'snug', 'colorlink', 'td', 'hexslither'];
/** Each game's message key (RegionWar). */
export const GAME_KEY = { slither: 'gameSlither', fog: 'gameFog', lightup: 'gameLightup', nonogram: 'gameNonogram', snug: 'gameSnug', colorlink: 'gameColorlink', td: 'gameTd', hexslither: 'gameHex' } as const satisfies Record<CellGame, string>;
/** One cell as rw_state sends it. */
/** `retry`: I lost this cell and may retake it once on a new board of my own; `holderRetry`: its record was set on one.
 *  `ms`: the record, a time (fog: the score), or for a 3개의 문 cell the rooms passed (higher is better). `dots`: 0 for td; cells a side + 1
 *  for slither and fog, cells a side for the others. `hard`: a 3-point cell, a harder board of its game (eight-game seasons). */
export type Cell = { idx: number; owner: TeamId | null; dots: number; score: number; ms: number | null; holder: string | null; tried: boolean; mine: boolean; retry: boolean; holderRetry: boolean; game: CellGame; hard: boolean };
type CellRow = [number, TeamId | null, number, number, number | null, string | null, boolean, boolean, boolean, boolean, CellGame?, boolean?];
/** A straight line of one region's cells: first cell, direction (0 →, 1 ↓, 2 ↘, 3 ↙), length (≥ LINE_LEN). */
export type Line = [number, 0 | 1 | 2 | 3, number];
/** `score` = cell points + `bonus` (lines). */
export type Standing = { team: TeamId; score: number; cells: number; captures: number; members: number; bonus?: number; cell_score?: number; lines?: Line[] };
export type Mvp = { team: TeamId; name: string | null; n: number; me: boolean };
/** `retry`: set on a retake's own board; `prev_me`: I held the record this took (so I may retake it). */
export type News = { at: string; kind: 'claim' | 'capture' | 'defend'; team: TeamId; prev_team: TeamId | null; name: string | null; idx: number; ms: number; prev_ms: number | null; retry?: boolean; prev_me?: boolean; game?: CellGame | null };
/** A season with its own look and icons: 'ny27' = 2027 New Year. */
export type Edition = 'ny27';
/** The 2027 New Year season's week, for pages that show it before its state is read (the server has its own: rw_settings). */
export const NY27_FROM = Date.UTC(2026, 11, 26, 15), NY27_END = Date.UTC(2027, 0, 3, 15);
export type RegionState = {
  /** `fog`: the season's cells are 안개 boards (from FOG_FROM on). */
  season: { id: number; starts_at: string; ends_at: string; fog?: boolean; mode?: 'pt' | null; /** eight games on the map */ eight?: boolean; edition?: Edition | null; over?: boolean };
  now: string;
  cells: Cell[];
  teams: Standing[];
  mvp: Mvp[];
  news: News[];
  me: { signed_in: boolean; team: TeamId | null; region: TeamId | null; captures: number };
  last: { season: number; mode?: 'pt' | null; winner: TeamId | null; throne: string | null; throne_team: TeamId | null; kings: { team: TeamId; name: string | null; n: number }[]; champs?: { place: number; name: string | null; n: number }[] } | null;
};
export type CellLog = { at: string; kind: News['kind']; team: TeamId; prev_team: TeamId | null; name: string | null; ms: number; prev_ms: number | null; retry?: boolean };
export type SeasonResult = { season: number; winner: TeamId | null; throne: string | null; throne_team: TeamId | null; results: { team: TeamId; place: number; score: number; cells: number }[] | null; kings: { team: TeamId; name: string | null; n: number }[]; champs?: { place: number; name: string | null; n: number }[] };
/** A started run: the board plus the cell it is for and the record to beat (null: an empty cell). */
/** A 대항전 run: no seed (the board comes as numbers only, fetchRunBoard). */
export type RegionRun = Omit<SlitherRun, 'seed'> & { idx: number; owner: TeamId | null; target_ms: number | null; holder?: string | null; retry?: boolean };
/** What the server decided after a clear (rw_on_finish), inside the slither-finish answer as `region`. */
export type RegionOutcome = {
  result: 'claim' | 'capture' | 'defend' | 'too_slow' | 'slower_own' | 'no_clear' | 'hint' | 'no_team' | 'season_over' | 'no_cell';
  idx: number; team: TeamId | null; score: number; ms: number; prev_team: TeamId | null; prev_ms: number | null; prev_name: string | null; retry?: boolean;
};
/** The run took a cell or held the player's own record. */
export const regionWon = (r: RegionOutcome | null | undefined) => !!r && (r.result === 'claim' || r.result === 'capture' || r.result === 'defend');

async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<{ data: T | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  const { data, error } = await supabase.rpc(name, args);
  return { data: error ? null : (data as T), error: error ? error.message : null };
}

export async function fetchState(): Promise<{ data: RegionState | null; error: string | null }> {
  const { data, error } = await call<Omit<RegionState, 'cells'> & { cells: CellRow[] }>('rw_state');
  if (!data) return { data: null, error };
  const fog = !!data.season?.fog;
  const cells = (data.cells ?? []).map(([idx, owner, dots, score, ms, holder, tried, mine, retry, holderRetry, game, hard]) => ({
    idx, owner, dots, score, ms, holder, tried, mine, retry: !!retry, holderRetry: !!holderRetry, game: game ?? (fog ? 'fog' : 'slither'), hard: !!hard,
  }));
  return { data: { ...data, cells, teams: data.teams ?? [], mvp: data.mvp ?? [], news: data.news ?? [] }, error: null };
}
export const fetchCell = (idx: number) => call<CellLog[]>('rw_cell', { p_idx: idx });
/** The home page's glance: when the season ends, every cell's owner (121, null = empty), the leading region. */
export type Glance = { season: number; ends_at: string; owners: (TeamId | null)[] | null; leader: { team: TeamId; score: number } | null; /** The first two regions, best first. */ top?: { team: TeamId; score: number }[]; mode?: 'pt' | null; eight?: boolean; edition?: Edition | null };
export const fetchGlance = () => call<Glance>('rw_glance');
export const fetchHistory = (limit = 6) => call<SeasonResult[]>('rw_history', { p_limit: limit });
export const setTeam = (team: TeamId) => call<{ team: TeamId; season: number }>('rw_set_team', { p_team: team });
export const startCell = (idx: number) => call<AnyRun>('rw_start', { p_idx: idx });

/** The first season played on 안개 boards (rw_settings.fog_from on the server): 2026-12-21. */
export const FOG_FROM = 20261221;
/** A 대항전 run on a fog board (20271226200000_rw_fog_season.sql), from rw_start or rw_my_fog_run. */
export type FogRegionRun = {
  fog: true; run: string; dots: number; idx: number; season: number; owner: TeamId | null; target_ms: number | null;
  holder: string | null; retry: boolean; view: FogView; left?: boolean; over?: boolean;
};
export const isFogRun = (r: AnyRun | null | undefined): r is FogRegionRun => !!r && 'fog' in r && r.fog === true;

/** A 3개의 문 cell's run (rw_td_start): unranked, any number of runs. `target`: the record in rooms (null: empty cell);
 *  `need`: the rooms this run must pass to take or hold the cell (5 on an empty cell, record + 1 otherwise). */
export type TdRegionRun = {
  td: true; run: string; idx: number; season: number; team: TeamId; owner: TeamId | null; target: number | null; need: number;
  holder: string | null; view: TdRun;
};
export const isTdRun = (r: AnyRun | null | undefined): r is TdRegionRun => !!r && 'td' in r && r.td === true;
/** What a passed door did to the cell (rw_td_take). 'raise': this run held it already and its record went up. */
export type TdRegionOutcome = {
  result: 'claim' | 'capture' | 'defend' | 'raise' | 'below' | 'season_over' | 'blocked' | 'no_team' | 'no_cell';
  idx: number; team: TeamId | null; rooms: number; need: number; prev_team: TeamId | null; prev_rooms: number | null; prev_name: string | null;
};
/** A run on a board of the war's pool (rw_board_start): the puzzle's numbers only, no seed and no answer. */
export type BoardRun = {
  rb: true; run: string; game: BoardGame; dots: number; hard: boolean; idx: number; season: number; score: number; owner: TeamId | null; target_ms: number | null;
  holder: string | null; retry: boolean; elapsed: number; puzzle: BoardPuzzle; steps: number[][];
};
/** What each game's `puzzle` holds (its own rules files read them). */
export type BoardPuzzle = { cells?: number[]; clues?: number[] | { rows: number[][]; cols: number[][] }; ends?: number[]; board?: string; pieces?: string };
export type AnyRun = RegionRun | FogRegionRun | TdRegionRun | BoardRun;
export const isBoardRun = (r: AnyRun | null | undefined): r is BoardRun => !!r && 'rb' in r && r.rb === true;
/** A run as the server answers it: over or not, why it ended, the cell's outcome. `why`: moves that did not solve the board (the run goes on). */
export type BoardAnswer = { over: boolean; left: boolean; ended: 'clear' | 'giveup' | 'away' | 'left' | 'slow' | 'bad' | null; result: 'clear' | 'fail' | null; ms: number | null; flag: string | null; region: RegionOutcome | null; elapsed: number; why?: string };
export const boardFinish = (run: string, steps: readonly (readonly number[])[], clock: number) => call<BoardAnswer>('rw_board_finish', { p_run: run, p_steps: steps, p_clock: clock });
export const boardGiveUp = (run: string) => call<BoardAnswer>('rw_board_giveup', { p_run: run });
export const boardSave = (run: string, steps: readonly (readonly number[])[]) => call<boolean>('rw_board_save', { p_run: run, p_steps: steps });
/** Leaving the board (also as a keepalive request, for a phone that freezes the page) and coming back: 5 s or more away ends the run. */
export function boardAway(run: string, back: boolean, steps: readonly (readonly number[])[] | null = null) {
  if (!back) keepaliveRpc('rw_board_away', { p_run: run, p_back: false, p_steps: steps }, { p_run: run, p_back: false, p_steps: null });
  return call<BoardAnswer>('rw_board_away', { p_run: run, p_back: back, p_steps: steps });
}
/** My open board run this season (ended first if I was away for 5 s or more), or null. */
export const fetchMyBoardRun = () => call<(BoardRun & BoardAnswer) | null>('rw_my_board_run');
/** A door on a region 3개의 문 run: the pick (as td_pick) and, on a pass, `region`. */
export const tdRegionPick = async (run: string, door: number) => {
  const r = await call<(TdPick & { region?: TdRegionOutcome; error?: string; wait?: number })>('rw_td_pick', { p_run: run, p_door: door });
  if (r.data?.error) return { data: r.data, error: r.data.error };
  return r;
};
/** 3개의 문 cells: rooms to pass on an empty cell (rw_td_need). */
export const TD_MIN_ROOMS = 5;
/** The line bonus: every straight line of LINE_LEN cells of one region scores LINE_BONUS (a line of 10+ twice). */
export const LINE_LEN = 5;
export const LINE_BONUS = 5;
/** The cells a line covers, in order. */
export function lineCells([start, dir, len]: Line): number[] {
  const [dr, dc] = ([[0, 1], [1, 0], [1, 1], [1, -1]] as const)[dir];
  const [r, c] = rowCol(start);
  return Array.from({ length: len }, (_, i) => (r + dr * i) * SIZE + (c + dc * i));
}
/** My unfinished run on a fog board this season (ended first if it was left for 5 s or more), or null. */
export const fetchMyFogRun = () => call<FogRegionRun | null>('rw_my_fog_run');
/** Leaving a run's board for this long or more voids it (rw_away, slither-finish). The clock does not stop meanwhile. */
export const AWAY_LIMIT_MS = 5000;
/**
 * Back on the board after a leave (or carrying a run on from the map): `left` when it lasted AWAY_LIMIT_MS or more and the
 * run is over, not counted; otherwise the run's state (moves saved at the leave, time so far).
 */
export const awayBack = (run: string) => call<{ ok: boolean; left: boolean; finished?: boolean; ms?: number; away_ms?: number; steps?: ReplayStep[]; elapsed?: number; dots?: number }>('rw_away', { p_run: run });
/** My unfinished run of this season, to carry on. */
export const fetchMyRun = () => call<(RegionRun & { elapsed: number; paused: boolean; moves: number }) | null>('rw_my_run');

/**
 * The cells my team may try now: any empty cell, its own (a faster record), and other regions' cells next to its land;
 * and any cell I lost and may retake (a retake needs no land next to it).
 */
export function attackable(cells: Cell[], team: TeamId | null): Set<number> {
  const out = new Set<number>();
  if (!team) return out;
  for (const c of cells) {
    // Since 12/20 (owner) any cell can be tried, wherever it is: no more 'next to your land' rule.
    out.add(c.idx);
  }
  return out;
}

/** About how long a clear takes on each board, in ms, by `dots`: what a record is measured against in easyTargets. */
const USUAL_MS: Record<Exclude<CellGame, 'td'>, Record<number, number>> = {
  fog: { 9: 160_000, 10: 190_000, 11: 250_000, 12: 340_000 },
  slither: { 11: 420_000, 12: 500_000, 13: 520_000, 14: 700_000 },
  lightup: { 16: 110_000, 18: 160_000 },
  nonogram: { 15: 330_000, 20: 700_000 },
  snug: { 9: 110_000, 10: 190_000 },
  colorlink: { 10: 80_000, 11: 110_000 },
  hexslither: { 7: 380_000 },
};
const usual = (c: Pick<Cell, 'game' | 'dots'>) => { if (c.game === 'td') return 1; const by = USUAL_MS[c.game]; return by[c.dots] ?? Math.max(...Object.values(by)); };
/**
 * 「지금 뺏기 쉬운 땅」: the `n` cells I could take most easily now, easiest first. A record counts as easy when it is slow for
 * its board (a slow time on a big board may still be a good one), so times are read against USUAL_MS; an empty cell comes
 * before any record, the quickest board first. Left out: my region's cells and the ones I have used my try on. The picks are
 * of different games while there are any; 3개의 문 cells (won by luck, any number of runs) only fill what is left.
 */
export function easyTargets(cells: Cell[], team: TeamId | null, n = 3): Cell[] {
  const can = cells.filter((c) => !(team && c.owner === team) && (!c.tried || c.retry));
  const ease = (c: Cell) => (c.ms === null || !c.owner ? 1000 - usual(c) / 1_000_000 : c.ms / usual(c));
  const timed = can.filter((c) => c.game !== 'td').sort((a, b) => ease(b) - ease(a) || b.score - a.score || a.idx - b.idx);
  const picks: Cell[] = [];
  for (const c of timed) if (picks.length < n && !picks.some((p) => p.game === c.game)) picks.push(c);
  for (const c of timed) if (picks.length < n && !picks.includes(c)) picks.push(c);
  const doors = can.filter((c) => c.game === 'td').sort((a, b) => (a.ms ?? 0) - (b.ms ?? 0) || a.idx - b.idx);
  return [...picks, ...doors.slice(0, n - picks.length)];
}

/** Board size → difficulty label key (older seasons: 11 dots = the usual board on the edge, 12 the inner rings, 13 the throne). */
export const tierKey = (dots: number) => (dots >= 13 ? 'tierThrone' : dots === 12 ? 'tierHard' : 'tierNormal');
/** A cell's board as players read it: '8×8' (cells per side), '⬡7' for the hexagon, or '' for 3개의 문. */
export const sizeText = (c: Pick<Cell, 'game' | 'dots'>) => {
  if (c.game === 'td' || c.dots <= 1) return '';
  if (c.game === 'hexslither') return `⬡${c.dots}`;
  const n = c.game === 'slither' || c.game === 'fog' ? c.dots - 1 : c.dots;
  return `${n}×${n}`;
};
/** Is this record better than that one? 3개의 문: more rooms; the others: less time. */
export const better = (game: CellGame, a: number, b: number) => (game === 'td' ? a > b : a < b);

/** A time gap as players read it: '12초' / '7분 17초' ('12s' / '7m 17s'), at least a second. */
export function gapText(ms: number, locale: string) {
  const s = Math.max(1, Math.round(ms / 1000)), m = Math.floor(s / 60), r = s % 60;
  if (locale === 'en') return m ? `${m}m ${r}s` : `${s}s`;
  return m ? (r ? `${m}분 ${r}초` : `${m}분`) : `${s}초`;
}

/** Season id (yyyymmdd of its first day: the Monday, or the day a season started mid-week) → 'M/D'. */
export const seasonLabel = (id: number) => `${Math.floor((id % 10000) / 100)}/${id % 100}`;

/** Cloudflare's request.cf region → the team to suggest (Korea by ISO 3166-2 code or name; elsewhere overseas). */
export function teamFromCf(country: string | undefined, regionCode: string | undefined, region: string | undefined): TeamId | null {
  if (!country) return null;
  if (country !== 'KR') return 'overseas';
  const code = (regionCode ?? '').replace(/^KR-/, '');
  const byCode: Record<string, TeamId> = {
    '11': 'seoul', '41': 'gyeonggi', '28': 'incheon', '26': 'busan', '31': 'busan', '48': 'busan', '27': 'daegu', '47': 'daegu',
    '30': 'chungcheong', '50': 'chungcheong', '43': 'chungcheong', '44': 'chungcheong', '29': 'honam', '45': 'honam', '52': 'honam', '46': 'honam',
    '42': 'gangwon_jeju', '51': 'gangwon_jeju', '49': 'gangwon_jeju',
  };
  if (byCode[code]) return byCode[code];
  const name = (region ?? '').toLowerCase();
  const byName: [RegExp, TeamId][] = [
    [/seoul/, 'seoul'], [/incheon/, 'incheon'], [/gyeonggi/, 'gyeonggi'], [/busan|ulsan|gyeongsangnam|south gyeongsang/, 'busan'],
    [/daegu|gyeongsangbuk|north gyeongsang/, 'daegu'], [/daejeon|sejong|chungcheong/, 'chungcheong'], [/gwangju|jeolla|jeonbuk|jeonnam/, 'honam'],
    [/gangwon|jeju/, 'gangwon_jeju'],
  ];
  return byName.find(([re]) => re.test(name))?.[1] ?? null;
}
