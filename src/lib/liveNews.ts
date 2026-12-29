/** The live news as the database sends it (supabase/migrations/*_live_*.sql): the words, the icon and the link of each kind,
 *  shared by the pill at the top of every page (LiveIsland) and the news on the home page (homeData). */
import { GAME_LABEL } from '@/components/HallCelebration';
import { CERT_GAMES } from './hardClear';
import { SONG_TITLES } from './stage/titles';
import type { GameId } from './stats';

export type LiveNews = { id: number; kind: string; game: string | null; name: string; other: string | null; value: number | null; note?: string | null };
type T = (key: string, values?: Record<string, string | number>) => string;

/** Every kind this page can word. Any other kind comes from a newer deploy and is left out. */
const ICON: Record<string, string> = {
  slither_claim: '🔗', slither_take: '⚔️', open_win: '🔥', hall_rank: '🏆', hard_clear: '👑', hell_clear: '💀',
  top_rank: '🥇', stage_top: '🎧', stage_all: '🎤', stage_full: '💯', stage_clear: '🎵', day_top: '🥇', half_exact: '✂️', ox_score: '⭕', cube_solve: '🧊', tower_floor: '🗼', map_take: '⚔️',
};
export const liveIcon = (kind: string): string | undefined => (Object.hasOwn(ICON, kind) ? ICON[kind] : undefined);

const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`;

/** t: the 'Live' words, tc: the 'Common' ones (the games' names). '' for a kind this page does not know. */
export function liveText(e: LiveNews, t: T, tc: T, locale: string): string {
  const { name } = e, other = e.other ?? '', n = e.value ?? 1;
  const game = e.game && GAME_LABEL[e.game as GameId] ? tc(GAME_LABEL[e.game as GameId]) : '';
  const titles = e.note && Object.hasOwn(SONG_TITLES, e.note) ? SONG_TITLES[e.note] : null;
  const song = titles ? titles[locale === 'en' ? 'en' : 'ko'] : game;
  switch (e.kind) {
    case 'slither_claim': return t('slitherClaim', { name, time: e.value ? clock(e.value) : '' });
    case 'slither_take': return !other ? t('slitherTakeAnon', { name }) : n >= 2 ? t('slitherTakeN', { name, other, n }) : t('slitherTake', { name, other });
    case 'open_win': return t('openWin', { name, game });
    case 'hall_rank': return t('hallRank', { name, game, rank: n });
    case 'hell_clear': return t('hellClear', { name, game, n });
    case 'hard_clear': return t('hardClear', { name, game, n });
    case 'top_rank': return t('topRank', { name, game });
    case 'stage_all': return t('stageAll', { name });
    case 'stage_top': return t('stageTop', { name, song });
    case 'stage_full': return t('stageFull', { name, song });
    case 'stage_clear': return t('stageClear', { name, song, grade: other });
    case 'day_top': return t('dayTop', { name, game });
    case 'half_exact': return t('halfExact', { name, n });
    case 'ox_score': return t('oxScore', { name, n });
    case 'cube_solve': return t('cubeSolve', { name, time: clock(n) });
    case 'tower_floor': return n >= 100 ? t('towerTop', { name }) : t('towerFloor', { name, n });
    case 'map_take': return other ? t('mapTake', { name, other, game }) : t('mapTakeAnon', { name, game });
    default: return '';
  }
}

export function liveHref(e: Pick<LiveNews, 'kind' | 'game' | 'note'>): string {
  if (e.kind.startsWith('slither_')) return '/slitherlink?mode=beat#play';
  if (e.game === 'puzzle_tower') return '/puzzle-tower';
  if (e.game === 'puzzle_stage') return e.note && Object.hasOwn(SONG_TITLES, e.note) ? `/puzzle-stage?song=${e.note}` : '/puzzle-stage';
  return (e.game && CERT_GAMES[e.game as GameId]?.href) || '/';
}
