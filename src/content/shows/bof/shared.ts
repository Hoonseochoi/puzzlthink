// Shared bits of the 베팅 온 팩트 pages (Wavve, 2026-03-27 – 2026-05-08, 8 episodes; eight players, six days, no
// eliminations: a race for 팩트코인 across rounds that each ask whether a news item is real).
import type { Bi, MatchKind, ShowGame, Source } from '../types';
import { makeGame } from '../make';

const S = '베팅 온 팩트';
export const namuResults: Source = {
  label: { ko: `나무위키 「${S}/진행 결과」 (라운드별 규칙 확인용)`, en: 'Namuwiki, "Betting on Fact/results" (Korean fan wiki; checked for each round’s rules)' },
  url: `https://namu.wiki/w/${encodeURIComponent(`${S}/진행 결과`)}`,
};
export const namuMain: Source = {
  label: { ko: `나무위키 「${S}」 (공개일·회차)`, en: 'Namuwiki, "Betting on Fact" (release dates, episodes)' },
  url: `https://namu.wiki/w/${encodeURIComponent(S)}`,
};
export const khanLaunch: Source = {
  label: { ko: '스포츠경향 — 「베팅 온 팩트」 제작발표회 기사 (2026년 3월 26일, 형식 확인)', en: 'Sports Kyunghyang — Betting on Fact press conference (26 March 2026; format)' },
  url: 'https://sports.khan.co.kr/article/202603261718003/',
};
export const khanFirst: Source = {
  label: { ko: '스포츠경향 — 「베팅 온 팩트」 첫 공개 보도 (2026년 3월 30일, 공개일 확인)', en: 'Sports Kyunghyang — report on the first episodes (30 March 2026; release date)' },
  url: 'https://sports.khan.co.kr/article/202603301039013',
};
export const broadcast: Source = {
  label: { ko: '웨이브 「베팅 온 팩트」 방송 본편 (2026년 3–5월 공개, 8부작)', en: 'Wavve, Betting on Fact, the episodes (released March–May 2026, 8 episodes)' },
};

const ONE: Bi = {
  ko: '이 라운드의 자세한 규칙은 방송 화면의 규칙 설명을 옮긴 정리(나무위키) 한 곳에서만 확인할 수 있었어요. 기사로는 형식과 라운드 이름만 확인돼요. 문제로 나온 뉴스와 토론 주제는 옮기지 않았고, 확인되지 않는 세부 사항은 뺐어요.',
  en: 'The detailed rules of this round could be found in only one written source (the fan wiki, which transcribes the on-screen rules); news reports confirm only the format and the round names. The news items and debate topics used are not reproduced, and details that could not be checked were left out.',
};

export const DISCLAIMER = {
  ko: 'PUZZLTHINK는 베팅 온 팩트 및 웨이브, 제작사와 무관한 비공식 팬 제작 프로젝트예요. 프로그램 이름은 게임을 소개하기 위해서만 사용했고, 방송 화면·로고·출연자 사진은 쓰지 않았어요.',
  en: 'PUZZLTHINK is an unofficial fan project and is not affiliated with Betting on Fact, Wavve or the production company. Show names are used only to describe the games; no broadcast images, logos or cast photos are used.',
};

type Args = Parameters<typeof makeGame>;
/** One round of the show: `when` is the round label, `ep` the episode(s) it aired in. */
export const bofGame = (slug: string, kind: MatchKind, when: Bi, ep: Bi, related: ShowGame['related'], ko: Args[1], en: Args[2]): ShowGame => ({
  ...makeGame({ slug, kind, when, episode: ep, related, sources: [namuResults, khanLaunch, broadcast], oneSource: ONE }, ko, en),
  updated: '2026-12-07',
});
