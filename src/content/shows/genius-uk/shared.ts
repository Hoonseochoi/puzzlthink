// Shared bits of the Genius Game pages (ITV's British remake of The Genius; ITV1, 2025-04-30 – 2025-06-11, 8 episodes,
// one round per episode). Rules come from the fan wiki's episode pages, which transcribe the on-screen rule explanations;
// ITV's press release and UK TV listings back the format (eleven players, eight episodes, the round-7 shape).
import type { Bi, MatchKind, ShowGame, ShowGameCopy, Source } from '../types';
import type { GameId } from '@/lib/gameCatalog';

const S = 'The Genius Game';
export const namuEp = (n: number): Source => ({
  label: { ko: `나무위키 「${S}/${n}화」 (규칙 확인용)`, en: `Namuwiki, "${S}/episode ${n}" (Korean fan wiki; checked for the rules)` },
  url: `https://namu.wiki/w/${encodeURIComponent(`${S}/${n}화`)}`,
});
export const namuMain: Source = {
  label: { ko: `나무위키 「${S}」 (형식·회차·원작과의 차이)`, en: `Namuwiki, "${S}" (format, episodes, differences from the Korean original)` },
  url: `https://namu.wiki/w/${encodeURIComponent(S)}`,
};
export const itvPress: Source = {
  label: { ko: 'ITV 보도자료 「David Tennant to front ITV’s Genius Game」 (2024년 3월 14일, 8부작·형식)', en: 'ITV press release, "David Tennant to front ITV’s Genius Game" (14 March 2024; eight episodes, format)' },
  url: 'https://www.itv.com/presscentre/media-releases/david-tennant-front-itvs-genius-game',
};
export const listing: Source = {
  label: { ko: 'Portsmouth News — 「Genius Game」 남은 회차와 7회 예고 (2025년 6월 4일, 방송일·7회 형식)', en: 'Portsmouth News, "Genius Game ITV: how many episodes are left" (4 June 2025; air dates, the episode 7 format)' },
  url: 'https://www.portsmouth.co.uk/whats-on/how-many-episodes-are-left-in-genius-game-5160150',
};
export const broadcast: Source = {
  label: { ko: 'ITV 「Genius Game」 방송 본편 (2025년 4–6월, 8부작)', en: 'ITV, Genius Game, the episodes (April–June 2025, 8 episodes)' },
};
const siteEngine = (name: Bi, file: string): Source => ({
  label: { ko: `PUZZLTHINK ${name.ko} 규칙 구현 (${file})`, en: `PUZZLTHINK’s ${name.en} rules engine (${file})` },
});

export const DISCLAIMER = {
  ko: 'PUZZLTHINK는 Genius Game과 ITV, 제작사, 원작 「더 지니어스」의 tvN·CJ ENM과 무관한 비공식 팬 제작 프로젝트예요. 프로그램 이름은 게임을 소개하기 위해서만 사용했고, 방송 화면·로고·출연자 사진은 쓰지 않았어요.',
  en: 'PUZZLTHINK is an unofficial fan project and is not affiliated with Genius Game, ITV, the production company, or tvN and CJ ENM, who made the original The Genius. Show names are used only to describe the games; no broadcast images, logos or cast photos are used.',
};

/** How the rules were checked; becomes the page's source note. */
type Check = 'one' | 'remake' | 'site';
const NOTE: Record<Check, Bi> = {
  one: {
    ko: '이 게임의 규칙은 방송 화면의 규칙 설명을 옮긴 정리(나무위키 회차 문서) 한 곳에서만 자세히 확인할 수 있었어요. 확인되지 않는 세부 사항은 빼고, 그런 곳은 예외 규칙에 밝혔어요.',
    en: 'The detailed rules of this game could be found in only one written source (the fan wiki’s episode page, which transcribes the on-screen rule explanation). Details that could not be checked were left out and are flagged under Edge cases.',
  },
  remake: {
    ko: '원작 「더 지니어스」의 같은 게임을 다시 쓴 경기예요. 기본 규칙은 원작 페이지에서 두 출처로 확인했고, 영국판에서 달라진 점은 방송 규칙 설명을 옮긴 정리(나무위키 회차 문서) 한 곳에서 확인했어요.',
    en: 'This is a game from the Korean The Genius, reused. Its base rules were checked against two sources on the original’s page; what the British version changed comes from one written source, the fan wiki’s episode page.',
  },
  site: {
    ko: '원작 「더 지니어스」의 같은 게임을 다시 쓴 경기예요. 기본 규칙은 원작 페이지와 방송을 보고 만든 PUZZLTHINK 구현으로 확인했고, 영국판에서 달라진 점은 방송 규칙 설명을 옮긴 정리(나무위키 회차 문서) 한 곳에서 확인했어요.',
    en: 'This is a game from the Korean The Genius, reused. Its base rules were checked against the original’s page and PUZZLTHINK’s own implementation; what the British version changed comes from one written source, the fan wiki’s episode page.',
  },
};

type Copy = Omit<ShowGameCopy, 'sourceNote'> & { note?: string };
export function ukGame(
  base: {
    slug: string; kind: MatchKind; ep: number | number[]; when?: Bi; related: GameId[]; check: Check;
    /** The same game on a Korean The Genius page: [show slug, game slug]. */
    original?: [string, string];
    site?: { id: GameId; name: Bi; file: string };
  },
  ko: Copy,
  en: Copy,
): ShowGame {
  const { note: koNote, ...koRest } = ko;
  const { note: enNote, ...enRest } = en;
  const eps = Array.isArray(base.ep) ? base.ep : [base.ep];
  const when = base.when ?? { ko: `${eps[0]}회전`, en: `Round ${eps[0]}` };
  const sources: Source[] = [
    ...eps.map(namuEp),
    ...(base.site ? [siteEngine(base.site.name, base.site.file)] : []),
    broadcast,
  ];
  return {
    slug: base.slug,
    kind: base.kind,
    when,
    episode: { ko: `${eps.join('·')}화`, en: `Episode${eps.length > 1 ? 's' : ''} ${eps.join(', ')}` },
    ...(base.site ? { site: base.site.id } : {}),
    related: base.related,
    ...(base.original ? { original: [{ show: base.original[0], game: base.original[1] }] } : {}),
    updated: '2026-12-07',
    sources,
    ko: { ...koRest, sourceNote: NOTE[base.check].ko + (koNote ? ` ${koNote}` : '') },
    en: { ...enRest, sourceNote: NOTE[base.check].en + (enNote ? ` ${enNote}` : '') },
  };
}
