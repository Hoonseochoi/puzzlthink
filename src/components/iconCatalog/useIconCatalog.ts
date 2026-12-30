"use client";

import { HP_TIERS, hpNameKey } from '../HallPerkIcons';
import { useMemo, useSyncExternalStore } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import type { GameId } from '@/lib/stats';
import { CERT_GAMES, HARD_GAMES } from '@/lib/hardClear';
import { gameFromSlug, hasCrown, rankSlug } from '@/lib/rankings';
import { GAMES } from '@/lib/gameCatalog';
import { hiddenGameOfPath, PLAY_TESTER_RECRUIT_OPEN } from '@/lib/playApp';
import { piecePeriodOf } from '@/lib/pieceWallet';
import { shareEventOpen } from '@/lib/shareEvent';
import { ICE_SEASON_END } from '@/lib/homeToday';
import { BUILT_AT } from '@/lib/season';
import { subscribeSeason } from '@/lib/useSeason';
import { NY27_END } from '@/lib/regionWar';
import { TD_CURSE_STREAK, curseOneIn } from '@/lib/threeDoors';
import { MY_ICON_ANCHOR } from '../StonePicker';
import { STONE_COLORS } from '../StoneAvatar';
import { useChampName } from '../useIconLabel';
import { M2048_TIERS } from '../ProfileIcons';
import { PLAY_HOURS } from '../BadgeIcons';
import { MISSIONS, type Mission } from '../MissionIcons';
import { TESTER_TIERS } from '../TesterIcons';
import { TOWER_TIERS } from '../logic/BlockTower';
import { DETECTIVE_CASE, DETECTIVE_GRADES, DETECTIVE_RANKS, detectiveNameKey } from '../DetectiveIcons';
import { MANSION_BADGES, MANSION_CASE, MANSION_GRADES, MANSION_RANKS, mansionNameKey } from '../MansionIcons';
import { CONTEST_BADGES, CONTEST_CASE, CONTEST_GRADES, CONTEST_RANKS, contestNameKey } from '../ContestIcons';
import { REGION_TIERS, type RegionTier, regionKey, regionNameKey } from '../SlitherRegionIcons';
import { GSB_TIERS, gsbNameKey } from '../goldSilverBronze/GsbIcons';
import { CH_TIERS, chNameKey } from '../choiceHoldem/ChIcons';
import { PK_TIERS, pkNameKey } from '../parking/ParkingIcons';
import { HF_TIERS, hfNameKey } from '../puzzleHalf/HalfIcons';
import { OX_TIERS, oxNameKey } from '../oxQuiz/OxIcons';
import { STAGE_TIERS, stageIconNameKey } from '../puzzleStage/StageIcons';
import { CB_TIERS, cbNameKey } from '../puzzleCube/CubeIcons';
import { SD_TIERS, sdNameKey } from '../iceDelivery/IceIcons';
import { PS_TIERS, psNameKey } from '../puzzleSnug/SnugIcons';
import { TOWER_ICON_FLOORS, towerIconNameKey } from '../puzzleTower/TowerIcons';
import { TD_BADGE_ROOMS, tdIconNameKey } from '../threeDoors/TdIcons';

/** Where an icon is earned: a page of ours, or the 공유 이벤트 dialog. */
export type IconGo = { label: string; href: string; hash?: string } | { label: string; share: true };
export type CatalogIcon = {
  /** Icon id as owned and counted ('h-1' for every 블랙피스 week's 1st). */ id: string;
  /** Icon id to draw. */ art: string;
  name: string;
  /** How to get it: a sentence or two. */ how: string;
  /** Whether it is kept, moves on, or how rare it is. */ note?: string;
  go?: IconGo[];
  /** No longer given. */ over?: boolean;
  /** A free colour: everyone has it, nobody "holds" it. */ free?: boolean;
  mission?: Mission;
  hours?: number;
  /** The game it belongs to, when the Play app hides that game. */ hiddenGame?: string;
};
export type CatalogRow = { id: string; label: string; icons: CatalogIcon[]; free?: boolean };
export type CatalogSection = { id: 'play' | 'rank' | 'event' | 'over'; title: string; rows: CatalogRow[] };

/** Games in the order of the site's own game list, so a game has the same place in every row. */
const PLACE = new Map(GAMES.map((g, i) => [g.href as string, i]));
const inListOrder = (games: GameId[]) => {
  const at = (g: GameId) => PLACE.get(CERT_GAMES[g].href) ?? (g === 'blockglass' ? PLACE.get('/block-stack')! + 0.5 : GAMES.length);
  return [...games].sort((a, b) => at(a) - at(b));
};
export const CROWN_GAMES = inListOrder((Object.keys(CERT_GAMES) as GameId[]).filter((g) => hasCrown(g) && gameFromSlug(rankSlug(g))));
const HARD = inListOrder(HARD_GAMES);

/** Low → high, as the icons themselves rank (IconUnlock's weights). */
const REGION_ORDER: RegionTier[] = ['join', 'badge', 'king', 'pt1', 'ny27', 'ny27-1', 'champ-3', 'champ-2', 'champ-1', 'throne'];
/**
 * rw-win: only seasons before 퍼즐띵크 지역대전 (from 2026-12-21) gave it; every season since gives rw-pt1 in its place
 * (rw_settings.pt_from in 20271230100000_pt_region_war.sql). The browser has no copy of that date, so it is written here.
 */
const REGION_OVER: RegionTier[] = REGION_TIERS.filter((tier) => tier === 'win');
/** The 2027 New Year season's two: earned until it ends. */
const REGION_NY27: RegionTier[] = ['ny27', 'ny27-1'];
const lowToHigh = <T,>(podium: readonly T[]) => [...podium].reverse();
const PLACES = [3, 2, 1] as const;

/** What can be earned at a moment: the 피스 경쟁전 week, and whether the two dated events still run. */
const windowsAt = (ms: number) => `${piecePeriodOf(ms)}|${shareEventOpen(ms) ? 1 : 0}|${ms < ICE_SEASON_END ? 1 : 0}|${ms < NY27_END ? 1 : 0}`;
/** Read on the player's clock; while hydrating, as of the build, like every dated thing on a stored page (useSeason). */
function useWindows() {
  const [week, share, ice, ny27] = useSyncExternalStore(subscribeSeason, () => windowsAt(Date.now()), () => windowsAt(BUILT_AT)).split('|').map(Number);
  return { week, share: share === 1, ice: ice === 1, ny27: ny27 === 1 };
}

/**
 * The 아이콘 컬렉션's contents: every profile icon with how it is earned and where to go for it, in rows, in sections.
 * What cannot be earned any more moves to the last section by itself as its window closes (piecePeriodOf, SHARE_EVENT_END,
 * ICE_SEASON_END, PLAY_TESTER_RECRUIT_OPEN).
 * `appGift`: show the Play app's welcome gift (the website never advertises it). `ep3`: show 퍼즐 크라임 EP.3's set.
 * `stage`: show PUZZLSTAGE's set (lib/stage/open.ts).
 */
export function useIconCatalog({ appGift, ep3, stage }: { appGift: boolean; ep3: boolean; stage: boolean }): CatalogSection[] {
  const t = useTranslations('IconCollection');
  const ti = useTranslations('Icons');
  const tr = useTranslations('Records');
  const champ = useChampName();
  const en = useLocale() === 'en';
  const { week, share, ice, ny27 } = useWindows();

  return useMemo(() => {
    const keep = t('noteKeep');
    const game = (href: string): IconGo => ({ label: t('goGame'), href });
    const gameName = (g: GameId) => CERT_GAMES[g][en ? 'en' : 'ko'];
    const gone = (icon: CatalogIcon): CatalogIcon => ({ ...icon, over: true, note: undefined });
    const icon = (id: string, name: string, how: string, go: IconGo[], note = keep): CatalogIcon => ({ id, art: id, name, how, go, note });
    const row = (id: string, label: string, icons: CatalogIcon[], free?: boolean): CatalogRow => ({ id, label, icons, free });

    // 퍼즐 크라임: the case, the first run's grade, the badges, then the ranking places
    const crime = (prefix: 'pc' | 'pm' | 'pg', desc: 'crimeDesc' | 'mansionDesc' | 'contestDesc', nameKey: (tier: never) => string, href: string,
      sets: { base: readonly string[]; grades: readonly string[]; badges: readonly string[]; ranks: readonly string[] }) => {
      const make = (tier: string, note: string) => icon(`${prefix}-${tier}`, ti(nameKey(tier as never)), t(`${desc}_${tier}`), [{ label: t('goCase'), href }], note);
      return [
        ...sets.base.map((x) => make(x, keep)), ...sets.grades.map((x) => make(x, t('noteGrade'))),
        ...sets.badges.map((x) => make(x, keep)), ...lowToHigh(sets.ranks).map((x) => make(x, t('noteHold'))),
      ];
    };

    const play: CatalogRow[] = [
      row('colors', t('rowColors'), STONE_COLORS.map((c) => ({
        id: c, art: c, name: tr(`stoneColor.${c}`), how: t('howColor'), go: [{ label: t('goPick'), href: '/records', hash: MY_ICON_ANCHOR }], free: true,
      })), true),
      row('first', t('rowFirst'), [
        icon('fw', ti('friendWin'), t('howFw'), [{ label: t('goGames'), href: '/game-list' }]),
        icon('ow', ti('openWin'), t('howOw'), [{ label: t('goOpen'), href: '/', hash: 'open-match' }]),
        icon('hc', ti('hellClear'), t('howHc'), [{ label: t('goHell'), href: '/hell' }]),
        icon('lw', ti('liarWin'), t('howLw'), [game('/hidden-word-liar')]),
      ]),
      row('time', t('rowPlay'), PLAY_HOURS.map((n) => ({ ...icon(`t${n}`, ti('playHours', { n }), t('howPlay', { n }), [{ label: t('goGames'), href: '/game-list' }]), hours: n }))),
      row('hard', t('rowHard'), HARD.map((g) => icon(`x-${g}`, ti('hardClear', { game: gameName(g) }), t('howHard', { game: gameName(g) }), [game(CERT_GAMES[g].href)]))),
      row('ptower', t('rowPtower'), TOWER_ICON_FLOORS.map((n) => icon(`tw-${n}`, ti(towerIconNameKey(n)), t('ptowerDesc', { n }), [game('/puzzle-tower')]))),
      row('crime1', t('rowCrime', { n: 1 }), crime('pc', 'crimeDesc', detectiveNameKey, '/missing-study', { base: DETECTIVE_CASE, grades: DETECTIVE_GRADES, badges: [], ranks: DETECTIVE_RANKS })),
      row('crime2', t('rowCrime', { n: 2 }), crime('pm', 'mansionDesc', mansionNameKey, '/puzzle-mansion', { base: MANSION_CASE, grades: MANSION_GRADES, badges: MANSION_BADGES, ranks: MANSION_RANKS })),
      ...(ep3 ? [row('crime3', t('rowCrime', { n: 3 }), crime('pg', 'contestDesc', contestNameKey, '/puzzle-contest', { base: CONTEST_CASE, grades: CONTEST_GRADES, badges: CONTEST_BADGES, ranks: CONTEST_RANKS }))] : []),
      row('region', t('rowRegion'), REGION_ORDER.filter((x) => ny27 || !REGION_NY27.includes(x)).map((x) => icon(`rw-${x}`, ti(regionNameKey(x)), t(`regionDesc_${regionKey(x)}`), [{ label: t('goRegion'), href: '/region-war' }]))),
      row('parking', t('rowParking'), PK_TIERS.map((x) => icon(`pk-${x}`, ti(pkNameKey(x)), t(`pkDesc_${x}`), [game('/parking')]))),
      row('snug', t('rowSnug'), PS_TIERS.map((x) => icon(`ps-${x}`, ti(psNameKey(x)), t(`psDesc_${x}`), [game('/puzzle-snug')]))),
      row('doors', t('rowDoors'), [
        ...TD_BADGE_ROOMS.map((n) => icon(`td-${n}`, ti(tdIconNameKey(n)), t('tdDesc', { n }), [game('/three-doors')], `${t(`tdOdds_${n}`)} · ${keep}`)),
        icon('td-curse', ti('td_curse'), t('tdCurseDesc', { n: TD_CURSE_STREAK }), [game('/three-doors')], `${t('tdCurseOdds', { x: curseOneIn().toLocaleString('en-US'), pct: (100 / curseOneIn()).toFixed(2) })} · ${keep}`),
      ]),
      row('m2048', t('row2048'), M2048_TIERS.map((n) => icon(`m${n}`, ti('m2048', { n }), t('how2048', { n: String(n) }), [game('/2048')]))),
      row('block', t('rowBlock'), TOWER_TIERS.map((n) => icon(`bt-${n}`, ti('towerN', { n }), t(`towerNeed${n}`), [game('/block-stack')]))),
      row('gsb', t('rowGsb'), GSB_TIERS.map((x) => icon(`gs-${x}`, ti(gsbNameKey(x)), t(`gsbDesc_${x}`), [game('/gold-silver-bronze')]))),
      row('choice', t('rowChoice'), CH_TIERS.map((x) => icon(`ch-${x}`, ti(chNameKey(x)), t(`chDesc_${x}`), [game('/choice-holdem')]))),
      ...(stage ? [row('stage', t('rowStage'), STAGE_TIERS.map((x) => icon(`st-${x}`, ti(stageIconNameKey(x)), t(`stDesc_${x}`), [game('/puzzle-stage')], keep)))] : []),
      row('ox', t('rowOx'), OX_TIERS.map((x) => icon(`ox-${x}`, ti(oxNameKey(x)), t(`oxDesc_${x}`), [game('/ox-quiz')], keep))),
      row('half', t('rowHalf'), HF_TIERS.map((x) => icon(`hf-${x}`, ti(hfNameKey(x)), t(`hfDesc_${x}`), [game('/puzzle-half')], keep))),
      row('cube', t('rowCube'), CB_TIERS.map((x) => icon(`cb-${x}`, ti(cbNameKey(x)), t(`cbDesc_${x}`), [game('/puzzle-cube')], x === 'king' ? t('noteMove') : keep))),
    ];

    const race: IconGo = { label: t('goRace'), href: '/records', hash: 'competition' };
    const piece = (w: number, place: 1 | 2 | 3, how: string, note: string) =>
      icon(`w${w}-${place}`, ti('pieceLabel', { week: w, place, name: champ(w, place) }), how, [race], note);
    const rank: CatalogRow[] = [
      row('perk', t('rowPerk'), HP_TIERS.map((n) => icon(`hp-${n}`, ti(hpNameKey(n)), t(`howPerk${n}`), [{ label: t('goHall'), href: '/records', hash: 'total' }], keep))),
      row('piece', t('rowPiece'), PLACES.map((place) => piece(week, place, t('howPiece', { week, place }), t('noteWeekly')))),
      row('hell', t('rowHell'), PLACES.map((place) => ({
        ...icon(`h-${place}`, ti(`hellName${place}`), t('howHell', { place }), [{ label: t('goHell'), href: '/hell' }, { label: t('goRanking'), href: '/records', hash: 'black-piece' }], t('noteWeekly')), art: `h1-${place}`,
      }))),
      row('open', t('rowOpen'), PLACES.map((place) => icon(`o-${place}`, ti('openLabel', { place }), t('howOpen', { place }),
        [{ label: t('goOpen'), href: '/', hash: 'open-match' }, { label: t('goRanking'), href: '/records', hash: 'open' }], t('noteMove')))),
      row('crown', t('rowCrown'), CROWN_GAMES.map((g) => icon(`c-${g}`,
        g === 'blockglass' ? ti('crownCrystal') : g === 'three_doors' ? ti('crownLuck') : ti('crown', { game: gameName(g) }),
        g === 'three_doors' ? t('tdCrownDesc') : t('howCrown', { game: gameName(g) }),
        [game(CERT_GAMES[g].href), { label: t('goRanking'), href: `/ranking/${rankSlug(g)}` }], t('noteMove')))),
    ];

    // HIDDEN MISSION: the same condition lines the page has always shown, nothing more.
    const MISSION_GO: Record<Mission, IconGo> = {
      hard: { label: t('goGames'), href: '/game-list' }, hell: { label: t('goHell'), href: '/hell' }, rank: { label: t('goGames'), href: '/game-list' },
    };
    const mission = [row('mission', t('rowMission'), MISSIONS.map((m) => {
      const key = m === 'hard' ? 'Hard' : m === 'hell' ? 'Hell' : 'Rank';
      return { ...icon(`hm-${m}`, t(`mission${key}`), t(`mission${key}Desc`), [MISSION_GO[m]]), mission: m };
    }))];

    // Dated sets: with the events while they run, in the last section after that.
    const shareIcons = [
      icon('ev-share-a', ti('ev_shareA'), t('evShareADesc'), share ? [{ label: t('evShareJoin'), share: true }] : []),
      icon('ev-share', ti('ev_share'), t('evShareDesc'), share ? [{ label: t('evShareBest'), share: true }] : []),
    ];
    const santaIcons = SD_TIERS.map((x) => icon(`sd-${x}`, ti(sdNameKey(x)), t(`sdDesc_${x}`), [game('/ice-delivery')], t('noteSanta')));
    const testerIcons = TESTER_TIERS.map((tier) => {
      const key = tier === 'tester' ? 'Tester' : tier === '14d' ? '14d' : 'Founder';
      return icon(`pt-${tier}`, t(`tester${key}`), t(`tester${key}Desc`), []);
    });
    const event: CatalogRow[] = [
      ...mission,
      ...(ice ? [row('santa', t('rowSanta'), santaIcons)] : []),
      ...(share ? [row('share', t('rowShare'), shareIcons)] : []),
      ...(PLAY_TESTER_RECRUIT_OPEN ? [row('tester', t('rowTester'), testerIcons)] : []),
      ...(appGift ? [row('app', t('rowApp'), [icon('app-welcome', ti('app_welcome'), t('appWelcomeDesc'), [])])] : []),
    ];
    const over: CatalogRow[] = [
      ...(week > 1 ? [row('pastPiece', t('rowPastPiece'), Array.from({ length: week - 1 }, (_, i) => week - 1 - i)
        .flatMap((w) => PLACES.map((place) => gone(piece(w, place, t('howPastPiece', { week: w, place }), '')))))] : []),
      row('pastRegion', t('rowPastRegion'), REGION_OVER.map((x) => gone(icon(`rw-${x}`, ti(regionNameKey(x)), t('howPastRegionWin'), [{ label: t('goRegion'), href: '/region-war' }])))),
      ...(ny27 ? [] : [row('pastRegionNy27', t('rowPastRegion'), REGION_NY27.map((x) => gone(icon(`rw-${x}`, ti(regionNameKey(x)), t(`regionDesc_${regionKey(x)}`), [{ label: t('goRegion'), href: '/region-war' }]))))]),
      ...(ice ? [] : [row('santa', t('rowSanta'), santaIcons.map(gone))]),
      ...(share ? [] : [row('share', t('rowShare'), shareIcons.map(gone))]),
      ...(PLAY_TESTER_RECRUIT_OPEN ? [] : [row('tester', t('rowTester'), testerIcons.map(gone))]),
    ];

    const hide = (rows: CatalogRow[]) => rows.map((r) => ({ ...r, icons: r.icons.map((i) => {
      const to = i.go?.find((g) => 'href' in g);
      return to && 'href' in to ? { ...i, hiddenGame: hiddenGameOfPath(to.href, GAMES) } : i;
    }) }));
    const sections: CatalogSection[] = [
      { id: 'play', title: t('secPlay'), rows: hide(play) },
      { id: 'rank', title: t('secRank'), rows: hide(rank) },
      { id: 'event', title: t('secEvent'), rows: hide(event) },
      { id: 'over', title: t('secOver'), rows: hide(over) },
    ];
    return sections.filter((s) => s.rows.length > 0);
  }, [t, ti, tr, champ, en, week, share, ice, ny27, appGift, ep3, stage]);
}
