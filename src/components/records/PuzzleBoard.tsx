"use client";

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { GameId } from '@/lib/stats';
import { getSupabase } from '@/lib/supabase';
import { piecePeriodOf } from '@/lib/pieceWallet';
import { useAuth } from '../AuthProvider';
import { GameWins, PieceWays } from '../PieceDetails';
import { PuzzlePiece, PuzzlePieceCount } from '../PuzzlePiece';
import { CARD, MyPlace, Podium, RankList, RankRow, Segmented, SkeletonRows, Stage } from './kit';

type Row = { rank: number; nickname: string; pieces: number; per_game: Partial<Record<GameId, number>>; is_me: boolean };
type Span = 'week' | 'all';
const LIMIT = 50;

/** 퍼즐피스 랭킹 (owner 12/30): who has cleared the most, this week (the race's Wednesday weeks) or of all time, from puzzle_piece_ranking. */
export default function PuzzleBoard() {
  const t = useTranslations('Records');
  const { user, ready } = useAuth();
  const [span, setSpan] = useState<Span>('week');
  const [loaded, setLoaded] = useState<{ span: Span; rows: Row[] } | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (!ready) return;
    let alive = true;
    getSupabase()?.rpc('puzzle_piece_ranking', { p_period: span === 'week' ? piecePeriodOf() : null, p_limit: LIMIT })
      .then(({ data }) => { if (alive) setLoaded({ span, rows: Array.isArray(data) ? (data as Row[]) : [] }); });
    return () => { alive = false; };
  }, [user, ready, span]);
  const rows = loaded?.span === span ? loaded.rows : null;
  const top = rows?.filter((r) => r.rank <= LIMIT) ?? [], me = rows?.find((r) => r.is_me);
  const above = me && me.rank > 1 ? top.find((r) => r.rank === Math.min(me.rank - 1, LIMIT)) : undefined;
  const picked = open === null ? undefined : top.find((r) => r.rank === open);

  return (
    <div className="mt-5">
      <Stage skin="puzzle" icon={<PuzzlePiece size={24} />} title={t('puzzlePieceTitle')} line={t('rxPuzzleLine')}
        control={<Segmented dark items={[{ id: 'week', label: t('puzzleWeek') }, { id: 'all', label: t('puzzleAll') }]} value={span} onChange={(s) => { setSpan(s); setOpen(null); }} label={t('puzzlePieceTitle')} />}>
        {rows && !top.length ? <p className="break-keep px-5 pb-10 pt-8 text-center text-[14px] font-bold text-white/75">{t('puzzleEmpty')}</p>
          : <Podium skin="puzzle" open={open} onPick={(r) => setOpen((now) => (now === r ? null : r))} rows={rows && top.slice(0, 3).map((r) => ({ rank: r.rank, nickname: r.nickname, me: r.is_me, value: <PuzzlePieceCount n={r.pieces} size={12} /> }))} />}
        <MyPlace rank={me?.rank} name={me?.nickname} value={me && <PuzzlePieceCount n={me.pieces} size={14} />} hint={me && above && t('rxGapPieces', { n: above.pieces - me.pieces + 1, r: above.rank })}>{rows || !ready ? t(user ? 'puzzleMe' : 'rxSignInPlace') : ''}</MyPlace>
      </Stage>
      {picked && <div className={`mt-3 p-3.5 ${CARD}`}><p className="mb-2 text-[13px] font-black">{picked.nickname}</p><GameWins row={picked} puzzle /></div>}
      {rows ? <RankList key={span} rows={top.slice(3)} render={(r) => <RankRow key={r.rank} rank={r.rank} name={r.nickname} me={r.is_me} value={<PuzzlePieceCount n={r.pieces} size={14} />} detail={() => <GameWins row={r} puzzle />} />} more={(n) => t('rxMoreRows', { n })} /> : <div className="mt-3"><SkeletonRows n={7} /></div>}
      <PieceWays kind="puzzle" open={false} />
    </div>
  );
}
