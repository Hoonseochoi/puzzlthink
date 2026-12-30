"use client";

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ChevronDown } from 'lucide-react';
import type { GameId } from '@/lib/stats';
import { getSupabase } from '@/lib/supabase';
import { piecePeriodOf } from '@/lib/pieceWallet';
import { useAuth } from './AuthProvider';
import { GameWins, PieceWays } from './CompetitionBoard';
import { PuzzlePiece, PuzzlePieceCount } from './PuzzlePiece';
import RegionTag from './RegionTag';
import { Stone } from './StoneAvatar';

type Row = { rank: number; nickname: string; pieces: number; per_game: Partial<Record<GameId, number>>; is_me: boolean };
type Span = 'week' | 'all';
const LIMIT = 50;

/** 퍼즐피스 랭킹 (owner 12/30): who has cleared the most, this week (the race's Wednesday weeks) or of all time, from puzzle_piece_ranking. */
export default function PuzzlePieceBoard() {
  const t = useTranslations('Records');
  const { user } = useAuth();
  const [span, setSpan] = useState<Span>('week');
  const [loaded, setLoaded] = useState<{ span: Span; rows: Row[] } | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    const supabase = getSupabase();
    if (!supabase) return;
    supabase.rpc('puzzle_piece_ranking', { p_period: span === 'week' ? piecePeriodOf() : null, p_limit: LIMIT })
      .then(({ data }) => { if (alive) setLoaded({ span, rows: Array.isArray(data) ? (data as Row[]) : [] }); });
    return () => { alive = false; };
  }, [user, span]);
  const rows = loaded?.span === span ? loaded.rows : null;
  const top = rows?.filter((r) => r.rank <= LIMIT) ?? [], me = rows?.find((r) => r.is_me);
  const toggle = (rank: number) => setOpen((now) => (now === rank ? null : rank));
  const first = open !== null && open <= 3 ? top.find((r) => r.rank === open) : undefined;

  return (
    <section className="mt-6">
      <div className="overflow-hidden rounded-[26px] bg-[radial-gradient(110%_70%_at_50%_0%,#7a46e8_0%,#3a1a86_52%,#1d0c48_100%)] text-white">
        <div className="px-4 pt-5 text-center sm:px-6">
          <h2 className="flex items-center justify-center gap-2 text-xl font-black tracking-[-0.03em] sm:text-2xl"><PuzzlePiece size={26} />{t('puzzlePieceTitle')}</h2>
          <p className="mx-auto mt-1.5 max-w-md break-keep text-xs font-bold leading-5 text-white/70">{t('puzzlePieceDesc')}</p>
          <div role="tablist" aria-label={t('puzzlePieceTitle')} className="mt-3 inline-flex gap-1 rounded-full bg-black/25 p-1">
            {(['week', 'all'] as const).map((s) => (
              <button key={s} type="button" role="tab" aria-selected={span === s} onClick={() => { setSpan(s); setOpen(null); }} className={`min-h-9 rounded-full px-4 text-[13px] font-black transition ${span === s ? 'bg-white text-[#4a1fa8]' : 'text-white/70 hover:text-white'}`}>{t(s === 'week' ? 'puzzleWeek' : 'puzzleAll')}</button>
            ))}
          </div>
        </div>
        {rows === null ? <p className="px-4 pb-10 pt-8 text-center text-sm text-white/60">{t('competitionLoading')}</p>
          : !top.length ? <p className="break-keep px-4 pb-10 pt-8 text-center text-sm text-white/70">{t('puzzleEmpty')}</p>
          : <ol className="mx-auto mt-5 grid max-w-xl grid-cols-3 items-end gap-1.5 px-3 sm:gap-3 sm:px-8">
            {([2, 1, 3] as const).map((place) => {
              const row = top[place - 1];
              if (!row) return <li key={place} aria-hidden />;
              const pillar = place === 1 ? 'h-[112px] sm:h-[136px] from-[#d9bdff] to-[#8a4fff]' : place === 2 ? 'h-[80px] sm:h-[98px] from-[#c2a3f5] to-[#6f3ad8]' : 'h-[60px] sm:h-[74px] from-[#ab88e6] to-[#5b2bbd]';
              return (
                <li key={place} className="min-w-0">
                  <button type="button" onClick={() => toggle(row.rank)} aria-expanded={open === row.rank} className="flex w-full min-w-0 flex-col items-center text-center">
                    <span className={`rounded-full ${row.is_me ? 'ring-2 ring-[#ffd36b] ring-offset-2 ring-offset-[#3a1a86]' : ''}`}><Stone name={row.nickname} size={place === 1 ? 74 : 56} /></span>
                    <b className="mt-2 w-full truncate px-0.5 text-[13px] font-black tracking-[-0.03em] sm:text-[15px]">{row.nickname}</b>
                    <span className={`mt-2 flex w-full flex-col items-center rounded-t-[14px] bg-gradient-to-b pt-2 text-[#1d0c48] shadow-[inset_0_2px_0_rgba(255,255,255,.55)] ${pillar}`}>
                      <span className="text-[24px] font-black leading-none sm:text-[30px]">{place}</span>
                      <PuzzlePieceCount n={row.pieces} size={13} className="mt-1 text-[14px] sm:text-[16px]" />
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>}
      </div>
      {first && <div className="mt-3 rounded-[20px] border border-black/10 bg-[#f9f7f1] p-3"><p className="mb-2 px-1 text-[11px] font-black text-black/55">{first.nickname}</p><GameWins row={first} puzzle /></div>}
      <PieceWays kind="puzzle" />
      {top.length > 3 && <ol className="mt-4 space-y-1.5">{top.slice(3).map((r) => <RankRow key={r.rank} row={r} open={open === r.rank} onToggle={() => toggle(r.rank)} />)}</ol>}
      {me && me.rank > LIMIT && <ol className="mt-4 border-t border-dashed border-black/15 pt-4"><RankRow row={me} open={open === me.rank} onToggle={() => toggle(me.rank)} /></ol>}
      {user && rows && !me && <p className="mt-4 break-keep text-center text-xs text-black/50">{t('puzzleMe')}</p>}
    </section>
  );
}

function RankRow({ row, open, onToggle }: { row: Row; open: boolean; onToggle: () => void }) {
  return (
    <li className={`overflow-hidden rounded-2xl border ${row.is_me ? 'border-[#8a4fff]/50 bg-[#f3ecff]' : 'border-black/10 bg-[#f9f7f1]'}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-white/60">
        <span className="w-8 shrink-0 text-center font-mono text-sm font-black text-black/50">{row.rank}</span>
        <Stone name={row.nickname} size={30} />
        <span className="min-w-0 flex-1 truncate text-sm font-extrabold">{row.nickname}<RegionTag name={row.nickname} light className="ml-1.5" /></span>
        <PuzzlePieceCount n={row.pieces} size={14} className="text-sm" />
        <ChevronDown size={15} className={`shrink-0 text-black/35 transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="border-t border-black/5 p-2.5"><GameWins row={row} puzzle /></div>}
    </li>
  );
}
