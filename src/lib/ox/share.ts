// OX:실력과운 — numbers as they are written, and the day as a label.
import { TOTAL } from './rules';
/** 7350 → "73.5%", 10000 → "100%". Cut off, never rounded up. */
export const accText = (acc: number) => { const t = Math.floor(acc / 10); return t % 10 ? `${Math.floor(t / 10)}.${t % 10}%` : `${t / 10}%`; };
/** "2027-01-02" → 1월 2일 / Jan 2. */
export const dayLabel = (day: string, en: boolean) => { const m = Number(day.slice(5, 7)), d = Number(day.slice(8, 10)); return en ? `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${d}` : `${m}월 ${d}일`; };
/** The day `n` days before. */
export const dayBefore = (day: string, n = 1) => { const x = new Date(`${day}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - n); return x.toISOString().slice(0, 10); };

export const BEAT_PARAM = 'beat';
/** The sharer's score from the link (1–20), or null. No name, no ids. */
export function readBeat(v: string | null | undefined): number | null { if (!v || !/^\d{1,2}$/.test(v)) return null; const n = Number(v); return n >= 1 && n <= TOTAL ? n : null; }
export const beatUrl = (locale: 'ko' | 'en', score: number) => `/${locale}/ox-quiz${score > 0 ? `?${BEAT_PARAM}=${Math.min(TOTAL, score)}` : ''}`;
