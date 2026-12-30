"use client";

import { Fragment, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { type HallEntry, fetchHallOfFame } from '@/lib/stats';
import AdBand from '../AdBand';
import { GAME_LABEL } from '../HallCelebration';
import { HallPerksStrip } from '../HallPerks';
import { byGameOrder } from '../recordOrder';
import { BoardCard, GamePick, GRID, MoreButton, catalogOf, useBoardPick } from './cards';
import { HALL_GAMES } from './hallGames';
import { Section } from './kit';
import RecordRead from './RecordRead';

/** 명예의 전당: the three with the most AI wins in each game. The cards hold no control, so an ad may stand between them once the list is open. */
export default function AiBoard({ onTotal }: { onTotal: () => void }) {
  const t = useTranslations('Records');
  const tc = useTranslations('Common');
  const [hall, setHall] = useState<HallEntry[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetchHallOfFame().then(({ entries }) => { if (alive) setHall(entries); });
    return () => { alive = false; };
  }, []);
  const items = useMemo(() => byGameOrder(HALL_GAMES, (g) => g.id, (g) => !hall || hall.some((e) => e.game === g.id)).map((g) => ({ key: g.id, game: g.id, title: tc(GAME_LABEL[g.id]) })), [hall, tc]);
  const { shown, picked, setPicked, left, more } = useBoardPick(items);
  const paths = shown.map((x) => catalogOf(x.game)?.href ?? '');

  return (
    <>
      <HallPerksStrip onOpen={onTotal} />
      <Section title={t('hallTitle')} note={t('rxHallNote')} className="mt-6" action={<GamePick items={items} value={picked} onChange={setPicked} all={t('mtFilterAllGames')} label={t('mtFilterGame')} />}>
        <div className={GRID}>
          {shown.map((g, i) => {
            const rows = hall?.filter((e) => e.game === g.game).sort((a, b) => a.rank - b.rank) ?? null;
            return (
              <Fragment key={g.key}>
                {/* every 12 games (whole rows of 2), about two phone screens apart, and never in the first batch */}
                {i > 0 && i % 12 === 0 && shown.length - i >= 6 && <AdBand className="col-span-full py-6" />}
                <BoardCard game={g.game} title={g.title} empty={t('emptySpot')}
                  rows={rows?.map((e) => ({ rank: e.rank, name: e.nickname, prev: e.prev_rank, value: t(g.game === 'sudoku' ? 'solvedCount' : 'winsCount', { n: e.wins }) })) ?? null} />
              </Fragment>
            );
          })}
        </div>
        {left > 0 && <MoreButton onClick={more}>{t('rxMoreGames', { n: left })}</MoreButton>}
        <RecordRead paths={paths} moment="rank" lead={(p) => items.find((x) => catalogOf(x.game)?.href === p)?.title ?? ''} className="mt-6" />
      </Section>
    </>
  );
}
