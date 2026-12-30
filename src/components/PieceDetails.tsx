"use client";

import { useTranslations } from 'next-intl';
import { ChevronDown } from 'lucide-react';
import type { GameId } from '@/lib/stats';
import { CERT_GAMES } from '@/lib/hardClear';
import { GAME_LABEL } from './HallCelebration';
import { Piece, PieceCount } from './Piece';
import { PuzzlePiece, PuzzlePieceCount } from './PuzzlePiece';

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
        <li key={game} data-play-game={game} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CERT_GAMES[game].color }} />
          <span className="min-w-0 flex-1 truncate">{tc(GAME_LABEL[game])}</span>
          {n >= cap && !DAILY_PAID.has(game) && <span className="shrink-0 rounded-full bg-[#e8a33c] px-1.5 py-0.5 text-[9px] font-black text-white">MAX</span>}
          <Count n={n} size={11} />
        </li>
      ))}
      {!!row.per_game.proposition_go && (
        <li data-play-game="proposition_go" className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#9b7bff]" />
          <span className="min-w-0 flex-1 truncate">{tr('propRewardRow')}</span>
          <Count n={row.per_game.proposition_go} size={11} />
        </li>
      )}
      {!!tower && (
        <li className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#5b7cff]" />
          <span className="min-w-0 flex-1 truncate">{tr('towerRow')}</span>
          <Count n={tower} size={11} />
        </li>
      )}
    </ul>
  );
}

const WAYS = { piece: ['Hard', 'Luck', 'Liar'], puzzle: ['Win', 'Daily', 'Prop', 'Stage', 'Tower'] } as const;
/** Every way to earn a 피스, or a 퍼즐피스 (piece_race_rows and piece_win_source in SQL). */
export function PieceWays({ kind = 'piece', open = true }: { kind?: keyof typeof WAYS; /** Unfolded at first. */ open?: boolean }) {
  const t = useTranslations('Records');
  const ways: readonly string[] = WAYS[kind], puzzle = kind === 'puzzle';
  return (
    <details open={open} className={`group mt-2 rounded-2xl border px-3.5 py-3 ${puzzle ? 'border-[#a06bff]/40 bg-[#f8f3ff] text-[#3d1a80]' : 'border-[#e8a33c]/40 bg-[#fffaf0] text-[#5a3d0c]'}`}>
      <summary className="flex cursor-pointer list-none items-center gap-1.5 text-[13px] font-black [&::-webkit-details-marker]:hidden">{puzzle ? <PuzzlePiece size={15} /> : <Piece size={13} />}{t(puzzle ? 'wayPuzzleTitle' : 'wayTitle')}<ChevronDown size={15} className="ml-auto transition group-open:rotate-180" /></summary>
      <dl className="mt-2 grid gap-x-5 gap-y-1.5 text-[11.5px] leading-[17px] sm:grid-cols-2">
        {ways.map((k) => <div key={k} className="flex gap-2"><dt className="w-[92px] shrink-0 break-keep font-black">{t(`way${k}T`)}</dt><dd className="min-w-0 break-keep font-bold text-black/60">{t(`way${k}`)}</dd></div>)}
      </dl>
      <p className="mt-2 break-keep border-t border-black/10 pt-2 text-[10.5px] font-bold leading-[16px] text-black/45">{t(puzzle ? 'wayPuzzleNote' : 'wayNote')}</p>
    </details>
  );
}

/** "1W ×30 · 3W ×5": an all-time row's pieces by week (competition_alltime / black_piece_alltime per_week). */
export function WeekSplit({ perWeek, label, dark = false }: { perWeek?: Record<string, number>; label: string; dark?: boolean }) {
  const weeks = Object.entries(perWeek ?? {}).map(([w, n]) => [Number(w), n] as const).filter(([, n]) => n > 0).sort((a, b) => a[0] - b[0]);
  if (!weeks.length) return null;
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 px-1">
      <span className={`text-[10px] font-black ${dark ? 'text-white/40' : 'text-black/40'}`}>{label}</span>
      {weeks.map(([w, n]) => (
        <span key={w} className={`rounded-full px-2 py-0.5 font-mono text-[10.5px] font-black ${dark ? 'bg-white/[0.06] text-white/75 ring-1 ring-white/10' : 'bg-white text-black/65 ring-1 ring-black/10'}`}>{w}W <span className={dark ? 'text-white/35' : 'text-black/35'}>×</span>{n}</span>
      ))}
    </div>
  );
}
