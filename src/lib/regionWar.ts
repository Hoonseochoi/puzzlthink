// 슬리더링크 「대항전」 (Region Clash; ids say region war): the client side of 20271217500000_slither_region_war.sql. The server decides every capture (rw_on_finish,
// after the slither-finish Edge Function's replay); this file only reads the map and starts runs.
import { getSupabase } from './supabase';
import type { SlitherRun } from './slitherChallenge';

/**
 * The nine teams, in the order the server sorts them (rw_teams.sort). Colours: neon on the dark board, spread round the
 * hue circle and in brightness; never the only cue — every cell, tag and row also carries the team's mark (initial).
 */
export const TEAMS = [
  { id: 'seoul', ko: '서울', en: 'Seoul', short: { ko: '서울', en: 'SEL' }, mark: { ko: '서', en: 'SE' }, color: '#ff2e97' }, // neon pink
  { id: 'gyeonggi', ko: '경기', en: 'Gyeonggi', short: { ko: '경기', en: 'GG' }, mark: { ko: '경', en: 'GG' }, color: '#3d7dff' }, // cyber blue
  { id: 'incheon', ko: '인천', en: 'Incheon', short: { ko: '인천', en: 'ICN' }, mark: { ko: '인', en: 'IC' }, color: '#14e1ff' }, // cyan
  { id: 'busan', ko: '부산·울산·경남', en: 'Busan·Ulsan·Gyeongnam', short: { ko: '부울경', en: 'BUG' }, mark: { ko: '부', en: 'BU' }, color: '#ff8414' }, // orange
  { id: 'daegu', ko: '대구·경북', en: 'Daegu·Gyeongbuk', short: { ko: '대경', en: 'DGB' }, mark: { ko: '대', en: 'DG' }, color: '#b05cff' }, // purple
  { id: 'chungcheong', ko: '대전·세종·충청', en: 'Daejeon·Sejong·Chungcheong', short: { ko: '충청', en: 'CC' }, mark: { ko: '충', en: 'CC' }, color: '#fff03a' }, // yellow
  { id: 'honam', ko: '광주·전라', en: 'Gwangju·Jeolla', short: { ko: '호남', en: 'HN' }, mark: { ko: '호', en: 'HN' }, color: '#9dff1f' }, // lime
  { id: 'gangwon_jeju', ko: '강원·제주', en: 'Gangwon·Jeju', short: { ko: '강원제주', en: 'GWJ' }, mark: { ko: '강', en: 'GJ' }, color: '#3dffb4' }, // mint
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
export type Cell = { idx: number; owner: TeamId | null; dots: number; score: number; ms: number | null; holder: string | null; tried: boolean; mine: boolean };
type CellRow = [number, TeamId | null, number, number, number | null, string | null, boolean, boolean];
export type Standing = { team: TeamId; score: number; cells: number; captures: number; members: number };
export type Mvp = { team: TeamId; name: string | null; n: number; me: boolean };
export type News = { at: string; kind: 'claim' | 'capture' | 'defend'; team: TeamId; prev_team: TeamId | null; name: string | null; idx: number; ms: number; prev_ms: number | null };
export type RegionState = {
  season: { id: number; starts_at: string; ends_at: string };
  now: string;
  cells: Cell[];
  teams: Standing[];
  mvp: Mvp[];
  news: News[];
  me: { signed_in: boolean; team: TeamId | null; region: TeamId | null; captures: number };
  last: { season: number; winner: TeamId | null; throne: string | null; throne_team: TeamId | null; kings: { team: TeamId; name: string | null; n: number }[] } | null;
};
export type CellLog = { at: string; kind: News['kind']; team: TeamId; prev_team: TeamId | null; name: string | null; ms: number; prev_ms: number | null };
export type SeasonResult = { season: number; winner: TeamId | null; throne: string | null; throne_team: TeamId | null; results: { team: TeamId; place: number; score: number; cells: number }[] | null; kings: { team: TeamId; name: string | null; n: number }[] };
/** A started run: the board plus the cell it is for and the record to beat (null: an empty cell). */
export type RegionRun = SlitherRun & { idx: number; owner: TeamId | null; target_ms: number | null; holder?: string | null };
/** What the server decided after a clear (rw_on_finish), inside the slither-finish answer as `region`. */
export type RegionOutcome = {
  result: 'claim' | 'capture' | 'defend' | 'too_slow' | 'slower_own' | 'no_clear' | 'hint' | 'no_team' | 'season_over' | 'no_cell';
  idx: number; team: TeamId | null; score: number; ms: number; prev_team: TeamId | null; prev_ms: number | null; prev_name: string | null;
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
  const cells = (data.cells ?? []).map(([idx, owner, dots, score, ms, holder, tried, mine]) => ({ idx, owner, dots, score, ms, holder, tried, mine }));
  return { data: { ...data, cells, teams: data.teams ?? [], mvp: data.mvp ?? [], news: data.news ?? [] }, error: null };
}
export const fetchCell = (idx: number) => call<CellLog[]>('rw_cell', { p_idx: idx });
export const fetchHistory = (limit = 6) => call<SeasonResult[]>('rw_history', { p_limit: limit });
export const setTeam = (team: TeamId) => call<{ team: TeamId; season: number }>('rw_set_team', { p_team: team });
export const startCell = (idx: number) => call<RegionRun>('rw_start', { p_idx: idx });
/** My unfinished run of this season (paused or not), to carry on. */
export const fetchMyRun = () => call<(RegionRun & { elapsed: number; paused: boolean; moves: number }) | null>('rw_my_run');

/**
 * The hidden picture: the PUZZLTHINK mark (a round face with its two eyes up and to the right) in 11×11 cells, '#' = a
 * picture cell. Whoever takes a cell, a picture cell is filled bright in their colour and any other cell dim, so the mark
 * shows through the regions' colours as the board fills. Public on purpose: it is decoration, never an answer.
 */
export const PICTURE = [
  '...#####...',
  '..#######..',
  '.#########.',
  '######.#.##',
  '######.#.##',
  '######.#.##',
  '###########',
  '###########',
  '.#########.',
  '..#######..',
  '...#####...',
];
export const isPicture = (idx: number) => PICTURE[Math.floor(idx / SIZE)]?.[idx % SIZE] === '#';

/**
 * The picture's outline as closed loops along the board's dots (cell corners as [x, y]), in drawing order — the way a
 * 슬리더링크 answer runs. The picture has no cells touching only at a corner, so every dot on it has two edges.
 */
export function pictureLoops(): [number, number][][] {
  const pic = (r: number, c: number) => r >= 0 && r < SIZE && c >= 0 && c < SIZE && PICTURE[r][c] === '#';
  const next = new Map<string, string[]>();
  const link = (a: [number, number], b: [number, number]) => {
    const ka = a.join(','), kb = b.join(',');
    next.set(ka, [...(next.get(ka) ?? []), kb]); next.set(kb, [...(next.get(kb) ?? []), ka]);
  };
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    if (!pic(r, c)) continue;
    if (!pic(r - 1, c)) link([c, r], [c + 1, r]);
    if (!pic(r + 1, c)) link([c, r + 1], [c + 1, r + 1]);
    if (!pic(r, c - 1)) link([c, r], [c, r + 1]);
    if (!pic(r, c + 1)) link([c + 1, r], [c + 1, r + 1]);
  }
  const seen = new Set<string>(), loops: [number, number][][] = [];
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop: [number, number][] = [];
    let at = start, from = '';
    while (!seen.has(at)) {
      seen.add(at);
      loop.push(at.split(',').map(Number) as [number, number]);
      const step = (next.get(at) ?? []).find((k) => k !== from && !seen.has(k)) ?? '';
      if (!step) break;
      from = at; at = step;
    }
    loops.push(loop);
  }
  return loops.sort((a, b) => b.length - a.length); // the face first, then the eyes
}

/** The cells my team may try now: any empty cell, its own (a faster record), and other regions' cells next to its land. */
export function attackable(cells: Cell[], team: TeamId | null): Set<number> {
  const out = new Set<number>();
  if (!team) return out;
  for (const c of cells) {
    if (!c.owner || c.owner === team || neighbours(c.idx).some((n) => cells[n]?.owner === team)) out.add(c.idx);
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
