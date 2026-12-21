"use client";

// 퍼즐 스너그 대결: what the others look like while you race. Their boards stay hidden; each one is a little planet in
// orbit with the share of cells they have covered (the server's count, snug_bt_*). The leader burns. Crossing 50 / 80 /
// 90 % and finishing light it up (glow, sparks, a heartbeat, a galaxy burst).
import { Flame } from 'lucide-react';
import type { Letter } from '@/lib/snug';
import { fmtMs } from '@/lib/snug';
import type { BattleSeat, BattleView } from '@/lib/snugApi';
import { Ball, SnugDefs } from './SnugArt';

/** Each seat's planet (and colour). */
export const SEAT_PLANET: Letter[] = ['h', 'k', 'j', 'g'];
export const SEAT_COLOR = ['#ff7fb4', '#45d6f5', '#f0c060', '#2fd08f'];

export const pctOf = (s: BattleSeat, total: number) => (s.ms !== null ? 100 : total ? Math.min(99, Math.floor((s.filled / total) * 100)) : 0);
export type Tier = 0 | 50 | 80 | 90 | 100;
export const tierOf = (pct: number): Tier => (pct >= 100 ? 100 : pct >= 90 ? 90 : pct >= 80 ? 80 : pct >= 50 ? 50 : 0);

/** Who leads right now: the first finisher, else the most cells covered (the one who got there first). Null at 0. */
export function leaderOf(v: BattleView | null): number | null {
  if (!v) return null;
  const live = v.seats.filter((s) => !s.gaveUp);
  const done = live.filter((s) => s.ms !== null).sort((a, b) => a.ms! - b.ms!);
  if (done.length) return done[0].seat;
  const best = [...live].filter((s) => s.filled > 0).sort((a, b) => b.filled - a.filled || (a.at ?? 0) - (b.at ?? 0))[0];
  return best ? best.seat : null;
}

/** One rival: ring of progress around their planet, the flame if they lead. `pop` replays the burst when it changes. */
export function Satellite({ s, total, leader, pop, compact = false, me = false, labels }: {
  s: BattleSeat; total: number; leader: boolean; pop: number; compact?: boolean; me?: boolean;
  labels: { gaveUp: string; me: string; tier: (t: Tier) => string };
}) {
  const pct = pctOf(s, total);
  const tier = tierOf(pct);
  const size = compact ? 58 : 84;
  const R = 44, C = 2 * Math.PI * R;
  const color = SEAT_COLOR[s.seat % 4];
  const gid = `pss${s.seat}`;
  return (
    <div className={`ps-sat ps-sat-${tier} relative flex min-w-0 flex-col items-center rounded-[20px] border px-1.5 pb-2 pt-2 ${s.gaveUp ? 'opacity-45 grayscale' : ''} ${me ? 'border-[#b49bff]/45 bg-[#1a1450]/70' : 'border-white/10 bg-[#0a0d2c]/80'}`}
      style={{ ['--ps-c' as string]: color }} data-seat={s.seat} data-pct={pct}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r={R} fill="none" stroke="rgba(255,255,255,0.09)" strokeWidth="6" />
          <circle cx="50" cy="50" r={R} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(C * pct) / 100} ${C}`}
            className="transition-[stroke-dasharray] duration-500" style={{ filter: tier >= 80 ? `drop-shadow(0 0 4px ${color})` : undefined }} />
        </svg>
        <svg key={pop} viewBox="0 0 100 100" className={`absolute inset-[14%] h-[72%] w-[72%] ${pop ? 'ps-sat-hit' : ''}`} aria-hidden>
          <SnugDefs gid={gid} letters={[SEAT_PLANET[s.seat % 4]]} />
          <Ball p={SEAT_PLANET[s.seat % 4]} x={50} y={50} r={44} gid={gid} />
        </svg>
        {tier === 100 && <span aria-hidden className="ps-sat-galaxy pointer-events-none absolute -inset-3 rounded-full" />}
        {tier >= 80 && tier < 100 && <span aria-hidden className="ps-sat-sparks pointer-events-none absolute -inset-2" />}
        {leader && (
          <span className="ps-flame absolute -right-1.5 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[radial-gradient(circle_at_50%_70%,#ffde59,#ff7a1a_55%,#d4142c)] shadow-[0_0_14px_rgba(255,122,26,0.8)]" aria-label="leader">
            <Flame size={15} className="fill-[#fff3b0] text-[#fff3b0]" />
          </span>
        )}
      </div>
      <p className="mt-1 w-full truncate text-center text-[11.5px] font-black text-white">{s.name}{me ? ` (${labels.me})` : ''}</p>
      <p className={`font-mono font-black leading-none ${compact ? 'text-[17px]' : 'text-[22px]'}`} style={{ color: tier >= 50 ? color : '#ffffffcc' }}>
        {s.gaveUp ? '—' : s.ms !== null ? fmtMs(s.ms) : `${pct}%`}
      </p>
      <p className="mt-0.5 h-3.5 text-[10px] font-black text-white/45">{s.gaveUp ? labels.gaveUp : tier ? labels.tier(tier) : ''}</p>
    </div>
  );
}

/** My own progress over the board: a bar in my colour with the same tiers. */
export function MyBar({ s, total, leader, label }: { s: BattleSeat; total: number; leader: boolean; label: string }) {
  const pct = pctOf(s, total);
  const color = SEAT_COLOR[s.seat % 4];
  return (
    <div className={`ps-mybar ps-sat-${tierOf(pct)} relative flex items-center gap-2 rounded-full border border-white/10 bg-[#0a0d2c]/80 px-3 py-1.5`} style={{ ['--ps-c' as string]: color }}>
      {leader && <Flame size={15} className="ps-flame shrink-0 fill-[#ffb03a] text-[#ff7a1a]" aria-label="leader" />}
      <span className="shrink-0 text-[11.5px] font-black text-white/75">{label}</span>
      <span className="relative h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10">
        <span className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-500" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, #ffffff)` }} />
      </span>
      <span className="w-11 shrink-0 text-right font-mono text-[13px] font-black" style={{ color }}>{s.ms !== null ? '100%' : `${pct}%`}</span>
    </div>
  );
}
