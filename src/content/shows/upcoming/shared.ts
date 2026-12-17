// Sources and picks shared by the upcoming-show pages (장동민 게임, 더 플레이 - 놀이전쟁).
//
// Which games 장동민 played himself was checked game by game (2026-12-17):
// - The Genius: Black Garnet — death match round 10 (모노레일, vs 하연주); final vs 오현민: 십이장기, 같은 숫자 찾기,
//   베팅 가위바위보. English Wikipedia's episode table; he won the season, so he played every main match.
// - The Genius: Grand Final — death match round 8 (결! 합!, vs 김경란) and round 11 (십이장기, vs 오현민); final vs
//   김경훈: 숫자장기, 미스터리 사인 (베팅 흑과 백 not needed). English Wikipedia's episode table.
// - 소사이어티 게임 2 — on 높동 (namu.wiki season page). Team challenges, so no single game is credited to him here.
// - 피의 게임3 — played 예측승패 (day-4 money challenge, rounds 4 and 6) per namu.wiki "피의 게임3/4일차"; NOT 브릭빌드.
// - 데블스 플랜: 데드 어게인 (2026) and 베팅 온 팩트 (2026): recent, spoiler-flagged seasons — the pages only say he
//   was in the cast, never a result or which games he reached.
import type { Source, UpcomingPick } from '../types';

export const SRC = {
  spotv: { label: { ko: 'SPOTV NEWS, 「‘세계관 최강자’ 장동민, 두뇌 서바이벌 설계자 됐다…넷플릭스 공개」 (2026-04-08)', en: 'SPOTV NEWS: Jang Dong-min becomes the designer of a Netflix brain-survival show (8 Apr 2026, Korean)' }, url: 'https://www.spotvnews.co.kr/news/articleView.html?idxno=808747' },
  osen: { label: { ko: 'OSEN, 「‘서바이벌 5연속 우승자’ 장동민, 재테크 비결」 — 살롱드립2 출연 기사, ‘장동민 게임’ 2027년 공개 목표 (2026-11)', en: 'OSEN: Jang Dong-min on Salon Drip 2 — “Jang Dong-min game” aimed at 2027 (Nov 2026, Korean)' }, url: 'https://www.osen.co.kr/article/G1112907811' },
  namuJdmGame: { label: { ko: '나무위키 「장동민 게임」 (공개 전 문서: 촬영 시기·제작사·참가자 모집 정리)', en: 'namu.wiki: “장동민 게임” (pre-release page: shoot dates, production company, casting call)' }, url: 'https://namu.wiki/w/%EC%9E%A5%EB%8F%99%EB%AF%BC%20%EA%B2%8C%EC%9E%84' },
  jkn: { label: { ko: '재경일보, 「장동민 넷플릭스 데블스 플랜3 도전」 (2026-11-05, 출연 이력 정리)', en: 'Jaekyung Ilbo: Jang Dong-min joins The Devil’s Plan 3 (5 Nov 2026, Korean; lists his past shows)' }, url: 'https://news.jkn.co.kr/post/1072331' },
  wikiJdm: { label: { ko: '위키백과(영문) 「Jang Dong-min」', en: 'Wikipedia: Jang Dong-min' }, url: 'https://en.wikipedia.org/wiki/Jang_Dong-min' },
  wikiG3: { label: { ko: '위키백과(영문) 「The Genius: Black Garnet」 — 회차별 데스매치 대진과 결승', en: 'Wikipedia: The Genius: Black Garnet — death-match pairings and the final' }, url: 'https://en.wikipedia.org/wiki/The_Genius:_Black_Garnet' },
  wikiG4: { label: { ko: '위키백과(영문) 「The Genius: Grand Final」 — 회차별 데스매치 대진과 결승', en: 'Wikipedia: The Genius: Grand Final — death-match pairings and the final' }, url: 'https://en.wikipedia.org/wiki/The_Genius:_Grand_Final' },
  namuSg2: { label: { ko: '나무위키 「소사이어티 게임 2」', en: 'namu.wiki: “소사이어티 게임 2” (Society Game 2)' }, url: 'https://namu.wiki/w/%EC%86%8C%EC%82%AC%EC%9D%B4%EC%96%B4%ED%8B%B0%20%EA%B2%8C%EC%9E%84%202' },
  namuBg3d4: { label: { ko: '나무위키 「피의 게임3/4일차」 — 예측승패 진행', en: 'namu.wiki: “피의 게임3/4일차” (Bloody Game 3, day 4: Predict the Wins)' }, url: 'https://namu.wiki/w/%ED%94%BC%EC%9D%98%20%EA%B2%8C%EC%9E%843/4%EC%9D%BC%EC%B0%A8' },
  isplus: { label: { ko: '일간스포츠, 「장동민·궤도·유병재·전용준…과학기술 서바이벌 ‘더 플레이’」 (2026-12-15)', en: 'Ilgan Sports: science-and-technology survival show The Play — Jang Dong-min, Gwedo, Yoo Byung-jae, Jeon Yong-jun (15 Dec 2026, Korean)' }, url: 'https://isplus.com/article/view/isp202612150054' },
  joy: { label: { ko: '조이뉴스24, 「장동민·궤도, 재회했다⋯MBC 서바이벌 ‘더 플레이-놀이전쟁’ 중계진」 (2026-12-15)', en: 'JoyNews24: Jang Dong-min and Gwedo reunite as commentators of MBC’s The Play – Nori War (15 Dec 2026, Korean)' }, url: 'https://www.joynews24.com/view/2037343' },
  jknPlay: { label: { ko: '재경일보, 「과학자들이 딱지치기 전략 짠다…MBC ‘놀이전쟁’ 내년 첫선」 (2026-12)', en: 'Jaekyung Ilbo: scientists plan ttakji strategy — MBC’s Nori War premieres next year (Dec 2026, Korean)' }, url: 'https://news.jkn.co.kr/post/1166581' },
  slist: { label: { ko: '싱글리스트, 「장동민·궤도, 중계석서 재회…MBC ‘더 플레이-놀이전쟁’ 내년 1월 첫방」', en: 'Singlelist: Jang Dong-min and Gwedo in the commentary box — The Play – Nori War premieres in January (Korean)' }, url: 'https://www.slist.kr/news/articleView.html?idxno=789851' },
} satisfies Record<string, Source>;

/** Games on PUZZLTHINK that 장동민 played himself on air (verified above). */
export const PLAYED_BY_JDM: UpcomingPick[] = [
  {
    site: 'monorail', page: { show: 'the-genius-3', game: 'monorail' },
    tag: { ko: '더 지니어스: 블랙가넷 · 10회전 데스매치', en: 'The Genius: Black Garnet · round 10 death match' },
    note: {
      ko: '메인 매치 최하위로 탈락 후보가 된 뒤 상대를 지목해 치른 1:1 승부예요. 운이 끼지 않는 완전 정보 게임이라, 지금 모양보다 고리가 닫힐 때까지 남은 칸 수를 세는 쪽이 이겨요.',
      en: 'The one-on-one he played after finishing last in the main match and naming his opponent. No luck at all: whoever counts the cells left before the loop closes, rather than staring at the current shape, wins.',
    },
  },
  {
    site: 'janggi', page: { show: 'the-genius-3', game: 'twelve-janggi' },
    tag: { ko: '블랙가넷 결승 1국 · 그랜드 파이널 11회전 데스매치', en: 'Black Garnet final, game 1 · Grand Final round 11 death match' },
    note: {
      ko: '두 시즌에 걸쳐 결승과 데스매치에서 모두 둔 게임이에요. 판은 3×4로 작지만 잡은 말을 내 말로 다시 내려놓을 수 있어서, 말이 줄지 않고 수읽기가 길어져요.',
      en: 'He played it in a final and in a death match, a season apart. The board is only 3×4, but captured pieces come back as your own, so material never runs out and the reading gets long.',
    },
  },
  {
    site: 'gyulhap', page: { show: 'the-genius-4', game: 'gyul-hap' },
    tag: { ko: '더 지니어스: 그랜드 파이널 · 8회전 데스매치', en: 'The Genius: Grand Final · round 8 death match' },
    note: {
      ko: '아홉 장에서 속성이 모두 같거나 모두 다른 세 장(합)을 찾고, 남은 합이 없을 때 결을 외치는 관찰·계산 대결이에요. 두 장을 고르면 세 번째가 정해진다는 걸 알면 속도가 확 달라져요.',
      en: 'Find sets of three among nine cards where every attribute is all-same or all-different, and call Gyul when none are left. Once you see that any two cards fix the third, you get much faster.',
    },
  },
  {
    site: 'mysterySign', page: { show: 'the-genius-4', game: 'mystery-sign' },
    tag: { ko: '더 지니어스: 그랜드 파이널 · 결승 2회전', en: 'The Genius: Grand Final · final, game 2' },
    note: {
      ko: '수를 넣어 받은 힌트로 숨은 연산 규칙을 추리하는 귀납 추리 대결이에요. 한 번에 한 가지만 바꿔 보는 실험 설계가 핵심이라, 과학자의 가설 검증과 똑같은 머리를 써요.',
      en: 'Feed in numbers, read the hints, and work out the hidden operation. The key is designing experiments that change one thing at a time — the same habit a scientist uses to test a hypothesis.',
    },
  },
];
