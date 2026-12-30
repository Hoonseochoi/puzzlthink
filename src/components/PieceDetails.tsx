"use client";

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown } from 'lucide-react';
import type { GameId } from '@/lib/stats';
import { CERT_GAMES } from '@/lib/hardClear';
import { GAME_LABEL } from './HallCelebration';
import { Piece, PieceCount } from './Piece';
import { PuzzlePiece, PuzzlePieceCount } from './PuzzlePiece';
import { CARD } from './records/kit';

// The parts the piece boards share: pieces by game, pieces by week, and how to earn them.

/** Paid by the day, not under the week's cap (up to 6W): 히든 워드: 라이어's own rule. */
const DAILY_PAID: ReadonlySet<GameId> = new Set<GameId>(['hidden_word_liar']);

/** Pieces per game, most first. */
export function GameWins({ row, cap = Infinity, puzzle = false }: { row: { per_game: Partial<Record<GameId, number>> }; cap?: number; puzzle?: boolean }) {
  const Count = puzzle ? PuzzlePieceCount : PieceCount;
  const tc = useTranslations('Common');
  const tr = useTranslations('Records');
  const tower = (row.per_game as Record<string, number>).puzzle_tower; // 퍼즐의 탑 is not in the games' stats list
  const games = (Object.entries(row.per_game) as [GameId, number][]).filter(([g]) => CERT_GAMES[g] && g !== 'proposition_go').sort((a, b) => b[1] - a[1]);
  return (
    <ul className="grid gap-1.5 sm:grid-cols-2">
      {games.map(([game, n]) => (
        <li key={game} data-play-game={game} className="flex items-center gap-2 rounded-xl bg-[#f3f0e8]/70 px-3 py-2 text-[13px] font-bold leading-[19px]">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CERT_GAMES[game].color }} />
          <span className="min-w-0 flex-1 truncate">{tc(GAME_LABEL[game])}</span>
          {n >= cap && !DAILY_PAID.has(game) && <span className="shrink-0 rounded-full bg-[#e8a33c] px-1.5 text-[11px] font-black leading-4 text-[#2a1a04]">MAX</span>}
          <Count n={n} size={11} />
        </li>
      ))}
      {!!row.per_game.proposition_go && (
        <li data-play-game="proposition_go" className="flex items-center gap-2 rounded-xl bg-[#f3f0e8]/70 px-3 py-2 text-[13px] font-bold leading-[19px]">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#9b7bff]" />
          <span className="min-w-0 flex-1 truncate">{tr('propRewardRow')}</span>
          <Count n={row.per_game.proposition_go} size={11} />
        </li>
      )}
      {!!tower && (
        <li className="flex items-center gap-2 rounded-xl bg-[#f3f0e8]/70 px-3 py-2 text-[13px] font-bold leading-[19px]">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#5b7cff]" />
          <span className="min-w-0 flex-1 truncate">{tr('towerRow')}</span>
          <Count n={tower} size={11} />
        </li>
      )}
    </ul>
  );
}

const WAYS = { piece: ['Hard', 'HardFew', 'Luck', 'Liar'], puzzle: ['Win', 'Daily', 'Prop', 'Stage', 'Tower'] } as const;
/** Every way to earn a 피스, or a 퍼즐피스 (piece_race_rows and piece_win_source in SQL). */
export function PieceWays({ kind = 'piece', open = true }: { kind?: keyof typeof WAYS; /** Unfolded at first. */ open?: boolean }) {
  const t = useTranslations('Records');
  const ways: readonly string[] = WAYS[kind], puzzle = kind === 'puzzle';
  return (
    <details open={open} className={`group mt-3 px-4 ${CARD}`}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-[14px] font-black tracking-[-0.03em] [&::-webkit-details-marker]:hidden">{puzzle ? <PuzzlePiece size={15} /> : <Piece size={13} />}{t(puzzle ? 'wayPuzzleTitle' : 'wayTitle')}<ChevronDown size={17} aria-hidden className="ml-auto text-black/45 transition group-open:rotate-180" /></summary>
      <dl className="grid gap-x-5 gap-y-2 text-[13px] leading-[19px] sm:grid-cols-2">
        {ways.map((k) => <div key={k} className="flex gap-2"><dt className="w-[104px] shrink-0 break-keep font-black">{t(`way${k}T`)}</dt><dd className="min-w-0 break-keep font-medium text-black/65">{t(`way${k}`)}</dd></div>)}
      </dl>
      <p className="mt-3 break-keep border-t border-black/[.07] pb-4 pt-2.5 text-[12px] font-bold leading-[18px] text-black/60">{t(puzzle ? 'wayPuzzleNote' : 'wayNote')}</p>
    </details>
  );
}

/** "1W ×30 · 3W ×5": an all-time row's pieces by week (competition_alltime / black_piece_alltime per_week). */
export function WeekSplit({ perWeek, label, dark = false }: { perWeek?: Record<string, number>; label: string; dark?: boolean }) {
  const weeks = Object.entries(perWeek ?? {}).map(([w, n]) => [Number(w), n] as const).filter(([, n]) => n > 0).sort((a, b) => a[0] - b[0]);
  if (!weeks.length) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
      <span className={`text-[11px] font-black ${dark ? 'text-white/60' : 'text-black/60'}`}>{label}</span>
      {weeks.map(([w, n]) => (
        <span key={w} className={`rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums ${dark ? 'bg-white/[0.06] text-white/75 ring-1 ring-white/10' : 'bg-white text-black/65 ring-1 ring-black/10'}`}>{w}W <span className={dark ? 'text-white/55' : 'text-black/55'}>×</span>{n}</span>
      ))}
    </div>
  );
}

/** Change since the start of today (KST): red ▲ up, blue ▼ down, NEW for a first appearance, nothing for none. `dark`: on the stage. */
export function RankChange({ rank, prev, dark = false }: { rank: number; prev: number | null | undefined; dark?: boolean }) {
  const t = useTranslations('Records');
  const base = 'block h-4 text-[11px] font-black leading-4 tabular-nums';
  if (prev == null) return <span title={t('rankNew')} className={`${base} ${dark ? 'text-[#ff9d85]' : 'text-[#c8401f]'}`}>NEW</span>;
  const d = prev - rank;
  if (d === 0) return dark ? <span className={base} /> : null; // the podium keeps its height
  return d > 0
    ? <span title={t('rankUp', { n: d })} className={`${base} ${dark ? 'text-[#ff8f92]' : 'text-[#d5363c]'}`}>▲{d}</span>
    : <span title={t('rankDown', { n: -d })} className={`${base} ${dark ? 'text-[#9cc3ff]' : 'text-[#2563eb]'}`}>▼{-d}</span>;
}

/** What a week's top three keep for good, 1st in the middle. */
export function RewardCard({ title, desc, items, dark = false }: { title: string; desc: string; items: { stone: ReactNode; place: string; name: string }[]; dark?: boolean }) {
  return (
    <div className={`mt-3 p-4 sm:grid sm:grid-cols-[minmax(0,1fr)_320px] sm:items-center sm:gap-6 ${dark ? 'rounded-[16px] bg-white/[0.05]' : CARD}`}>
      <div>
        <h3 className="break-keep text-[15px] font-black leading-5 tracking-[-0.03em]">{title}</h3>
        <p className={`mt-1 break-keep text-[13px] font-medium leading-[19px] ${dark ? 'text-white/70' : 'text-black/65'}`}>{desc}</p>
      </div>
      <ol className="mt-4 grid grid-cols-3 items-end sm:mt-0">
        {items.map((it, i) => (
          <li key={i} style={{ order: [1, 0, 2][i] }} className="flex flex-col items-center text-center">
            {it.stone}
            <b className="mt-2 text-[13px] font-black leading-[19px]">{it.place}</b>
            <span className={`text-[12px] font-bold leading-4 ${dark ? 'text-[#ff8ea0]' : 'text-black/60'}`}>{it.name}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
