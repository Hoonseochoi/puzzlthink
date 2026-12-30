"use client";

import { useCallback, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { type GameId, type RankRow, type TopRow, fetchOpenTop, myOpenPlace } from '@/lib/stats';
import { useAuth } from '../AuthProvider';
import { GAME_LABEL } from '../HallCelebration';
import { GAMES } from '../OpenRankingBoard';
import { byGameOrder } from '../recordOrder';
import { BoardCard, GamePick, GRID, MoreButton, catalogOf, useBoardPick, useEach } from './cards';
import { Section } from './kit';

type Ranking = { top: TopRow[]; near: RankRow[] };

/** 오픈대전 랭킹: the first five of each game and, signed in, my own place. Only the games on screen are asked for. */
export default function OpenBoard() {
  const t = useTranslations('OpenRanking');
  const tr = useTranslations('Records');
  const tc = useTranslations('Common');
  const { user, ready } = useAuth();
  const items = useMemo(() => byGameOrder(GAMES, (g) => g.id, () => true).map((g) => ({ key: g.id, game: g.id, title: tc(GAME_LABEL[g.id]) })), [tc]);
  const { shown, picked, setPicked, left, more } = useBoardPick(items, 12);
  const signedIn = !!user;
  const load = useCallback(async (key: string): Promise<Ranking> => {
    const [top, place] = await Promise.all([fetchOpenTop(key as GameId), signedIn ? myOpenPlace(key as GameId) : null]);
    return { top: top ?? [], near: place?.near ?? [] };
  }, [signedIn]);
  const got = useEach(ready ? shown.map((g) => g.key) : [], load, user?.id ?? 'out');
  const wl = (r: { wins: number; losses: number; draws: number }) => { const n = r.wins + r.losses + r.draws; return `${t('wl', { w: r.wins, l: r.losses })} · ${n ? Math.round((r.wins / n) * 100) : 0}%`; };

  return (
    <Section id="open-ranking" title={t('title')} note={signedIn ? tr('rxOpenNote') : `${tr('rxOpenNote')} ${t('loginToSee')}`} className="mt-6 scroll-mt-24" action={<GamePick items={items} value={picked} onChange={setPicked} all={tr('mtFilterAllGames')} label={tr('mtFilterGame')} />}>
      <div className={GRID}>
        {shown.map((g) => {
          const ranking = got(g.key), me = ranking?.near.find((r) => r.is_me), liar = g.game === 'hidden_word_liar';
          return (
            <BoardCard key={g.key} game={g.game} title={liar ? `${g.title} · ${t('liarOrder')}` : g.title} href={catalogOf(g.game)?.href} empty={t('empty')} more={tr('rxFive')}
              rows={ranking?.top.map((r) => ({ rank: r.rank, name: r.nickname ?? 'Player', prev: r.prev_rank, value: wl(r) })) ?? null}
              footer={signedIn && <p className="flex min-h-9 items-center gap-2 break-keep text-[12.5px] font-bold leading-[17px] text-black/60">
                {!ranking ? t('myPlace') : !me || me.rank === null ? liar ? t('notRankedLiar') : t('notRanked', { n: Math.max(1, 3 - (me?.wins ?? 0)), w: me?.wins ?? 0, l: me?.losses ?? 0 })
                  : <><span className="shrink-0">{t('myPlace')}</span><b className="ml-auto text-[17px] font-black tabular-nums text-[#c8401f]">{tr('rxRank', { n: me.rank })}</b><span className="shrink-0 font-black tabular-nums">{wl(me)}</span></>}
              </p>} />
          );
        })}
      </div>
      {left > 0 && <MoreButton onClick={more}>{tr('rxMoreGames', { n: Math.min(left, 12) })}</MoreButton>}
    </Section>
  );
}
