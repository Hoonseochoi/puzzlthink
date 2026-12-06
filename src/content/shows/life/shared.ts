// Shared bits of the Life's Game pages: LG Group's in-house brain-survival web show. LG YouTube, 2025-03-05 –
// 2025-04-23, 10 episodes (also on Wavve from 2025-04-16); twelve LG employees, five rounds of main game + survival game.
// Rules rest on one written source, the fan wiki's round pages, which transcribe the on-screen rules.
import type { Bi, MatchKind, ShowGame, ShowGameCopy, Source } from '../types';
import type { GameId } from '@/lib/gameCatalog';

const S = "Life's Game";
export const namuMain: Source = {
  label: { ko: `나무위키 「${S}」 (공개일·회차·형식)`, en: `Namuwiki, "${S}" (release dates, episodes, format)` },
  url: `https://namu.wiki/w/${encodeURIComponent(S)}`,
};
export const namuRound = (n: number): Source => ({
  label: { ko: `나무위키 「${S}/${n}회전」 (규칙 확인용)`, en: `Namuwiki, "${S}/round ${n}" (Korean fan wiki; checked for the rules)` },
  url: `https://namu.wiki/w/${encodeURIComponent(`${S}/${n}회전`)}`,
});
export const broadcast: Source = {
  label: { ko: 'LG그룹 유튜브 「Life’s Game」 본편 (2025년 3–4월, 10부작)', en: 'LG Group YouTube channel, Life’s Game, the episodes (March–April 2025, 10 episodes)' },
};

export const DISCLAIMER = {
  ko: 'PUZZLTHINK는 Life’s Game 및 LG그룹, 제작진과 무관한 비공식 팬 제작 프로젝트예요. 프로그램 이름은 게임을 소개하기 위해서만 사용했고, 방송 화면·로고·출연자 사진은 쓰지 않았어요.',
  en: 'PUZZLTHINK is an unofficial fan project and is not affiliated with Life’s Game, LG Group or the production team. Show names are used only to describe the games; no broadcast images, logos or cast photos are used.',
};

const ONE: Bi = {
  ko: '이 게임의 규칙은 방송 화면의 규칙 설명을 옮긴 정리(나무위키 회전 문서) 한 곳에서만 자세히 확인할 수 있었어요. 확인되지 않는 세부 사항은 빼고, 그런 곳은 예외 규칙에 밝혔어요.',
  en: 'The detailed rules of this game could be found in only one written source (the fan wiki’s round page, which transcribes the on-screen rules). Details that could not be checked were left out and are flagged under Edge cases.',
};

type Copy = Omit<ShowGameCopy, 'sourceNote'> & { note?: string };
export function lgGame(slug: string, kind: MatchKind, round: number, episode: Bi, related: GameId[], ko: Copy, en: Copy): ShowGame {
  const { note: koNote, ...koRest } = ko;
  const { note: enNote, ...enRest } = en;
  const label: Bi = kind === 'final'
    ? { ko: `${round}회전 (최종 게임)`, en: `Round ${round} (final game)` }
    : kind === 'death'
      ? { ko: `${round}회전 생존 게임`, en: `Round ${round} survival game` }
      : { ko: `${round}회전 메인 게임`, en: `Round ${round} main game` };
  return {
    slug,
    kind,
    when: label,
    episode,
    related,
    updated: '2026-12-07',
    sources: [namuRound(round), broadcast],
    ko: { ...koRest, sourceNote: ONE.ko + (koNote ? ` ${koNote}` : '') },
    en: { ...enRest, sourceNote: ONE.en + (enNote ? ` ${enNote}` : '') },
  };
}
