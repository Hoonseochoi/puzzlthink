"use client";

import { useTranslations } from 'next-intl';
import type { GameId } from '@/lib/gameCatalog';
import { timeLeft, useNow } from '@/lib/useNow';
import type { HomeBoard } from './useHomeBoard';
import { accOf } from '@/lib/half/share';

export type DailyEntry = { key: string; href: '/paint-it' | '/ox-quiz' | '/puzzle-half' | '/proposition-go' | '/parking' | '/fog-slither' | '/region-war'; game?: GameId; name: string; done: boolean; sub: string };

/** "2일 남음" / "3시간 남음" / "12분 남음". */
export function useTimeLeft() {
  const t = useTranslations('Daily');
  const now = useNow();
  return (ends: string | null | undefined) => {
    const left = ends && now ? timeLeft(Date.parse(ends), now) : null;
    return !left ? null : left.d ? t('leftDays', { n: left.d }) : left.h ? t('leftHours', { n: left.h }) : t('leftMinutes', { n: left.m });
  };
}

/**
 * What renews daily, for 오늘의 도전 on the home and in the phone menu. Every mark comes from home_board() (the tables the
 * games keep): done = cleared at least once today (KST). A guest, or a page that could not ask, sees plain entries.
 * The order is by plays a day (12/27–12/29). 큐브 left the row on 12/30: its game stays on the shelves. Paint it joined on 1/2 (its plays
 * are not known yet).
 * 지역대전 leaves between seasons (`region`: its end; undefined = not known, null = none).
 */
export function useDailyEntries(board: HomeBoard | null | undefined, region: string | null | undefined): DailyEntry[] {
  const t = useTranslations('Daily');
  const left = useTimeLeft();
  const me = board?.me ?? null;
  const entries: Omit<DailyEntry, 'name'>[] = [
    { key: 'fog', href: '/fog-slither', game: 'fogSlither', done: !!me?.fog, sub: me?.fog ? t('fogDone', { n: me.fog }) : t('s_fog') },
    ...(region !== null ? [{ key: 'region', href: '/region-war', done: !!me?.region, sub: me?.region ? t('regionDone', { n: me.region }) : left(region) ?? t('s_region') } as const] : []),
    { key: 'parking', href: '/parking', game: 'parking', done: !!me?.parking, sub: me?.parking ? t('parkingDone', { n: me.parking }) : t('s_parking') },
    ...(board?.paintOpen !== false ? [{ key: 'paint', href: '/paint-it', game: 'paintIt', done: !!me?.paint, sub: me?.paint ? t('paintDone', { n: me.paint, all: me.paintMaps ?? 33 }) : t('s_paint') } as const] : []),
    // shown from the first paint, before the board answers: a tile that arrives later makes the row re-snap
    ...(!board || board.oxOpen ? [{ key: 'ox', href: '/ox-quiz', game: 'oxQuiz', done: !!me?.oxMe?.over, sub: me?.oxMe?.over ? t(me.oxMe.void ? 'oxVoid' : 'oxDone', { n: me.oxMe.score }) : me?.oxMe ? t('oxOn', { n: me.oxMe.score }) : t('s_ox') } as const] : []),
    ...(board?.halfOpen !== false ? [{ key: 'half', href: '/puzzle-half', game: 'puzzleHalf', done: me?.halfMe?.acc != null, sub: me?.halfMe?.acc != null ? t('halfDone', { n: accOf(me.halfMe.acc) }) : me?.halfMe?.n ? t('halfLeft', { n: 10 - me.halfMe.n }) : t('s_half') } as const] : []),
    { key: 'prop', href: '/proposition-go', game: 'propositionGo', done: me?.prop === 'clear', sub: me?.prop === 'clear' ? t('propDone') : me?.prop === 'running' ? t('propRunning') : me?.prop ? t('propOut') : t('s_prop') },
  ];
  return entries.map((e) => ({ ...e, name: t(`d_${e.key}`) }));
}
