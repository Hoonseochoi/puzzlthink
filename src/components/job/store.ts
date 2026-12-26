'use client';

// 취업띵크 records live only in this browser: the last result of each practice question, and a mock exam in progress.
import type { JobQ, JobSetId } from '@/content/job/types';

const KEY = 'puzzlthink:job:v1';
export type JobRecord = { /** 1 = right the last time. */ r: 0 | 1; /** Seconds it took. */ s: number };
type Store = Partial<Record<JobSetId, Record<string, JobRecord>>>;

const read = <T,>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null; } catch { return null; } };
const write = (key: string, v: unknown) => { try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage blocked: practice still works */ } };

let cache: Store | null = null;
const EMPTY: Store = {};
const listeners = new Set<() => void>();
export const jobRecords = { get: (): Store => (cache ??= read<Store>(KEY) ?? {}), server: () => EMPTY, subscribe: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; } };
function save(next: Store) { cache = next; write(KEY, next); listeners.forEach((f) => f()); }
export function recordAnswer(set: JobSetId, id: string, right: boolean, sec: number) {
  const all = jobRecords.get();
  save({ ...all, [set]: { ...all[set], [id]: { r: right ? 1 : 0, s: Math.round(sec) } } });
}
export const clearRecords = () => save({});

/** A mock in progress or finished. Times are epoch ms, so a reload does not stop the clock. */
export type MockState = { sec: number; endsAt: number; ans: Record<string, number>; spent: Record<string, number>; used: number[]; flag: string[]; done: boolean; at: string; /** The run on the server, for a signed-in member. */ run?: string };
const mockKey = (id: string) => `puzzlthink:job:mock:${id}`;
export const loadMock = (id: string) => read<MockState>(mockKey(id));
export const saveMock = (id: string, s: MockState | null) => write(mockKey(id), s);

/** Finished mocks on this browser, newest first, for 기록실 (guests have only these). */
export type MockDone = { mock: string; at: string; score: number; total: number; sections: number[]; sec: number };
const DONE_KEY = 'puzzlthink:job:mocks';
export const mockHistory = () => read<MockDone[]>(DONE_KEY) ?? [];
export const addMockDone = (d: MockDone) => write(DONE_KEY, [d, ...mockHistory()].slice(0, 30));

export const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
/** A client-made shuffle that keeps questions of one group together. */
export function shuffled(qs: JobQ[], seed: number): JobQ[] {
  let x = seed >>> 0 || 1;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const groups: JobQ[][] = [];
  for (const q of qs) { const last = groups.at(-1); if (q.group && last?.[0].group === q.group) last.push(q); else groups.push([q]); }
  for (let i = groups.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [groups[i], groups[j]] = [groups[j], groups[i]]; }
  return groups.flat();
}
