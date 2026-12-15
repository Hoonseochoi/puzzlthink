// 슬리더링크 「대항전」 (Region Clash; ids say region war): the client side of 20271217500000_slither_region_war.sql. The server decides every capture (rw_on_finish,
// after the slither-finish Edge Function's replay); this file only reads the map and starts runs.
import { getSupabase } from './supabase';
import type { ReplayStep, SlitherRun } from './slitherChallenge';
import type { FogView } from './fogSlither';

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

/** One cell as rw_state sends it. */
/** `retry`: I lost this cell and may retake it once on a new board of my own; `holderRetry`: its record was set on one. */
export type Cell = { idx: number; owner: TeamId | null; dots: number; score: number; ms: number | null; holder: string | null; tried: boolean; mine: boolean; retry: boolean; holderRetry: boolean };
type CellRow = [number, TeamId | null, number, number, number | null, string | null, boolean, boolean, boolean, boolean];
export type Standing = { team: TeamId; score: number; cells: number; captures: number; members: number };
export type Mvp = { team: TeamId; name: string | null; n: number; me: boolean };
/** `retry`: set on a retake's own board; `prev_me`: I held the record this took (so I may retake it). */
export type News = { at: string; kind: 'claim' | 'capture' | 'defend'; team: TeamId; prev_team: TeamId | null; name: string | null; idx: number; ms: number; prev_ms: number | null; retry?: boolean; prev_me?: boolean };
export type RegionState = {
  /** `fog`: the season's cells are 안개 boards (from FOG_FROM on). */
  season: { id: number; starts_at: string; ends_at: string; fog?: boolean };
  now: string;
  cells: Cell[];
  teams: Standing[];
  mvp: Mvp[];
  news: News[];
  me: { signed_in: boolean; team: TeamId | null; region: TeamId | null; captures: number };
  last: { season: number; winner: TeamId | null; throne: string | null; throne_team: TeamId | null; kings: { team: TeamId; name: string | null; n: number }[]; champs?: { place: number; name: string | null; n: number }[] } | null;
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

async function call<T>(name: string, args: Record<string, unknown> = {}): Promise<{ data: T | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  const { data, error } = await supabase.rpc(name, args);
  return { data: error ? null : (data as T), error: error ? error.message : null };
}

export async function fetchState(): Promise<{ data: RegionState | null; error: string | null }> {
  const { data, error } = await call<Omit<RegionState, 'cells'> & { cells: CellRow[] }>('rw_state');
  if (!data) return { data: null, error };
  const cells = (data.cells ?? []).map(([idx, owner, dots, score, ms, holder, tried, mine, retry, holderRetry]) => ({ idx, owner, dots, score, ms, holder, tried, mine, retry: !!retry, holderRetry: !!holderRetry }));
  return { data: { ...data, cells, teams: data.teams ?? [], mvp: data.mvp ?? [], news: data.news ?? [] }, error: null };
}
export const fetchCell = (idx: number) => call<CellLog[]>('rw_cell', { p_idx: idx });
/** The home page's glance: when the season ends, every cell's owner (121, null = empty), the leading region. */
export type Glance = { season: number; ends_at: string; owners: (TeamId | null)[] | null; leader: { team: TeamId; score: number } | null };
export const fetchGlance = () => call<Glance>('rw_glance');
export const fetchHistory = (limit = 6) => call<SeasonResult[]>('rw_history', { p_limit: limit });
export const setTeam = (team: TeamId) => call<{ team: TeamId; season: number }>('rw_set_team', { p_team: team });
export const startCell = (idx: number) => call<RegionRun | FogRegionRun>('rw_start', { p_idx: idx });

/** The first season played on 안개 boards (rw_settings.fog_from on the server): 2026-12-21. */
export const FOG_FROM = 20261221;
/** A 대항전 run on a fog board (20271226200000_rw_fog_season.sql), from rw_start or rw_my_fog_run. */
export type FogRegionRun = {
  fog: true; run: string; dots: number; idx: number; season: number; owner: TeamId | null; target_ms: number | null;
  holder: string | null; retry: boolean; view: FogView; left?: boolean; over?: boolean;
};
export const isFogRun = (r: RegionRun | FogRegionRun | null | undefined): r is FogRegionRun => !!r && 'fog' in r && r.fog === true;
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
    if (c.retry || !c.owner || c.owner === team || neighbours(c.idx).some((n) => cells[n]?.owner === team)) out.add(c.idx);
  }
  return out;
}

/** Board size → difficulty label key (11 dots = the usual board on the edge, 12 the inner rings, 13 the throne). */
export const tierKey = (dots: number) => (dots >= 13 ? 'tierThrone' : dots === 12 ? 'tierHard' : 'tierNormal');

/** A time gap as players read it: '12초' / '7분 17초' ('12s' / '7m 17s'), at least a second. */
export function gapText(ms: number, locale: string) {
  const s = Math.max(1, Math.round(ms / 1000)), m = Math.floor(s / 60), r = s % 60;
  if (locale === 'en') return m ? `${m}m ${r}s` : `${s}s`;
  return m ? (r ? `${m}분 ${r}초` : `${m}분`) : `${s}초`;
}

/** Season id (yyyymmdd of its Monday) → 'M/D'. */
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
