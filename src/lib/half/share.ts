// 퍼즐하프: how a result is written out, and the friend's score a shared link carries.
import { FULL, accuracy, tenths, pct } from './geometry';

/** A mean error (thousandths of a percent) as the two sides of a cut: 780 → "50.8 : 49.2". */
export function sides(err: number): string { const [a, b] = tenths(Math.min(FULL, FULL / 2 + Math.round(err))); return `${pct(a)} : ${pct(b)}`; }
/** Hundredths of a point: 9844 → "98.44". */
export const accOf = (hundredths: number) => (hundredths / 100).toFixed(2);
/** One square a cut, coloured by how close it was: nothing about the shapes. */
export const squares = (errs: number[]) => errs.map((e) => (e < 50 ? '🟨' : e < 1500 ? '🟩' : e < 6000 ? '🟦' : e < 15000 ? '🟧' : '🟥')).join('');

export const BEAT_PARAM = 'beat';
/** The sharer's accuracy in hundredths, from the link; null unless it is one. No name, no ids. */
export function readBeat(v: string | null | undefined): number | null { if (!v || !/^\d{1,5}$/.test(v)) return null; const n = Number(v); return n >= 1 && n <= 10000 ? n : null; }
export const beatUrl = (locale: 'ko' | 'en', acc: number) => `/${locale}/puzzle-half?${BEAT_PARAM}=${Math.max(1, Math.min(10000, acc))}`;
/** Accuracy of a run from its summed error over `n` cuts. */
export const runAcc = (sum: number, n: number) => accuracy(sum / Math.max(1, n));

export function dayLabel(day: string, en: boolean) {
  const m = Number(day.slice(5, 7)), d = Number(day.slice(8, 10));
  return en ? `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${d}` : `${m}월 ${d}일`;
}
/** 94.3% from hundredths, rounded down: only a perfect record reads 100. */
export const soloPct = (acc: number | null) => (acc === null ? '—' : `${(Math.floor(acc / 10) / 10).toFixed(1)}%`);
/** How far `front` is ahead of `back` in the solo ranking: shapes first, then points of accuracy ('' = too little to tell). */
export function gapOf(front: { cleared: number; acc: number | null }, back: { cleared: number; acc: number | null }): { pieces: number } | { points: string } {
  if (front.cleared !== back.cleared) return { pieces: Math.abs(front.cleared - back.cleared) };
  const d = Math.abs((front.acc ?? 0) - (back.acc ?? 0));
  return { points: d === 0 ? '' : (d / 100).toFixed(d < 10 ? 2 : 1) };
}
/** 72340 → "1:12.3" */
export function fmtSecs(ms: number) { const t = Math.max(0, Math.floor(ms / 100)), m = Math.floor(t / 600), s = Math.floor((t % 600) / 10); return `${m}:${String(s).padStart(2, '0')}.${t % 10}`; }
