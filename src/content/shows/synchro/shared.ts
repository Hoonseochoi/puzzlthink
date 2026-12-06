// Shared bits of the 싱크로게임 pages (tvN, 2026-02-23 – 2026-02-24, 2 episodes; six teams of a "brain" and a
// "physical" player, cut to four, then two, then one).
import type { Bi, MatchKind, ShowGame, Source } from '../types';
import { makeGame } from '../make';

const S = '싱크로게임';
export const namuResults: Source = {
  label: { ko: `나무위키 「${S}/진행 결과」 (스테이지별 규칙 확인용)`, en: 'Namuwiki, "Synchro Game/results" (Korean fan wiki; checked for each stage’s rules)' },
  url: `https://namu.wiki/w/${encodeURIComponent(`${S}/진행 결과`)}`,
};
export const namuMain: Source = {
  label: { ko: `나무위키 「${S}」 (공개일·회차·형식)`, en: 'Namuwiki, "Synchro Game" (release dates, episodes, format)' },
  url: `https://namu.wiki/w/${encodeURIComponent(S)}`,
};
export const kocca: Source = {
  label: { ko: '한국콘텐츠진흥원 웰콘 — 「싱크로게임」 작품 소개 (형식 확인)', en: 'KOCCA WelCon directory — Synchro Game (format)' },
  url: 'https://welcon.kocca.kr/en/directory/content/synchro-game--10333',
};
export const epGuide: Source = {
  label: { ko: 'TV EPG 가이드 — 「싱크로게임」 회차별 방송일 (2026년 2월 23·24일)', en: 'TV EPG guide — Synchro Game episode dates (23 and 24 February 2026)' },
  url: 'https://www.tvepguides.com/shows/synchro-game',
};
export const broadcast: Source = {
  label: { ko: 'tvN 「싱크로게임」 방송 본편 (2026년 2월 방송, 2부작)', en: 'tvN, Synchro Game, the episodes (aired February 2026, 2 episodes)' },
};

const ONE: Bi = {
  ko: '이 게임의 자세한 규칙은 방송 화면의 규칙 설명을 옮긴 정리(나무위키) 한 곳에서만 확인할 수 있었어요. 방송 소개 자료로는 형식만 확인돼요. 확인되지 않는 세부 사항은 뺐어요.',
  en: 'The detailed rules of this game could be found in only one written source (the fan wiki, which transcribes the on-screen rules); the show’s listings confirm only the format. Details that could not be checked were left out.',
};

export const DISCLAIMER = {
  ko: 'PUZZLTHINK는 싱크로게임 및 tvN, 제작사와 무관한 비공식 팬 제작 프로젝트예요. 프로그램 이름은 게임을 소개하기 위해서만 사용했고, 방송 화면·로고·출연자 사진은 쓰지 않았어요.',
  en: 'PUZZLTHINK is an unofficial fan project and is not affiliated with Synchro Game, tvN or the production company. Show names are used only to describe the games; no broadcast images, logos or cast photos are used.',
};

type Args = Parameters<typeof makeGame>;
export const syncGame = (slug: string, kind: MatchKind, when: Bi, related: ShowGame['related'], ko: Args[1], en: Args[2]): ShowGame => ({
  ...makeGame({ slug, kind, when, related, sources: [namuResults, kocca, broadcast], oneSource: ONE }, ko, en),
  updated: '2026-12-07',
});
