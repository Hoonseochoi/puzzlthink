"use client";

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Crown } from 'lucide-react';
import { getSupabase } from '@/lib/supabase';
import { PUZZLE_PIECE_POINTS } from '@/lib/puzzlePiece';
import { useAuth } from '../AuthProvider';
import { Piece } from '../Piece';
import { HallPerksBanner, HallPerksStrip } from '../HallPerks';
import { BlackPiece } from '../hell/BlackPiece';
import { PuzzlePiece } from '../PuzzlePiece';
import { CARD, MyPlace, NOTE, Podium, RankList, RankRow, SkeletonRows, Stage } from './kit';

type Row = { rank: number; nickname: string; pieces: number; puzzle_pieces?: number; black_pieces: number; score: number; is_me: boolean };
const LIMIT = 50;
const points = (n: number) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 });

/** "[piece] 451 [puzzle piece] 20 [black piece] 143": what a score is made of. */
const Made = ({ row, className = '' }: { row: Row; className?: string }) => (
  <span className={`inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-black tabular-nums ${className}`}><Piece size={9} />{row.pieces}<PuzzlePiece size={10} />{row.puzzle_pieces ?? 0}<BlackPiece size={9} glow={false} />{row.black_pieces}</span>
);

/** 누적 종합 랭킹 (owner 12/30): every 피스, 퍼즐피스 (1.2) and 블랙피스 (1.5) since week 1, from total_piece_ranking (made again every ten minutes), then the hall's gifts. */
export default function TotalBoard() {
  const t = useTranslations('Records');
  const { user, ready } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const gifts = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    getSupabase()?.rpc('total_piece_ranking', { p_limit: LIMIT }).then(({ data }) => { if (alive) setRows(Array.isArray(data) ? (data as Row[]) : []); });
    return () => { alive = false; };
  }, [user, ready]);
  const top = rows?.filter((r) => r.rank <= LIMIT) ?? [], me = rows?.find((r) => r.is_me);
  const above = me && me.rank > 1 ? top.find((r) => r.rank === Math.min(me.rank - 1, LIMIT)) : undefined;
  const picked = open === null ? undefined : top.find((r) => r.rank === open);

  return (
    <div className="mt-5">
      <Stage skin="total" icon={<Crown size={20} className="text-[#ffd36b]" aria-hidden />} title={t('totalTitle')}
        line={<span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1">{t('rxTotalLine')}<span className="inline-flex items-center gap-1 whitespace-nowrap font-black text-[#ffe9b0]"><Piece size={11} />1<PuzzlePiece size={12} />{PUZZLE_PIECE_POINTS}<BlackPiece size={11} />1.5</span></span>}>
        {rows && !top.length ? <p className="px-5 pb-10 pt-8 text-center text-[14px] font-bold text-white/75">{t('totalEmpty')}</p>
          : <Podium skin="total" rows={rows && top.slice(0, 3).map((r) => ({ rank: r.rank, nickname: r.nickname, me: r.is_me, value: points(r.score), under: <Made row={r} className="h-4 text-white/80 max-sm:hidden [&_svg:last-of-type]:drop-shadow-[0_0_1.5px_#ff8ea0]" /> }))} open={open} onPick={(r) => setOpen((now) => (now === r ? null : r))} />}
        <MyPlace rank={me?.rank} name={me?.nickname} value={me && points(me.score)} hint={me && above && t('rxGapPoints', { n: points(Math.max(0.1, above.score - me.score)), r: above.rank })}>{t(user ? 'rxTotalNone' : 'rxSignInPlace')}</MyPlace>
      </Stage>
      {picked && <div className={`mt-3 flex min-h-14 items-center gap-3 px-4 py-2 ${CARD}`}><b className="min-w-0 flex-1 truncate text-[15px] font-extrabold">{picked.nickname}</b><Made row={picked} className="!text-[12.5px]" /></div>}
      <HallPerksStrip onOpen={() => gifts.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
      {rows ? <RankList rows={top.slice(3)} render={(r) => <RankRow key={r.rank} rank={r.rank} name={r.nickname} me={r.is_me} value={points(r.score)} sub={<Made row={r} />} />} more={(n) => t('rxMoreRows', { n })} /> : <div className="mt-3"><SkeletonRows n={7} /></div>}
      <p className={`mt-4 ${NOTE}`}>{t('totalDesc')}</p>
      <div ref={gifts} className="scroll-mt-20"><HallPerksBanner /></div>
    </div>
  );
}
