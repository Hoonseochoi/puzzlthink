"use client";

// The buttons under a finished friend match: 「다시 하기」 | 「다른 게임 고르기」 for the host, one short line for the guests,
// and from the third match on who won how many (src/lib/roomNext.ts). ResultActions uses the same parts.
import { useSyncExternalStore, type ReactNode } from 'react';
import { useLocale } from 'next-intl';
import { LayoutGrid, Loader2, RotateCcw } from 'lucide-react';
import { roomNextActions, roomNextServer, roomNextSnapshot, scoreOf, subscribeRoomNext } from '@/lib/roomNext';
import HomeButton from './ui/HomeButton';

export const useRoomNext = () => useSyncExternalStore(subscribeRoomNext, roomNextSnapshot, roomNextServer);

const COPY = {
  ko: {
    again: '다시 하기', other: '다른 게임 고르기', alone: '친구가 있어야 고를 수 있어요',
    wait: '방장이 다시 하거나 다른 게임을 고르면 같이 넘어가요',
    score: (n: number) => `같이 한 ${n}판`, wins: (n: number) => `${n}승`, draws: (n: number) => `비김 ${n}`,
  },
  en: {
    again: 'Play again', other: 'Another game', alone: 'You need a friend here to pick',
    wait: 'When the host replays or picks another game, you go along',
    score: (n: number) => `${n} games together`, wins: (n: number) => (n === 1 ? '1 win' : `${n} wins`), draws: (n: number) => (n === 1 ? '1 draw' : `${n} draws`),
  },
};
const useCopy = () => COPY[useLocale() === 'en' ? 'en' : 'ko'];

/** 「다른 게임 고르기」 (the host of a friend room whose match is over; nothing for anyone else). */
export function OtherGameButton({ className }: { className: string }) {
  const c = useCopy();
  const snap = useRoomNext();
  if (!snap?.on || !snap.isHost) return null;
  const alone = snap.people.length < 2;
  return (
    <button type="button" data-room-other disabled={alone || !!snap.moving} title={alone ? c.alone : undefined} onClick={() => roomNextActions()?.setPicking(true)} className={`${className} whitespace-nowrap disabled:opacity-40`}>
      {snap.moving ? <Loader2 size={14} className="shrink-0 animate-spin" /> : <LayoutGrid size={14} className="shrink-0" />}{c.other}
    </button>
  );
}

/** The two buttons (host) or the line that says what comes next (guest). `primary` and `second` dress them like the screen's own. */
export function RoomNextButtons({ onAgain, primary, second, busy = false, disabled = false, waitClass = 'text-white/65' }: {
  onAgain?: () => void; primary: string; second: string; busy?: boolean; disabled?: boolean; waitClass?: string;
}) {
  const c = useCopy();
  const snap = useRoomNext();
  if (!onAgain) return <p data-room-wait className={`text-balance break-keep text-center text-xs leading-5 ${waitClass}`}>{c.wait}</p>;
  return (
    <div className="grid grid-cols-2 gap-2">
      <button type="button" data-room-again disabled={busy || disabled || !!snap?.moving} onClick={onAgain} className={`${primary} whitespace-nowrap`}>{busy ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}{c.again}</button>
      <OtherGameButton className={second} />
    </div>
  );
}

/** One go-stone for each match won, the newest results on the right; past five the number alone says it. */
const Stones = ({ n }: { n: number }) => (
  <span aria-hidden className="flex shrink-0 gap-[3px]">
    {Array.from({ length: n > 5 ? 0 : n }, (_, i) => <span key={i} className="h-3 w-3 rounded-full" style={{ background: 'radial-gradient(circle at 35% 30%, #fff 0 18%, #ece7da 55%, #b9b2a1 100%)', boxShadow: '0 1px 2px rgba(0,0,0,.5)' }} />)}
  </span>
);

/** Who won how many, in this room and the ones before it: a small card after the third match, one line after that. */
export function RoomScore({ className = '' }: { className?: string }) {
  const c = useCopy();
  const snap = useRoomNext();
  const score = snap?.on && snap.phase === 'over' ? scoreOf(snap) : null;
  if (!score) return null;
  const draws = score.draws > 0 && <span className="whitespace-nowrap text-white/60">{c.draws(score.draws)}</span>;
  if (score.games > 3) {
    return (
      <p data-room-score="line" className={`flex flex-wrap items-center justify-center gap-x-3 gap-y-0.5 rounded-[12px] bg-[#1b2422] px-3 py-2 text-[12px] font-bold text-white ${className}`}>
        <span className="whitespace-nowrap text-white/60">{c.score(score.games)}</span>
        {score.rows.map((row) => <span key={row.id} className="flex min-w-0 max-w-full items-center gap-1"><span className="truncate">{row.name}</span><b className="shrink-0 whitespace-nowrap text-[#ffd36e]">{c.wins(row.wins)}</b></span>)}
        {draws}
      </p>
    );
  }
  return (
    <section data-room-score="card" className={`rounded-[14px] bg-[#1b2422] px-4 py-3 text-left text-[13px] font-bold text-white ${className}`}>
      <p className="flex items-center justify-between text-[11px] text-white/60"><span>{c.score(score.games)}</span>{draws}</p>
      <ul className="mt-1.5 space-y-1">
        {score.rows.map((row) => (
          <li key={row.id} className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate">{row.name}</span><Stones n={row.wins} /><b className="min-w-[30px] shrink-0 whitespace-nowrap text-right text-[#ffd36e]">{c.wins(row.wins)}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * For the screens with a 다시 하기 of their own: put it inside (`children`). A friend room shows the two buttons instead;
 * open matches keep what is inside. `onAgain`: what 다시 하기 does, for the host only. `home`: the screen has a
 * 홈으로 beside 다시 하기 (its classes), which moves to its own row.
 */
export default function RoomAgain({ onAgain, busy, disabled, size = 'py-3', home, children }: {
  onAgain?: () => void; busy?: boolean; disabled?: boolean; size?: string; home?: string; children: ReactNode;
}) {
  const snap = useRoomNext();
  if (!snap?.on) return <>{children}</>;
  const look = 'inline-flex items-center justify-center gap-1.5 rounded-md px-2 text-xs font-extrabold transition disabled:opacity-40';
  return (
    <div className="w-full space-y-2">
      <RoomNextButtons onAgain={onAgain} busy={busy} disabled={disabled}
        primary={`${look} bg-(--accent) text-(--accent-ink) shadow-[0_0_18px_var(--accent-glow)] hover:brightness-110 disabled:shadow-none ${size}`}
        second={`${look} border border-(--accent)/60 bg-white/5 text-white hover:bg-white/10 ${size}`} />
      {home !== undefined && <HomeButton block className={home} />}
      <RoomScore />
    </div>
  );
}
