"use client";

// One 퍼즐 크라임 run, for any episode: resume the saved run (the server hands back every reveal) or start one, keep the
// active-time clock, try a code, buy a hint, and keep the episode's own notebook in this browser (client.ts, one save
// per episode). The episode screens draw on top of it. EP.1's game still carries its own copy of this flow
// (components/missingStudy/MissingStudyGame); it can move onto this hook once EP.2 has proved it.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { walletChanged } from '@/lib/pieceWallet';
import type { CharId, HintTarget, LockId, Reveal } from './types';
import { type LocalSave, type MsState, type WordScore, emptySave, loadSave, msHint, msPing, msStart, msState, msPair, msTry, writeSave } from './client';
import { say } from './say';

export type LockFeedback = 'idle' | 'busy' | 'wrong' | 'open' | 'slow';
/** Someone's word on a wrong pick, as the server tells it when it marks the pick wrong (ms_try `react`). */
export type TriedWord = { who: CharId; text: string };
/** A try as a sheet sees it: the verdict, and on a wrong pick the word the server said on it, if any. */
export type Tried = { fb: LockFeedback; react?: TriedWord };

/** A run worth asking about: something solved, found or combined, or more than a minute played. */
export const hasProgress = (s: MsState) => s.solved.length > 0 || s.found.length > 0 || (s.deductions?.length ?? 0) > 0 || s.active_ms > 60_000;

export function useCrimeRun(episode: string, opts: { onReveal?: (lock: LockId, reveal: Reveal) => void } = {}) {
  const { user, ready } = useAuth();
  const [save, setSaveState] = useState<LocalSave>(() => (typeof window === 'undefined' ? emptySave() : loadSave(episode)));
  const [st, setSt] = useState<MsState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [askResume, setAskResume] = useState(false);
  const [clockMs, setClockMs] = useState(0);
  const syncedAt = useRef(0);
  const stRef = useRef<MsState | null>(null);
  useEffect(() => { stRef.current = st; }, [st]);
  const onReveal = useRef(opts.onReveal);
  useEffect(() => { onReveal.current = opts.onReveal; }, [opts.onReveal]);

  const setSave = useCallback((f: (s: LocalSave) => LocalSave) => setSaveState((prev) => {
    const next = f(prev);
    if (next !== prev) writeSave(next, episode);
    return next;
  }), [episode]);

  /** Cards into the notebook (new ones get the red dot). */
  const collect = useCallback((ids: string[]) => {
    if (!ids.length) return;
    setSave((p) => {
      const add = ids.filter((id, i) => !p.clues.includes(id) && ids.indexOf(id) === i);
      return add.length ? { ...p, clues: [...p.clues, ...add], fresh: [...p.fresh, ...add] } : p;
    });
  }, [setSave]);

  const take = useCallback((s: MsState) => {
    setSt(s); syncedAt.current = Date.now(); setClockMs(s.active_ms + s.penalty_ms);
    // a notebook this browser does not have (another device, storage cleared): take back what the server knows of
    setSave((p) => {
      const revealed = Object.values(s.reveals ?? {}).flatMap((r) => [...(r?.grant ?? []), ...(r?.clues ?? []).map((c) => c.id)]);
      const lost = p.run !== s.run;
      const known = [...(lost ? [...(s.found ?? []), ...revealed] : []), ...(s.deductions ?? []).map((c) => c.id)];
      const add = known.filter((id, i) => !p.clues.includes(id) && known.indexOf(id) === i);
      if (!lost && !add.length) return p;
      const base = lost ? { ...emptySave(), letter: p.letter, tips: p.tips } : p;
      return { ...base, run: s.run, clues: [...base.clues, ...add] };
    });
  }, [setSave]);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    (async () => {
      const saved = loadSave(episode);
      if (saved.run) {
        const { data } = await msState(saved.run);
        if (!alive) return;
        if (data) { take(data); if (!data.finished && hasProgress(data)) setAskResume(true); return; }
      }
      const { data, error: e } = await msStart(episode, false);
      if (!alive) return;
      if (data) { take(data); if (!data.finished && hasProgress(data)) setAskResume(true); }
      else if (e === 'puzzle_crime_locked') setLocked(true);
      else setError(e === 'offline' ? say('서버에 연결할 수 없어요. 잠시 후 다시 열어 주세요.') : say('게임을 불러오지 못했어요. 새로고침해 주세요.'));
    })();
    return () => { alive = false; };
  }, [ready, user?.id, episode, take]);

  // Active time: the clock ticks here, a ping every 45 s while the page is in front (the server counts gaps of at
  // most 2 minutes).
  useEffect(() => {
    if (!st || st.finished) return;
    const t = window.setInterval(() => {
      const cur = stRef.current;
      const base = cur ? cur.active_ms + cur.penalty_ms : 0;
      setClockMs((prev) => Math.max(prev, base + Math.min(Date.now() - syncedAt.current, 120_000)));
      if (cur && document.visibilityState === 'visible' && Date.now() - syncedAt.current > 45_000) {
        syncedAt.current = Date.now();
        void msPing(cur.run).then(({ data }) => { if (data) setSt((p) => (p ? { ...p, ...data } : p)); });
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [st?.run, st?.finished]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Read the run again (after a move the screen did not apply itself). */
  const refresh = useCallback(async () => {
    const cur = stRef.current;
    if (!cur) return;
    const { data } = await msState(cur.run);
    if (data) { setSt(data); syncedAt.current = Date.now(); }
  }, []);

  const tryLock = useCallback(async (lock: LockId, code: string): Promise<{ fb: LockFeedback; error?: string; score?: WordScore; react?: TriedWord }> => {
    const cur = stRef.current;
    if (!cur) return { fb: 'idle' };
    const { data, error: e } = await msTry(cur.run, lock, code);
    if (!data) return { fb: 'idle', error: e === 'offline' ? say('연결이 끊겼어요') : say('다시 시도해 주세요') };
    syncedAt.current = Date.now();
    if (data.error === 'slow') return { fb: 'slow' };
    if (data.error) return { fb: 'idle', error: data.error === 'locked' ? say('아직 열 수 없어요') : say('다시 시도해 주세요') };
    if (!data.ok) { setSt((p) => (p ? { ...p, tokens: data.tokens, penalty_ms: data.penalty_ms, wrongs: data.wrongs ?? p.wrongs } : p)); return { fb: 'wrong', score: data.score, react: data.react ?? undefined }; }
    const reveal = data.reveal ?? {};
    setSt((p) => (p ? { ...p, tokens: data.tokens, penalty_ms: data.penalty_ms, solved: p.solved.includes(lock) ? p.solved : [...p.solved, lock], reveals: { ...p.reveals, [lock]: reveal } } : p));
    if (!data.again) { collect(reveal.grant ?? []); onReveal.current?.(lock, reveal); }
    // a solved lock can open statements, sealed cards and the culprit's moves: read the run again
    void refresh();
    return { fb: 'open' };
  }, [collect, refresh]);

  /** EP.3: two cards put together. 'open' with the pair's id, or 'miss' (nothing counted). */
  const pair = useCallback(async (a: string, b: string): Promise<{ fb: 'open' | 'miss' | 'idle'; lock?: string; again?: boolean; error?: string }> => {
    const cur = stRef.current;
    if (!cur) return { fb: 'idle' };
    const { data, error: e } = await msPair(cur.run, a, b);
    if (!data) return { fb: 'idle', error: e === 'offline' ? say('연결이 끊겼어요') : say('다시 시도해 주세요') };
    syncedAt.current = Date.now();
    if (!data.ok || !data.lock) return { fb: data.error ? 'idle' : 'miss', error: data.error ? say('다시 시도해 주세요') : undefined };
    const lock = data.lock as LockId;
    const reveal = data.reveal ?? {};
    setSt((p) => (p ? { ...p, solved: p.solved.includes(lock) ? p.solved : [...p.solved, lock], reveals: { ...p.reveals, [lock]: reveal } } : p));
    if (!data.again) { collect(reveal.grant ?? []); onReveal.current?.(lock, reveal); }
    void refresh();
    return { fb: 'open', lock, again: !!data.again };
  }, [collect, refresh]);

  const buyHint = useCallback(async (target: HintTarget, tier: number, pay: 'token' | 'piece'): Promise<string | null> => {
    const cur = stRef.current;
    if (!cur) return say('다시 시도해 주세요');
    const { data } = await msHint(cur.run, target, tier, pay);
    if (!data) return say('다시 시도해 주세요');
    if (!data.ok) return ({ tokens: say('돋보기가 모자라요'), funds: say('피스가 모자라요'), signin: say('로그인하면 피스로 살 수 있어요'), order: say('앞 단계를 먼저 보세요') } as Record<string, string>)[data.error as string] ?? say('다시 시도해 주세요');
    setSt((p) => (p ? { ...p, tokens: data.tokens, hints: { ...p.hints, [target]: data.texts ?? [] } } : p));
    if (pay === 'piece') walletChanged();
    return null;
  }, []);

  /** 처음부터: a new run, a clean notebook (the tips already shown stay). */
  const restart = useCallback(async () => {
    const { data } = await msStart(episode, true);
    if (!data) return false;
    setSave((p) => ({ ...emptySave(), run: data.run, tips: p.tips, letter: p.letter }));
    take(data); setAskResume(false);
    return true;
  }, [episode, setSave, take]);

  return { st, patch: setSt, refresh, save, setSave, error, locked, askResume, setAskResume, clockMs, collect, tryLock, pair, buyHint, restart, member: !!user };
}
