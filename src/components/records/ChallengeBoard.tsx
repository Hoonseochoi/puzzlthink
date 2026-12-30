"use client";

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { CERT_GAMES } from '@/lib/hardClear';
import { blockOfSub } from '@/lib/merge2048';
import { getSupabase } from '@/lib/supabase';
import { type Board, type Row, FOG, NEMO, lastCubeTop, useChallengeCards } from '../ChallengeRecords';
import RankBlock from '../merge2048/RankBlock';
import { byGameOrder } from '../recordOrder';
import { BoardCard, GamePick, GRID, MoreButton, useBoardPick, useEach } from './cards';
import { Section, Segmented } from './kit';

type Top = { rows: Row[]; last?: boolean };
async function load(board: string): Promise<Top> {
  const { data } = (await getSupabase()?.rpc('challenge_top', { p_board: board, p_limit: 3 })) ?? { data: null };
  const rows = (data as Row[] | null) ?? [];
  if (board !== 'puzzle_cube' || rows.length) return { rows };
  return { rows: await lastCubeTop(), last: true };
}

/** 챌린지 랭킹: the best three of every solo challenge. Only the boards on screen are asked for. */
export default function ChallengeBoard() {
  const t = useTranslations('Records');
  const [level, setLevel] = useState<Partial<Record<string, Board>>>({});
  const [cubeLast, setCubeLast] = useState(false);
  const { cards, stat } = useChallengeCards(cubeLast);
  const items = byGameOrder(cards, (c) => c.game, () => true);
  const { shown, picked, setPicked, left, more } = useBoardPick(items, 12);
  const boardOf = (c: (typeof items)[number]) => level[c.key] ?? c.boards[0];
  const got = useEach(shown.map(boardOf), load);
  if (got('puzzle_cube')?.last && got('puzzle_cube')?.rows.length && !cubeLast) setCubeLast(true);

  return (
    <Section title={t('chTitle')} note={t('rxChallengeNote')} className="mt-6" action={<GamePick items={items} value={picked} onChange={setPicked} all={t('mtFilterAllGames')} label={t('mtFilterGame')} />}>
      <div className={GRID}>
        {shown.map((c) => {
          const board = boardOf(c), top = got(board);
          const pick = (options: { id: Board; label: string }[]) => <Segmented items={options} value={board} onChange={(b) => setLevel((now) => ({ ...now, [c.key]: b }))} label={c.title} />;
          return (
            <BoardCard key={c.key} game={c.game} title={c.title} href={CERT_GAMES[c.game].href} empty={t('emptySpot')}
              control={c.key === 'nemo' ? pick(NEMO.map((b) => ({ id: b, label: t(`ch_${b}`) }))) : c.key === 'fog_slither' ? pick(FOG.map((b) => { const n = b.split('_')[2] ?? '8'; return { id: b, label: `${n}×${n}` }; })) : undefined}
              rows={top?.rows.map((r) => ({ rank: r.rank, name: r.nickname, prev: r.prev_rank, value: stat(board, r), mark: board === 'merge2048' ? <RankBlock block={blockOfSub(r.sub)} name={r.nickname} size={24} /> : undefined })) ?? null} />
          );
        })}
      </div>
      {left > 0 && <MoreButton onClick={more}>{t('rxMoreGames', { n: Math.min(left, 12) })}</MoreButton>}
    </Section>
  );
}
