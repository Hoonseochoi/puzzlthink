// Shared bits of the 대학전쟁 (University War) pages: Coupang Play, three seasons (2023, 2024, 2025–26), eight
// episodes each. Every season runs in rounds (회전) of the same shape, so one builder fills in the parts that repeat:
// the round label, the episodes, the fan-wiki round page, the broadcast and the one-source note.
import type { Bi, MatchKind, ShowGame, Source } from '../types';
import type { GameId } from '@/lib/gameCatalog';
import type { GuideBlock } from '@/content/guides/types';
import { makeGame } from '../make';

export type Season = 1 | 2 | 3;

/** The fan wiki names the seasons 대학전쟁, 대학전쟁2, 대학전쟁3; each round has its own page (…/N회전). */
const WIKI: Record<Season, string> = { 1: '대학전쟁', 2: '대학전쟁2', 3: '대학전쟁3' };
const SEASON_EN: Record<Season, string> = { 1: 'University War', 2: 'University War 2', 3: 'University War 3' };

export const namuRound = (season: Season, round: number): Source => ({
  label: {
    ko: `나무위키 「${WIKI[season]}/${round}회전」 (규칙 확인용)`,
    en: `Namuwiki, "${SEASON_EN[season]}/round ${round}" (Korean fan wiki; checked for the rules)`,
  },
  url: `https://namu.wiki/w/${encodeURIComponent(`${WIKI[season]}/${round}회전`)}`,
});
export const namuMain = (season: Season): Source => ({
  label: { ko: `나무위키 「${WIKI[season]}」 (공개일·회차·전체 규칙)`, en: `Namuwiki, "${SEASON_EN[season]}" (release dates, episodes, overall format)` },
  url: `https://namu.wiki/w/${encodeURIComponent(WIKI[season])}`,
});
export const tvdb: Source = {
  label: { ko: 'TheTVDB 「University War」 전 시즌 회차 목록 (공개일 대조)', en: 'TheTVDB, "University War" episode list, all seasons (release dates cross-checked)' },
  url: 'https://thetvdb.com/series/daehagjeonjaeng/allseasons/official',
};
const BROADCAST: Record<Season, Bi> = {
  1: { ko: '쿠팡플레이 「대학전쟁」 방송 본편 (2023년 11–12월 공개, 8부작)', en: 'Coupang Play, University War, the episodes (released November–December 2023, 8 episodes)' },
  2: { ko: '쿠팡플레이 「대학전쟁2」 방송 본편 (2024년 11–12월 공개, 8부작)', en: 'Coupang Play, University War 2, the episodes (released November–December 2024, 8 episodes)' },
  3: { ko: '쿠팡플레이 「대학전쟁3」 방송 본편 (2025년 12월 – 2026년 1월 공개, 8부작)', en: 'Coupang Play, University War 3, the episodes (released December 2025 – January 2026, 8 episodes)' },
};
export const broadcast = (season: Season): Source => ({ label: BROADCAST[season] });

const siteEngine = (name: Bi, file: string): Source => ({
  label: { ko: `PUZZLTHINK ${name.ko} 규칙 구현 (${file})`, en: `PUZZLTHINK's ${name.en} rules engine (${file})` },
});

const ONE: Bi = {
  ko: '이 게임의 규칙은 방송 화면의 규칙 설명을 옮긴 정리(나무위키) 한 곳에서만 자세히 확인할 수 있었어요. 확인되지 않는 세부 사항은 뺐어요.',
  en: 'The detailed rules of this game could be found in only one written source (the fan wiki, which transcribes the on-screen rules). Details that could not be checked were left out.',
};
const SITE_CHECKED: Bi = {
  ko: '방송 규칙은 방송 화면의 규칙 설명을 옮긴 정리(나무위키) 한 곳에서 확인했고, PUZZLTHINK 버전은 사이트의 규칙 구현에서 확인했어요. 둘이 다른 곳은 "PUZZLTHINK 버전과 방송 규칙의 차이"에 적었어요.',
  en: 'The broadcast rules come from one written source (the fan wiki, which transcribes the on-screen rules); the PUZZLTHINK version was checked against the site\'s own rules engine. Differences are listed under "How the PUZZLTHINK version differs".',
};

export const DISCLAIMER = {
  ko: 'PUZZLTHINK는 대학전쟁 및 쿠팡플레이, 제작사와 무관한 비공식 팬 제작 프로젝트예요. 프로그램 이름은 게임을 소개하기 위해서만 사용했고, 방송 화면·로고·출연자 사진은 쓰지 않았어요. 학교 이름은 대진 형식을 설명할 때만 적었어요.',
  en: 'PUZZLTHINK is an unofficial fan project and is not affiliated with University War (대학전쟁), Coupang Play or the production company. Show names are used only to describe the games; no broadcast images, logos or cast photos are used. University names appear only where the format needs them.',
};

/** Round label: `round(2)` → 2회전; `final(1)` → 결승 1라운드. */
export const round = (n: number): Bi => ({ ko: `${n}회전`, en: `Round ${n}` });
export const final = (n: number): Bi => ({ ko: `결승 ${n}라운드`, en: `Final, game ${n}` });
export const eps = (a: number, b?: number): Bi => (b && b !== a ? { ko: `${a}–${b}화`, en: `Episodes ${a}–${b}` } : { ko: `${a}화`, en: `Episode ${a}` });

type Args = Parameters<typeof makeGame>;
type Copy = Args[1] & { siteDiff?: GuideBlock[] };

/**
 * One game page. `page` is the fan-wiki round page the rules come from (the finals have their own round page).
 * `site` links a playable PUZZLTHINK game; its engine file is then listed as a source and the note says both were compared.
 */
export function uwGame(
  base: { season: Season; slug: string; kind: MatchKind; when: Bi; episode: Bi; page: number; related: ShowGame['related'] },
  ko: Copy,
  en: Copy,
  site?: { id: GameId; name: Bi; file: string },
): ShowGame {
  const sources = [namuRound(base.season, base.page), ...(site ? [siteEngine(site.name, site.file)] : []), broadcast(base.season)];
  const game = makeGame({ slug: base.slug, kind: base.kind, when: base.when, episode: base.episode, related: base.related, sources, oneSource: site ? SITE_CHECKED : ONE }, ko, en);
  return { ...game, updated: '2026-12-07', ...(site ? { site: site.id } : {}) };
}
