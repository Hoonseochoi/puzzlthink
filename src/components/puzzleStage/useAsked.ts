'use client';
// 서버에 묻고 1분 동안 기억해요. 답이 어느 물음의 것인지 함께 둬서, 음반을 빨리 넘겨도 다른 음반의 순위가 보이지 않아요.
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';

const KEEP = 60_000, kept = new Map<string, { at: number; v: unknown }>();
const peek = <T,>(id: string) => { const k = kept.get(id); return k && Date.now() - k.at < KEEP ? (k.v as T) : undefined; };
/** 한 판을 올렸거나 하면 다시 물어요. */
export const forgetAsked = () => kept.clear();

/** undefined = 묻는 중, null = 못 받음. `wait`: 이만큼 머물러야 물어요 (ms). */
export function useAsked<T>(key: string, ask: () => Promise<T | null>, wait = 0): [T | null | undefined, () => void] {
  const uid = useAuth().user?.id ?? '', [n, again] = useState(0), id = `${uid}|${key}`, now = `${id}#${n}`, [got, setGot] = useState<{ now: string; v: T | null } | null>(null);
  useEffect(() => {
    let on = true;
    const had = peek<T>(id), show = (v: T | null) => { if (on) setGot({ now, v }); };
    const timer = window.setTimeout(() => { if (had !== undefined) show(had); else void ask().then((v) => { if (v !== null) kept.set(id, { at: Date.now(), v }); show(v); }); }, had !== undefined ? 0 : wait);
    return () => { on = false; window.clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `now` says what is asked
  }, [now]);
  return [got?.now === now ? got.v : undefined, () => again((x) => x + 1)];
}
