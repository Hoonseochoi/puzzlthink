"use client";

import { useTranslations } from 'next-intl';
import type { GameId } from '@/lib/gameCatalog';
import { ICE_SEASON_END } from '@/lib/homeToday';
import { timeLeft, useNow } from '@/lib/useNow';
import type { HomeBoard } from './useHomeBoard';
import { accOf } from '@/lib/half/share';

export type DailyEntry = { key: string; href: '/ox-quiz' | '/puzzle-half' | '/puzzle-cube' | '/proposition-go' | '/parking' | '/ice-delivery' | '/fog-slither' | '/region-war'; game?: GameId; name: string; done: boolean; sub: string };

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
 * 산타의 빙판 배달 leaves with its season and 지역대전 between seasons (`region`: its end; undefined = not known, null = none).
 */
export function useDailyEntries(board: HomeBoard | null | undefined, region: string | null | undefined): DailyEntry[] {
  const t = useTranslations('Daily');
  const now = useNow();
  const left = useTimeLeft();
  const me = board?.me ?? null;
  const cube = me?.cube;
  const entries: Omit<DailyEntry, 'name'>[] = [
    // shown from the first paint (as the cube is): a tile that arrives later at the head makes the row re-snap to the cube and hides it off the left edge
    ...(board?.oxOpen !== false ? [{ key: 'ox', href: '/ox-quiz', game: 'oxQuiz', done: !!me?.oxMe?.over, sub: me?.oxMe?.over ? t(me.oxMe.void ? 'oxVoid' : 'oxDone', { n: me.oxMe.score }) : me?.oxMe ? t('oxOn', { n: me.oxMe.score }) : t('s_ox') } as const] : []),
    ...(board?.halfOpen !== false ? [{ key: 'half', href: '/puzzle-half', game: 'puzzleHalf', done: me?.halfMe?.acc != null, sub: me?.halfMe?.acc != null ? t('halfDone', { n: accOf(me.halfMe.acc) }) : me?.halfMe?.n ? t('halfLeft', { n: 10 - me.halfMe.n }) : t('s_half') } as const] : []),
    { key: 'cube', href: '/puzzle-cube', game: 'puzzleCube', done: cube?.ms != null, sub: cube?.ms != null ? t('cubeDone', { s: (cube.ms / 1000).toFixed(1) }) : cube?.left === 0 ? t('cubeOut') : cube && cube.left < 3 ? t('cubeLeft', { n: cube.left }) : t('s_cube') },
    { key: 'prop', href: '/proposition-go', game: 'propositionGo', done: me?.prop === 'clear', sub: me?.prop === 'clear' ? t('propDone') : me?.prop === 'running' ? t('propRunning') : me?.prop ? t('propOut') : t('s_prop') },
    { key: 'parking', href: '/parking', game: 'parking', done: !!me?.parking, sub: me?.parking ? t('parkingDone', { n: me.parking }) : t('s_parking') },
    ...(board?.ice !== false && now < ICE_SEASON_END ? [{ key: 'ice', href: '/ice-delivery', game: 'iceDelivery', done: !!me?.ice, sub: me?.ice ? t('iceDone', { n: me.ice, m: me.iceMaps }) : t('s_ice') } as const] : []),
    { key: 'fog', href: '/fog-slither', game: 'fogSlither', done: !!me?.fog, sub: me?.fog ? t('fogDone', { n: me.fog }) : t('s_fog') },
    ...(region !== null ? [{ key: 'region', href: '/region-war', done: !!me?.region, sub: me?.region ? t('regionDone', { n: me.region }) : left(region) ?? t('s_region') } as const] : []),
  ];
  return entries.map((e) => ({ ...e, name: t(`d_${e.key}`) }));
}
