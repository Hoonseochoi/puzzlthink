// 인기차트의 자리: 이번 주 플레이 수 → 전체 플레이 수 → 음반 번호. 변동은 지난주 마지막 순위와 비교해요 (오너 12/28).
export type SongPlays = { song: string; week: number; last: number; total: number };
/** move: 지난주보다 오른 칸 수. null = 지난주 차트에 없던 곡 */
export type PopularRow = SongPlays & { place: number; move: number | null };

/** `ids`: 음반 번호 순. 서버가 아직 모르는 새 음반도 0회로 들어가요. 이번 주 판이 하나도 없으면 지난주 순위 그대로예요. */
export function popularRows(plays: readonly SongPlays[], ids: readonly string[]): PopularRow[] {
  const all = ids.map((song, no) => ({ ...(plays.find((p) => p.song === song) ?? { song, week: 0, last: 0, total: 0 }), no }));
  const before = all.filter((p) => p.last > 0).sort((a, b) => b.last - a.last || (b.total - b.week) - (a.total - a.week) || a.no - b.no).map((p) => p.song);
  const was = (song: string) => (before.includes(song) ? before.indexOf(song) : Infinity), quiet = all.every((p) => p.week === 0);
  return all.sort((a, b) => (quiet && was(a.song) !== was(b.song) ? was(a.song) - was(b.song) : b.week - a.week || b.total - a.total || a.no - b.no))
    .map(({ song, week, last, total }, i) => ({ song, week, last, total, place: i + 1, move: was(song) === Infinity ? null : was(song) - i }));
}

/** 9,999까지는 그대로, 그 위는 1.2만 · 12K */
export const shortNum = (n: number, ko: boolean) => (n < 10_000 ? n.toLocaleString('en-US') : new Intl.NumberFormat(ko ? 'ko-KR' : 'en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n));
