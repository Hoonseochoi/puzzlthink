"use client";

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Crown, Sigma } from 'lucide-react';
import { getSupabase } from '@/lib/supabase';
import { useAuth } from './AuthProvider';
import { Piece } from './CompetitionBoard';
import { BlackPiece } from './hell/BlackPiece';
import { PuzzlePiece } from './PuzzlePiece';
import { PUZZLE_PIECE_POINTS } from '@/lib/puzzlePiece';
import RegionTag from './RegionTag';
import { Stone } from './StoneAvatar';

type Row = { rank: number; nickname: string; pieces: number; puzzle_pieces?: number; black_pieces: number; score: number; is_me: boolean };
const LIMIT = 50;
const points = (n: number) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });

/** "[piece] 451 [black piece] 143": what a score is made of. */
function Made({ row, className = '' }: { row: Row; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 font-mono text-[10.5px] font-black ${className}`}>
      <Piece size={9} />{row.pieces}<PuzzlePiece size={10} />{row.puzzle_pieces ?? 0}<BlackPiece size={9} glow={false} />{row.black_pieces}
    </span>
  );
}

/**
 * 누적 종합 랭킹 (owner 12/30): every 피스, 퍼즐피스 and 블랙피스 earned since week 1, a 퍼즐피스 counting 1.2 and a 블랙피스 1.5, from total_piece_ranking (made
 * again every ten minutes). The first three stand in the hall; the rest and my own place are listed under it.
 */
export default function TotalPieceBoard() {
  const t = useTranslations('Records');
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    let alive = true;
    const supabase = getSupabase();
    if (!supabase) { setRows([]); return; } // eslint-disable-line react-hooks/set-state-in-effect -- no server: show the empty board
    supabase.rpc('total_piece_ranking', { p_limit: LIMIT }).then(({ data }) => { if (alive) setRows(Array.isArray(data) ? (data as Row[]) : []); });
    return () => { alive = false; };
  }, [user]);

  const top = rows?.filter((r) => r.rank <= LIMIT) ?? [];
  const me = rows?.find((r) => r.is_me && r.rank > LIMIT);

  return (
    <section className="mt-6 overflow-hidden rounded-[26px] border border-[#e8c77a]/40 bg-[radial-gradient(120%_60%_at_50%_0%,#5a4215_0%,#241a0d_48%,#14100a_100%)] text-white">
      <div className="px-4 pt-5 text-center sm:px-6">
        <h2 className="flex items-center justify-center gap-1.5 text-xl font-black tracking-[-0.03em] text-[#ffe9b0] sm:text-2xl"><Crown size={20} className="text-[#ffd36b]" />{t('totalTitle')}</h2>
        <p className="mx-auto mt-1.5 max-w-md break-keep text-xs font-bold leading-5 text-white/65">{t('totalDesc')}</p>
        <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#e8c77a]/40 bg-black/25 px-3 py-1.5 text-[11.5px] font-black text-[#ffe9b0]"><Sigma size={12} /><Piece size={11} />1<span className="text-white/40">·</span><PuzzlePiece size={12} />{PUZZLE_PIECE_POINTS}<span className="text-white/40">·</span><BlackPiece size={11} glow={false} />1.5</p>
      </div>

      {rows === null ? (
        <p className="px-4 pb-10 pt-8 text-center text-sm text-white/55">{t('competitionLoading')}</p>
      ) : !top.length ? (
        <p className="px-4 pb-10 pt-8 text-center text-sm text-white/55">{t('totalEmpty')}</p>
      ) : (
        <>
          {/* the hall: 2nd · 1st · 3rd on pillars, a light over the first */}
          <div className="relative mt-5 px-3 sm:px-8">
            <span aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-full w-[46%] -translate-x-1/2 bg-[linear-gradient(180deg,rgba(255,223,140,.32),transparent_78%)] [clip-path:polygon(38%_0,62%_0,100%_100%,0_100%)]" />
            <ol className="relative mx-auto grid max-w-xl grid-cols-3 items-end gap-1.5 sm:gap-3">
              {([2, 1, 3] as const).map((place) => {
                const row = top[place - 1];
                if (!row) return <li key={place} aria-hidden />;
                const pillar = place === 1 ? 'h-[124px] sm:h-[150px] from-[#ffe08a] via-[#e2ae3a] to-[#a87516]' : place === 2 ? 'h-[88px] sm:h-[108px] from-[#f3f5f9] via-[#c3cad6] to-[#868e9d]' : 'h-[64px] sm:h-[80px] from-[#f6cda4] via-[#cd8e57] to-[#8c5427]';
                return (
                  <li key={place} style={{ order: { 2: 0, 1: 1, 3: 2 }[place] }} className="flex min-w-0 flex-col items-center text-center">
                    <span className={`rounded-full ${place === 1 ? 'drop-shadow-[0_0_16px_rgba(255,205,90,.75)]' : ''} ${row.is_me ? 'ring-2 ring-[#ff6b4a] ring-offset-2 ring-offset-[#241a0d]' : ''}`}><Stone name={row.nickname} size={place === 1 ? 78 : 58} /></span>
                    <b className="mt-2 w-full truncate px-0.5 text-[13px] font-black tracking-[-0.03em] sm:text-[15px]">{row.nickname}</b>
                    <Made row={row} className="mt-0.5 text-white/75" />
                    <span className={`mt-2 flex w-full flex-col items-center rounded-t-[14px] bg-gradient-to-b pt-2 text-[#2a1a04] shadow-[inset_0_2px_0_rgba(255,255,255,.65),inset_0_-24px_30px_rgba(0,0,0,.18)] ${pillar}`}>
                      <span className="text-[26px] font-black leading-none sm:text-[32px]">{place}</span>
                      <span className="mt-1 font-mono text-[14px] font-black leading-tight sm:text-[17px]">{points(row.score)}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          <div className="border-t-4 border-[#e8c77a]/70 bg-[#f3f0e8] p-3 text-[#17201e] sm:p-5">
            <ol className="space-y-1.5">{top.slice(3).map((row) => <RankRow key={row.rank} row={row} />)}</ol>
            {me && <ol className="mt-3 border-t border-dashed border-black/15 pt-3"><RankRow row={me} /></ol>}
          </div>
        </>
      )}
    </section>
  );
}

function RankRow({ row }: { row: Row }) {
  const t = useTranslations('Records');
  return (
    <li className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 ${row.is_me ? 'border-[#ff6b4a]/50 bg-[#fff0eb]' : 'border-black/10 bg-white'}`}>
      <span className="w-7 shrink-0 text-center font-mono text-sm font-black text-black/55">{row.rank}</span>
      <Stone name={row.nickname} size={32} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5"><b className="min-w-0 truncate text-sm font-extrabold">{row.nickname}</b><RegionTag name={row.nickname} light className="shrink-0" />{row.is_me && <span className="shrink-0 rounded-full bg-[#ff6b4a] px-1.5 py-0.5 text-[9px] font-black text-white">{t('me')}</span>}</span>
        <Made row={row} className="mt-0.5 text-black/60" />
      </span>
      <b className="shrink-0 font-mono text-[15px] font-black">{points(row.score)}</b>
    </li>
  );
}
