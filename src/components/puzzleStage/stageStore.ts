// 이 브라우저에 남기는 것: 박자 조절 값, 고른 난이도, 치는 소리와 진동, 내 최고 기록.
import type { Grade } from '@/lib/stage/play';
import { DIFFS, type Diff } from '@/lib/stage/songs';

const P = 'puzzlthink_stage_';
const read = (k: string) => { try { return localStorage.getItem(P + k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(P + k, v); } catch { /* 비공개 창 */ } };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 박자 조절 (ms): 친 때에서 이만큼 빼고 판정해요. 늦게 들어오는 기기일수록 커요. */
export function getTouch(): number { const v = Number(read('touch') ?? 0); return Number.isFinite(v) ? v : 0; }
export const TOUCH_MIN = -100, TOUCH_MAX = 350;
export const setTouch = (ms: number) => { const v = Math.round(clamp(ms, TOUCH_MIN, TOUCH_MAX)); write('touch', String(v)); return v; };

/** 15초 연습을 했거나 건너뛰었는지. 예전에 하신 분은 새 돌(튕김돌·흐름돌)이 나오는 채보를 처음 열 때만 한 번 더 보여요. */
export const knowsPlay = (moves: boolean) => read('practice') === '2' || (!moves && (read('practice') !== null || read('touch') !== null));
export const setKnowsPlay = () => write('practice', '2');
/** 박자를 한 번이라도 맞췄는지: 새 돌을 익히러 온 연습은 그 값을 건드리지 않아요. */
export const hasTouch = () => read('touch') !== null;

export function getDiff(): Diff { const v = read('diff') as Diff; return DIFFS.includes(v) ? v : 'normal'; }
export const setDiff = (d: Diff) => write('diff', d);

/** 마지막으로 고른 음반 */
export const getSong = () => read('song');
export const setSong = (id: string) => write('song', id);

export const getTick = () => read('tick') !== '0';
export const setTick = (on: boolean) => write('tick', on ? '1' : '0');

/** 웹 진동이 있는 기기인지 (아이폰 브라우저에는 없어요). */
export const canBuzz = () => 'vibrate' in navigator && window.matchMedia('(pointer: coarse)').matches;
export const getBuzz = () => read('buzz') !== '0';
export const setBuzz = (on: boolean) => write('buzz', on ? '1' : '0');

export type Best = { score: number; acc: number; grade: Grade };
export function getBest(key: string): Best | null { try { return JSON.parse(read(`best_${key}`) ?? 'null') as Best | null; } catch { return null; } }
/** 더 높으면 남기고 true. */
export function keepBest(key: string, b: Best): boolean { const old = getBest(key); if (b.score <= (old?.score ?? 0)) return false; write(`best_${key}`, JSON.stringify(b)); return true; }
