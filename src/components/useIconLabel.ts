"use client";

import { hpNameKey } from './HallPerkIcons';
import { useCallback } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { CERT_GAMES } from '@/lib/hardClear';
import { parseIcon } from './ProfileIcons';
import { championEdition } from './StoneAvatar';
import { detectiveNameKey } from './DetectiveIcons';
import { mansionNameKey } from './MansionIcons';
import { contestNameKey } from './ContestIcons';
import { regionNameKey } from './SlitherRegionIcons';
import { gsbNameKey } from './goldSilverBronze/GsbIcons';
import { chNameKey } from './choiceHoldem/ChIcons';
import { pkNameKey } from './parking/ParkingIcons';
import { hfNameKey } from './puzzleHalf/HalfIcons';
import { oxNameKey } from './oxQuiz/OxIcons';
import { stageIconNameKey } from './puzzleStage/StageIcons';
import { cbNameKey } from './puzzleCube/CubeIcons';
import { psNameKey } from './puzzleSnug/SnugIcons';
import { sdNameKey } from './iceDelivery/IceIcons';
import { paNameKey } from './paintIt/PaintIcons';
import { towerIconNameKey } from './puzzleTower/TowerIcons';
import { tdIconNameKey } from './threeDoors/TdIcons';

/** A 피스 경쟁전 champion stone's name ('다이아몬드', '루비'…): 1W and 2W have their own, later weeks their edition's. */
export function useChampName() {
  const tr = useTranslations('Records');
  return useCallback((week: number, place: 1 | 2 | 3) => {
    if (tr.has(`stoneChampName.w${week}_${place}`)) return tr(`stoneChampName.w${week}_${place}`);
    const e = championEdition(week);
    return e === null ? '' : tr(`stoneChampName.${e}_${place}`);
  }, [tr]);
}

/** A readable name for an icon id: '피스 2W 1위 · 다이아몬드', '2048 달성', '벽바둑 1위', '십이장기 어려움 클리어', '플레이 30시간'… */
export function useIconLabel() {
  const t = useTranslations('Icons');
  const champ = useChampName();
  const locale = useLocale();
  return (icon: string) => {
    const ref = parseIcon(icon);
    if (!ref) return icon;
    if (ref.kind === 'piece') return t('pieceLabel', { week: ref.week, place: ref.place, name: champ(ref.week, ref.place) });
    if (ref.kind === 'hell') return t('hellLabel', { week: ref.week, place: ref.place, name: t(`hellName${ref.place}`) });
    if (ref.kind === 'open') return t('openLabel', { place: ref.place });
    if (ref.kind === 'm2048') return t('m2048', { n: ref.tier });
    if (ref.kind === 'hard') return t('hardClear', { game: CERT_GAMES[ref.game][locale === 'en' ? 'en' : 'ko'] });
    if (ref.kind === 'friendWin') return t('friendWin');
    if (ref.kind === 'openWin') return t('openWin');
    if (ref.kind === 'hellClear') return t('hellClear');
    if (ref.kind === 'mission') return t(`mission_${ref.mission}`);
    if (ref.kind === 'tester') return t(`tester_${ref.tier}`);
    if (ref.kind === 'liar') return t('liarWin');
    if (ref.kind === 'tower') return t('towerN', { n: ref.tier });
    if (ref.kind === 'detective') return t(detectiveNameKey(ref.tier));
    if (ref.kind === 'mansion') return t(mansionNameKey(ref.tier));
    if (ref.kind === 'contest') return t(contestNameKey(ref.tier));
    if (ref.kind === 'region') return t(regionNameKey(ref.tier));
    if (ref.kind === 'gsb') return t(gsbNameKey(ref.tier));
    if (ref.kind === 'choice') return t(chNameKey(ref.tier));
    if (ref.kind === 'parking') return t(pkNameKey(ref.tier));
    if (ref.kind === 'half') return t(hfNameKey(ref.tier));
    if (ref.kind === 'ox') return t(oxNameKey(ref.tier));
    if (ref.kind === 'cube') return t(cbNameKey(ref.tier));
    if (ref.kind === 'paint') return t(paNameKey(ref.tier));
    if (ref.kind === 'santa') return t(sdNameKey(ref.tier));
    if (ref.kind === 'snug') return t(psNameKey(ref.tier));
    if (ref.kind === 'ptower') return t(towerIconNameKey(ref.floor));
    if (ref.kind === 'luck') return t(tdIconNameKey(ref.rooms));
    if (ref.kind === 'curse') return t('td_curse');
    if (ref.kind === 'dev') return t('dev_founder');
    if (ref.kind === 'event') return t(`ev_${ref.event}`);
    if (ref.kind === 'stage') return t(stageIconNameKey(ref.tier));
    if (ref.kind === 'perk') return t(hpNameKey(ref.tier));
    if (ref.kind === 'composer') return t('stage_composer');
    if (ref.kind === 'app') return t('app_welcome');
    if (ref.kind === 'play') return t('playHours', { n: ref.hours });
    if (ref.game === 'blockglass') return t('crownCrystal');
    if (ref.game === 'three_doors') return t('crownLuck');
    return t('crown', { game: CERT_GAMES[ref.game][locale === 'en' ? 'en' : 'ko'] });
  };
}
