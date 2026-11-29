"use client";

// Browser side of 「사라진 퍼즐 작가의 서재」: the ms_* calls (20271211000000_missing_study.sql) and the local save.
// The server keeps the run (what is solved, tokens, hints, time); the browser keeps only the run id and what the
// player looked at, pinned and read, so a reload or another day resumes where they left off.
import { getSupabase } from '@/lib/supabase';
import type { CharId, Ending, HintTarget, LockId, Reveal } from './types';

export type MsResult = {
  ending: 'true' | 'normal' | 'bad';
  bonus: boolean;
  score: number;
  time_ms: number;
  tokens: number;
  ranked: boolean;
  rank: number | null;
  answers: { culprit: string; motive: string; place: string; drawer: string };
  script: Ending;
  bonus_script: Ending['bonus'] | null;
};
export type MsState = {
  run: string;
  episode: string;
  member: boolean;
  tokens: number;
  solved: LockId[];
  found: string[];
  hints: Partial<Record<HintTarget, string[]>>;
  tiers: Partial<Record<HintTarget, number>>;
  wrongs: Partial<Record<LockId, number>>;
  active_ms: number;
  penalty_ms: number;
  reveals: Partial<Record<LockId, Reveal>>;
  finished: boolean;
  result: MsResult | null;
};
export type TryResult = { ok: boolean; error?: string; again?: boolean; reveal?: Reveal; tokens: number; penalty_ms: number; wrongs?: Partial<Record<LockId, number>> };
export type HintResult = { ok: boolean; error?: 'run' | 'target' | 'order' | 'tokens' | 'signin' | 'funds' | 'done'; texts?: string[]; tokens: number; pieces?: number | null };
export type RankRow = { rank: number; nickname: string; avatar_url: string | null; score: number; time_ms: number; ending: string; is_me: boolean };

async function call<T>(name: string, args: Record<string, unknown>): Promise<{ data: T | null; error: string | null }> {
  const supabase = getSupabase();
  if (!supabase) return { data: null, error: 'offline' };
  const { data, error } = await supabase.rpc(name, args);
  if (error) return { data: null, error: error.message };
  const d = data as { error?: string } | null;
  if (d && typeof d === 'object' && !Array.isArray(d) && typeof d.error === 'string' && !('ok' in d)) return { data: null, error: d.error };
  return { data: data as T, error: null };
}

export const msStart = (episode: string, fresh: boolean) => call<MsState>('ms_start', { p_episode: episode, p_fresh: fresh });
export const msState = (run: string) => call<MsState>('ms_state', { p_run: run });
export const msPing = (run: string) => call<{ active_ms: number; penalty_ms: number }>('ms_ping', { p_run: run });
export const msTry = (run: string, lock: LockId, code: string) => call<TryResult>('ms_try', { p_run: run, p_lock: lock, p_code: code });
export const msFound = (run: string, clue: string) => call<{ ok: boolean; again?: boolean; tokens: number }>('ms_found', { p_run: run, p_clue: clue });
export const msHint = (run: string, target: HintTarget, tier: number, pay: 'token' | 'piece') => call<HintResult>('ms_hint', { p_run: run, p_target: target, p_tier: tier, p_pay: pay });
export const msReport = (run: string, a: { culprit: string; motive: string; place: string; drawer: string }) =>
  call<MsResult>('ms_report', { p_run: run, p_culprit: a.culprit, p_motive: a.motive, p_place: a.place, p_drawer: a.drawer });
export const msRanking = (episode: string, limit = 20) => call<RankRow[]>('ms_ranking', { p_episode: episode, p_limit: limit });

// ── Local save ───────────────────────────────────────────────────────────────────────────────────────────────────

export type LocalSave = {
  v: 1;
  run: string | null;
  /** Clue cards collected (shown in the notebook), in order found. */
  clues: string[];
  /** Cards not opened in the notebook yet (the red dot). */
  fresh: string[];
  /** Pins on the suspect board: clue → suspect. */
  pins: Record<string, CharId>;
  /** Study spots looked at (unvisited ones glow after a while). */
  seen: string[];
  /** Intro letter read. */
  letter: boolean;
  /** Tutorial bubbles already shown. */
  tips: string[];
  /** Where the player was (서재 · 휴대폰 · 사건 노트), so a reload lands there again. */
  tab?: 'study' | 'phone' | 'notebook';
  /** The report's picks while the player is still choosing. */
  draft?: { culprit?: string; motive?: string; place?: string; drawer?: string };
};

const KEY = 'puzzlthink:missing-study:ep1';
export const emptySave = (): LocalSave => ({ v: 1, run: null, clues: [], fresh: [], pins: {}, seen: [], letter: false, tips: [] });
export function loadSave(): LocalSave {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptySave();
    const s = JSON.parse(raw) as LocalSave;
    return s && s.v === 1 ? { ...emptySave(), ...s } : emptySave();
  } catch { return emptySave(); }
}
export function writeSave(s: LocalSave) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked: play goes on */ }
}

export const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
};
