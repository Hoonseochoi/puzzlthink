'use client';
// 보상의 이름과 여는 방법을 글로. 조건은 보상표(lib/stage/rewards.ts)에서만 와요.
import { useLocale, useTranslations } from 'next-intl';
import { RATING_MAX } from '@/lib/stage/level';
import { hardsOf, reaches, songOfSkin, type Need, type Reward, type Slot, type Win } from '@/lib/stage/rewards';
import { songById, type Song } from '@/lib/stage/songs';
import { stageIconNameKey, type StageTier } from './StageIcons';

const KEY = { skin: 'rwSkin', note: 'rwNote', pad: 'rwPad', count: 'rwCounts', icon: 'rwIcon' } as const satisfies Record<Slot, string>;
export function useRewardText() {
  const t = useTranslations('PuzzleStage'), ti = useTranslations('Icons'), ko = useLocale() !== 'en', title = (s: Song | null) => (s ? (ko ? s.ko.title : s.en.title) : '');
  const slot = (s: Slot) => t(KEY[s]);
  const name = (r: Pick<Reward, 'slot' | 'id'>) => { if (r.slot === 'icon') return ti(stageIconNameKey(r.id.slice(3) as StageTier)); const s = r.slot === 'skin' ? songOfSkin(r.id) : null; return s ? t('rwSkinSong', { song: title(s) }) : t(`${KEY[r.slot]}_${r.id}`); };
  const how = (need: Need | undefined, wins: readonly Win[] = []) => {
    if (!need) return t('rwFree');
    const grade = need.grade === 'S' ? 'S' : t('rwOrMore', { grade: need.grade });
    if ('song' in need) return t('rwNeedSong', { song: title(songById(need.song)), grade });
    if ('stones' in need) return need.stones >= RATING_MAX ? t('rwNeedTop', { grade }) : t('rwNeedStones', { n: need.stones, grade });
    if ('hard' in need) return `${t('rwNeedHard', { n: need.hard, grade })} · ${t('rwProgress', { have: Math.min(hardsOf(wins, need.grade), need.hard), n: need.hard })}`;
    const have = new Set(wins.filter((w) => reaches(w.grade, need.grade)).map((w) => `${w.song}:${w.diff}`)).size;
    return `${t('rwNeedStages', { n: need.stages, grade })} · ${t('rwProgress', { have: Math.min(have, need.stages), n: need.stages })}`;
  };
  return { slot, name, how };
}
