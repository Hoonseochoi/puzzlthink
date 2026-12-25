// Moves of the game being played, for games whose state keeps only the last one (rooms of 뒤집기 오목, 레이저 장기, 컬러 링크
// 대결, 나인 멘스 모리스, and the finished rounds of 3층 오목). Each move is kept under its number as this browser sees it,
// with a copy in sessionStorage so a refresh in the middle of a game does not lose the start.
// A move that never arrived here leaves a hole: takeParts then answers null and no replay is saved, never a wrong one.
import { useEffect } from 'react';

const PREFIX = 'puzzlthink_moves:';
const KEEP = 12; // games remembered in this tab
const mem = new Map<string, unknown[]>();

function load(key: string): unknown[] {
  let list = mem.get(key);
  if (!list) {
    try { const saved = JSON.parse(sessionStorage.getItem(PREFIX + key) ?? '[]'); list = Array.isArray(saved) ? saved : []; } catch { list = []; }
    mem.set(key, list);
    if (mem.size > KEEP) {
      const old = mem.keys().next().value!;
      mem.delete(old);
      try { sessionStorage.removeItem(PREFIX + old); } catch { /* storage optional */ }
    }
  }
  return list;
}

/** Move number `no` (1-based) of the game `key`. */
export function keepPart(key: string, no: number, part: unknown) {
  const list = load(key);
  if (JSON.stringify(list[no - 1]) === JSON.stringify(part)) return;
  list[no - 1] = part;
  try { sessionStorage.setItem(PREFIX + key, JSON.stringify(list)); } catch { /* storage optional */ }
}

/** Moves 1…n of the game `key`, or null when one of them is missing. */
export function takeParts<T>(key: string, n: number): T[] | null {
  const list = load(key);
  const out: T[] = [];
  for (let i = 0; i < n; i++) { const part = list[i]; if (part === undefined || part === null) return null; out.push(part as T); }
  return out;
}

type Seq = { s: string; p: unknown };
/** For a state without a move number: a part is added whenever `sig` differs from the last one. The reader has to check that nothing is missing. */
export function useSeqLog(key: string | null, sig: string, part: unknown, opening = false) {
  useEffect(() => {
    if (!key || part === null || part === undefined) return;
    const list = load(key) as Seq[];
    if (list.at(-1)?.s === sig) return;
    if (opening) list.length = 0; // the first position of a new game in the same room
    keepPart(key, list.length + 1, { s: sig, p: part });
  });
}
export const takeSeq = <T>(key: string): T[] => (load(key) as Seq[]).map((x) => x.p as T);

/** Keeps the latest move of a game each time the state changes. Call it above the effect that reports the result. */
export function useMoveLog(key: string | null, no: number, part: unknown) {
  useEffect(() => { if (key && no > 0 && part !== null && part !== undefined) keepPart(key, no, part); });
}
