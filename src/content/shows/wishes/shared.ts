// Shared bits of the 네 가지 소원 pages: Studio MindZero's YouTube brain-survival show, 2026-01-02 – 2026-02-01,
// episodes 1–8 plus a closing episode 0; ten non-celebrity players, seven rounds. Rules rest on one written source,
// the fan wiki's round pages, which transcribe the on-screen rules.
import type { Bi, MatchKind, ShowGame, ShowGameCopy, Source } from '../types';
import type { GameId } from '@/lib/gameCatalog';

const S = '네 가지 소원';
export const namuMain: Source = {
  label: { ko: `나무위키 「${S}」 (공개일·회차·제작)`, en: 'Namuwiki, "Four Wishes" (release dates, episodes, production)' },
  url: `https://namu.wiki/w/${encodeURIComponent(S)}`,
};
export const namuRules: Source = {
  label: { ko: `나무위키 「${S}/내용 및 진행 결과」 (기본 규칙·징표·시간의 방)`, en: 'Namuwiki, "Four Wishes/contents and results" (core rules, tokens, the Room of Time)' },
  url: `https://namu.wiki/w/${encodeURIComponent(`${S}/내용 및 진행 결과`)}`,
};
export const namuRound = (n: number): Source => ({
  label: { ko: `나무위키 「${S}/${n}회전」 (규칙 확인용)`, en: `Namuwiki, "Four Wishes/round ${n}" (Korean fan wiki; checked for the rules)` },
  url: `https://namu.wiki/w/${encodeURIComponent(`${S}/${n}회전`)}`,
});
export const broadcast: Source = {
  label: { ko: '유튜브 「네 가지 소원」 본편 (스튜디오 마인드제로, 2026년 1–2월, 1–8화·0화)', en: 'Four Wishes, the episodes on YouTube (Studio MindZero, January–February 2026, episodes 1–8 and 0)' },
};

export const DISCLAIMER = {
  ko: 'PUZZLTHINK는 네 가지 소원 및 스튜디오 마인드제로와 무관한 비공식 팬 제작 프로젝트예요. 프로그램 이름은 게임을 소개하기 위해서만 사용했고, 방송 화면·로고·출연자 사진은 쓰지 않았어요. 방송이 숨겨 둔 이야기의 비밀은 다루지 않았어요.',
  en: 'PUZZLTHINK is an unofficial fan project and is not affiliated with Four Wishes or Studio MindZero. Show names are used only to describe the games; no broadcast images, logos or cast photos are used. The secrets of the show’s hidden story are not covered.',
};

const ONE: Bi = {
  ko: '이 게임의 규칙은 방송 화면의 규칙 설명을 옮긴 정리(나무위키 회전 문서) 한 곳에서만 자세히 확인할 수 있었어요. 확인되지 않는 세부 사항은 빼고, 그런 곳은 예외 규칙에 밝혔어요.',
  en: 'The detailed rules of this game could be found in only one written source (the fan wiki’s round page, which transcribes the on-screen rules). Details that could not be checked were left out and are flagged under Edge cases.',
};

type Copy = Omit<ShowGameCopy, 'sourceNote'> & { note?: string };
export function fwGame(slug: string, kind: MatchKind, round: number, when: Bi, related: GameId[], ko: Copy, en: Copy): ShowGame {
  const { note: koNote, ...koRest } = ko;
  const { note: enNote, ...enRest } = en;
  return {
    slug,
    kind,
    when,
    related,
    updated: '2026-12-07',
    sources: [namuRound(round), namuRules, broadcast],
    ko: { ...koRest, sourceNote: ONE.ko + (koNote ? ` ${koNote}` : '') },
    en: { ...enRest, sourceNote: ONE.en + (enNote ? ` ${enNote}` : '') },
  };
}
