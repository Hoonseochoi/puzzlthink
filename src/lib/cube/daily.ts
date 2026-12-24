// 오늘의 큐브: names of the days, times in words, the friend's time carried by a shared link.

const DAY_MS = 86_400_000, KST_MS = 9 * 3_600_000;

/** "2026-12-25" → "12월 25일" / "Dec 25". */
export function cubeDayLabel(day: string, en: boolean) {
  const m = Number(day.slice(5, 7)), d = Number(day.slice(8, 10));
  return en ? `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${d}` : `${m}월 ${d}일`;
}
/** "2026-12-25" → "12/25". */
export const cubeDayShort = (day: string) => `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;

/** Today in Korea, "YYYY-MM-DD", for a clock in epoch ms. */
export const kstDay = (now: number) => new Date(now + KST_MS).toISOString().slice(0, 10);
/** The next midnight in Korea after `now` (epoch ms): when the next cube comes. */
export const nextKstMidnight = (now: number) => (Math.floor((now + KST_MS) / DAY_MS) + 1) * DAY_MS - KST_MS;

/** A time said in words, whole seconds: 72340 → "1분 12초" / "1:12"; 48900 → "48초" / "48s". */
export function cubeSpoken(ms: number, en: boolean) {
  const t = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(t / 60), s = t % 60;
  if (en) return m ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
  return m ? `${m}분 ${s}초` : `${s}초`;
}

/** The query parameter a shared link carries: the sharer's time, whole seconds. No name, no ids. */
export const BEAT_PARAM = 'beat';
/** A friend's time from the link, in ms; null unless it is a whole number of seconds within an hour. */
export function readBeat(v: string | null | undefined): number | null {
  if (!v || !/^\d{1,4}$/.test(v)) return null;
  const s = Number(v);
  return s >= 1 && s <= 3600 ? s * 1000 : null;
}
/** The cube page with the time to beat, e.g. /ko/puzzle-cube?beat=72. */
export const beatUrl = (locale: 'ko' | 'en', ms: number) => `/${locale}/puzzle-cube?${BEAT_PARAM}=${Math.max(1, Math.min(3600, Math.floor(ms / 1000)))}`;

/** 187200000 → "2일 4시간", 5400000 → "1시간 30분" (the words come from PuzzleCube.span*). */
export function spanText(ms: number, t: (k: 'spanDays' | 'spanHours' | 'spanMinutes', v: Record<string, number>) => string) {
  const m = Math.ceil(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? t('spanDays', { d, h }) : h ? t('spanHours', { h, m: m % 60 }) : t('spanMinutes', { m });
}
