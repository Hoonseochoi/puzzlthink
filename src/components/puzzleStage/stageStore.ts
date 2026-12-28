// 이 브라우저에 남기는 것: 박자 맞추기 값, 노트 속도, 치는 소리, 내 최고 기록.
import type { Grade } from '@/lib/stage/play';

const P = 'puzzlthink_stage_';
const read = (k: string) => { try { return localStorage.getItem(P + k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(P + k, v); } catch { /* 비공개 창 */ } };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 손가락·터치 지연 (ms). null = 아직 재지 않았어요. */
export function getTouch(): number | null { const v = read('touch'); return v === null || !Number.isFinite(Number(v)) ? null : Number(v); }
export const TOUCH_MIN = -100, TOUCH_MAX = 350;
export const setTouch = (ms: number) => { const v = Math.round(clamp(ms, TOUCH_MIN, TOUCH_MAX)); write('touch', String(v)); return v; };

export const SPEED_MIN = 1, SPEED_MAX = 4;
export function getSpeed() { const v = Number(read('speed')); return v >= SPEED_MIN && v <= SPEED_MAX ? v : 2; }
export const setSpeed = (v: number) => { const s = Math.round(clamp(v, SPEED_MIN, SPEED_MAX) * 10) / 10; write('speed', String(s)); return s; };

export const getTick = () => read('tick') !== '0';
export const setTick = (on: boolean) => write('tick', on ? '1' : '0');

export type Best = { score: number; acc: number; grade: Grade };
export function getBest(key: string): Best | null { try { return JSON.parse(read(`best_${key}`) ?? 'null') as Best | null; } catch { return null; } }
/** 더 높으면 남기고 true. */
export function keepBest(key: string, b: Best): boolean { const old = getBest(key); if (old && old.score >= b.score) return false; write(`best_${key}`, JSON.stringify(b)); return true; }
