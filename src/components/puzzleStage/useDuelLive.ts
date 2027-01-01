'use client';
// 대결 중에 서로의 점수를 주고받는 길. 방(useRealtimeRoom)을 거치지 않고 둘이 바로 주고받아요: 방은 한 번 바뀔 때마다 통째로 저장하고 다시 보내서, 치는 중에 쓰기에는 무거워요.
// 1초에 두세 번만 보내고, 받은 쪽에서 부드럽게 이어 그려요.
import { useEffect, useState } from 'react';
import { cleanTick, type DuelTick } from '@/lib/stage/duel';
import type { Judge } from '@/lib/stage/play';
import { getSupabase } from '@/lib/supabase';

/** 이보다 자주 보내지 않아요 (ms). */
const GAP = 400;

/** 친구의 지금. 매 프레임 읽는 값이라 React 상태로 두지 않아요. */
export class Rival {
  tick: DuelTick = { s: 0, c: 0, f: false, n: 0, j: null, a: 1 };
  /** 화면에 보여 주는 점수: 받은 점수를 부드럽게 따라가요 */
  score = 0;
  /** 마지막 판정과 그게 온 때 (performance.now) */
  judge: Judge | null = null; judgedAt = -1e9;
  hear(t: DuelTick, real: number) {
    if (t.n < this.tick.n || t.s < this.tick.s) return; // 늦게 온 옛 소식
    if (t.n > this.tick.n) { this.judge = t.j; this.judgedAt = real; }
    this.tick = t;
  }
  ease(dt: number) { this.score += (this.tick.s - this.score) * (1 - Math.exp(-6 * Math.min(0.5, dt))); if (this.tick.s - this.score < 1) this.score = this.tick.s; }
}

export class DuelLine {
  rival = new Rival();
  private send: ((t: DuelTick) => void) | null = null;
  private at = 0;
  private n = -1;
  /** 지금 내 점수. 매 프레임 불러도 돼요: 바뀌었을 때, 너무 잦지 않게만 보내요. */
  tell(t: DuelTick, now = false) {
    const real = performance.now();
    if (!this.send || (!now && (real - this.at < GAP || t.n === this.n))) return;
    this.at = real; this.n = t.n; this.send(t);
  }
  /** 대결 하나의 길을 열어요. 돌려주는 함수를 부르면 닫아요. */
  open(duel: string, me: string): () => void {
    this.rival = new Rival(); this.at = 0; this.n = -1;
    const supabase = getSupabase();
    if (!supabase) return () => {};
    const channel = supabase.channel(`puzzle-stage-live-${duel}`, { config: { broadcast: { self: false } } });
    channel.on('broadcast', { event: 't' }, ({ payload }) => { const t = cleanTick(payload?.t); if (t && payload?.from !== me) this.rival.hear(t, performance.now()); });
    channel.subscribe((status) => { this.send = status === 'SUBSCRIBED' ? (t) => { void channel.send({ type: 'broadcast', event: 't', payload: { from: me, t } }); } : null; });
    return () => { this.send = null; void supabase.removeChannel(channel); };
  }
}
/** `duel`: 대결 하나의 이름표. 없으면 아무것도 열지 않아요. */
export function useDuelLive(duel: string | null, me: string | undefined): DuelLine {
  const [line] = useState(() => new DuelLine());
  useEffect(() => (duel && me ? line.open(duel, me) : undefined), [line, duel, me]);
  return line;
}
