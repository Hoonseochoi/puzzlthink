import { useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { type MatchDetail, type MatchKind, type MatchResult, matchGame } from '@/lib/matchRecords';
import type { GameId } from '@/lib/stats';

const LEVELS = new Set(['easy', 'normal', 'hard', 'hell', 'top']);
const ENDINGS = new Set(['resign', 'timeout', 'abandon']);

/** The words of a match: game, opponent, result and a short line of detail. Shared by 내 대전 기록 and the 복기 page. */
export function useMatchText() {
  const t = useTranslations('MatchText');
  const tc = useTranslations('Common');
  const gameName = useCallback((id: GameId) => { const g = matchGame(id); return g ? tc(g.label) : id; }, [tc]);
  const kindName = (kind: MatchKind, level: string | null) => (kind === 'ai' && level && LEVELS.has(level) ? `${t('ai')} · ${t(`level_${level}`)}` : t(kind));
  const resultName = (game: GameId | null, r: MatchResult) => t(game === 'heavy13' ? `heavy_${r}` : game === 'russian_roulette' && r !== 'draw' ? `roulette_${r}` : r);
  /** 3승 1패, or the words of the two games that are not won and lost. */
  const line = (game: GameId, r: { w: number; l: number; d: number }) => t(game === 'heavy13' ? 'heavyLine' : game === 'russian_roulette' ? 'rouletteLine' : r.d ? 'wldLine' : 'wlLine', r);
  const endingName = (reason: unknown) => (typeof reason === 'string' && ENDINGS.has(reason) ? t(`end_${reason}`) : null);
  const detailLine = (d: MatchDetail) => {
    const n = (key: string) => (typeof d[key] === 'number' ? (d[key] as number) : null);
    const moves = n('moves') ?? n('turns'), rounds = n('rounds'), players = n('players'), place = n('rank') ?? n('place');
    return [
      place && t('place', { n: place }),
      players && players > 2 && t('players', { n: players }),
      typeof d.score === 'string' && /^\d+\s*[-:]\s*\d+$/.test(d.score) && d.score.replace(/\s*[-:]\s*/, ' : '),
      rounds && t('rounds', { n: rounds }), moves && t('moves', { n: moves }),
      d.resign === true || d.resigned === true ? t('end_resign') : endingName(d.reason),
    ].filter(Boolean).join(' · ');
  };
  return { gameName, kindName, resultName, line, detailLine, endingName };
}
