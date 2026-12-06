// Shared bits of the 노엑싯게임룸 (NO EXIT GAME ROOM) pages: a board-game survival web show, YouTube 아무거나보틀 and
// Wavve, 2025-11-25 – 2025-12-16, six episodes in three one-day sessions (main match + winners' match each).
// The rules rest on one written source, the fan wiki's results page, which transcribes the on-screen rules.
import type { Bi, MatchKind, ShowGame, ShowGameCopy, Source } from '../types';
import type { GameId } from '@/lib/gameCatalog';

const S = '노엑싯게임룸';
export const namuMain: Source = {
  label: { ko: `나무위키 「${S}」 (공개일·회차·형식)`, en: 'Namuwiki, "No Exit Game Room" (release dates, episodes, format)' },
  url: `https://namu.wiki/w/${encodeURIComponent(S)}`,
};
export const namuResults: Source = {
  label: { ko: `나무위키 「${S}/진행 결과」 (규칙 확인용)`, en: 'Namuwiki, "No Exit Game Room/results" (Korean fan wiki; checked for the rules)' },
  url: `https://namu.wiki/w/${encodeURIComponent(`${S}/진행 결과`)}`,
};
export const broadcast: Source = {
  label: { ko: '유튜브 「아무거나보틀」·웨이브 「노엑싯게임룸」 본편 (2025년 11–12월, 6부작)', en: 'No Exit Game Room, the episodes on the 아무거나보틀 YouTube channel and Wavve (November–December 2025, 6 episodes)' },
};

export const DISCLAIMER = {
  ko: 'PUZZLTHINK는 노엑싯게임룸 및 제작진, 웨이브와 무관한 비공식 팬 제작 프로젝트예요. 프로그램 이름은 게임을 소개하기 위해서만 사용했고, 방송 화면·로고·출연자 사진은 쓰지 않았어요.',
  en: 'PUZZLTHINK is an unofficial fan project and is not affiliated with No Exit Game Room, its makers or Wavve. Show names are used only to describe the games; no broadcast images, logos or cast photos are used.',
};

const ONE: Bi = {
  ko: '이 게임의 규칙은 방송의 규칙 설명을 옮긴 정리(나무위키 「노엑싯게임룸/진행 결과」) 한 곳에서만 자세히 확인할 수 있었어요. 이 방송은 세부 규칙 일부를 진행 중에 덧붙여 설명해서, 정리에 없는 부분은 예외 규칙에 "확인되지 않음"으로 밝혔어요.',
  en: 'The detailed rules of this game could be found in only one written source (the fan wiki’s results page, which transcribes the on-screen rules). The show explained some details mid-game, so anything the summary does not cover is flagged as unconfirmed under Edge cases.',
};

type Copy = Omit<ShowGameCopy, 'sourceNote'> & { note?: string };
/** `session` is the one-day session (1–3); `ep` the episode. */
export function neGame(slug: string, kind: MatchKind, session: number, ep: number, related: GameId[], ko: Copy, en: Copy): ShowGame {
  const { note: koNote, ...koRest } = ko;
  const { note: enNote, ...enRest } = en;
  const main = kind === 'main';
  return {
    slug,
    kind,
    when: { ko: `${session}회차 ${main ? '메인 매치' : '위너스 매치'}`, en: `Session ${session}, ${main ? 'main match' : 'winners’ match'}` },
    episode: { ko: `${ep}화`, en: `Episode ${ep}` },
    related,
    updated: '2026-12-07',
    sources: [namuResults, broadcast],
    ko: { ...koRest, sourceNote: ONE.ko + (koNote ? ` ${koNote}` : '') },
    en: { ...enRest, sourceNote: ONE.en + (enNote ? ` ${enNote}` : '') },
  };
}
