// 베팅 온 팩트 (Betting on Fact). Wavve, 2026-03-27 – 2026-05-08, 8 episodes: eight players, six days, every round
// about telling real news from fake; no eliminations, the most 팩트코인 at the end wins. Rounds in broadcast order;
// the two vote-only bonus rounds and the side events are an `extra` section rather than game pages.
import type { Show } from '../types';
import { DISCLAIMER, broadcast, khanFirst, khanLaunch, namuMain, namuResults } from './shared';
import { branchPoint, factWar, newsAuction, propaganda } from './games-a';
import { castingVote, factCombo, factGallery, opinionLeader } from './games-b';

const show: Show = {
  slug: 'betting-on-fact',
  series: 'betting-on-fact',
  short: { ko: '베팅 온 팩트', en: 'Betting on Fact' },
  aired: { start: '2026-03-27', end: '2026-05-08' },
  network: { ko: '웨이브', en: 'Wavve' },
  episodes: 8,
  color: '#2f7cf6',
  spoiler: true,
  updated: '2026-12-07',
  games: [factWar, propaganda, branchPoint, newsAuction, factGallery, opinionLeader, factCombo, castingVote],
  sources: [namuMain, namuResults, khanLaunch, khanFirst, broadcast],
  ko: {
    meta: {
      title: '베팅 온 팩트 게임 정리 — 웨이브 베팅 온 팩트 전 라운드 규칙',
      description: '웨이브 「베팅 온 팩트」(2026)의 라운드 8개를 방송 순서대로 정리했어요. 팩트전쟁, 프로파간다, 분기점게임, 뉴스경매, 팩트갤러리, 오피니언 리더, 팩트콤보 챌린지, 파이널 캐스팅보트까지 규칙과 승부처, 비슷한 보드게임.',
      keywords: ['베팅 온 팩트', '베팅온팩트', '베팅 온 팩트 게임', '베팅 온 팩트 게임 정리', '베팅 온 팩트 규칙', '웨이브 베팅 온 팩트'],
    },
    title: '베팅 온 팩트 게임 정리',
    name: '베팅 온 팩트',
    lead: '매 라운드 같은 질문 하나 — 이 뉴스는 진짜일까. 그 질문을 경매, 베팅, 방탈출, O·X로 바꿔 가며 코인을 겨룬 여덟 라운드를 모았어요.',
    intro: [
      '「베팅 온 팩트」는 웨이브 오리지널 게임쇼예요. 2026년 3월 27일부터 5월 8일까지 금요일마다 공개됐고 모두 8부작이에요. 외부와 연락이 끊긴 숙소에서 여덟 명이 엿새 동안 지내며, 뉴스의 진위를 가리는 게임으로 "팩트코인"을 모아요.',
      '서바이벌로 소개됐지만 **중간 탈락자는 없어요.** 모든 라운드의 코인을 더해 마지막에 가장 많이 가진 한 명이 우승하는 구조예요. 이 페이지는 메인 라운드 8개를 **방송 순서대로** 정리했고, 투표로만 진행된 보너스 라운드와 숙소 이벤트는 맨 아래에 짧게 모았어요. 문제로 나온 뉴스와 토론 주제는 옮기지 않았어요.',
    ],
    summary: '2026년 3–5월 공개. 탈락 없이 코인으로 겨루는 8인 게임쇼로, 모든 라운드가 뉴스의 진위를 가려요.',
    format: [
      { type: 'list', items: [
        '**8명, 6일.** 참가자는 들어오는 순간 모든 통신 기기를 쓸 수 없어요. 게임은 "팩트존", 생활은 "소셜존"에서 해요.',
        '**팩트코인**: 라운드 결과에 따라 늘거나 줄어요. 다른 사람에게 넘겨줄 수 없어요.',
        '**우승**: 모든 게임이 끝났을 때 코인이 가장 많은 한 명. 우승 상금은 1,000만 원에서 시작해 이벤트 결과에 따라 달라져요.',
        '**페이커**: 2라운드를 준비하던 중, 참가자 가운데 한 명이 몰래 "페이커"라는 역할을 받았다는 사실이 공지돼요. 페이커는 다른 플레이어들이 정답을 맞히지 못하게 교란하는 역할로, 끝까지 정체를 들키지 않고 최종 미션에 성공하면 우승 상금의 절반을 가져가요. 마지막 날 모두가 페이커로 의심되는 사람에게 투표해요.',
        '**정보 차단**: 6라운드부터는 라운드가 끝나도 개인 누적 코인을 알려 주지 않았어요.',
      ] },
    ],
    extra: [
      { id: 'bonus', title: '보너스 라운드와 이벤트', blocks: [
        { type: 'p', text: '메인 라운드 사이에 투표나 짧은 미션으로 끝나는 순서가 있었어요. 규칙이 짧아 따로 페이지를 만들지 않고 여기에 모았어요.' },
        { type: 'list', items: [
          '**트롤 투표 (2라운드 뒤)**: 각 팀이 2라운드에서 가장 도움이 안 된 팀원에게 투표했어요. 뽑힌 두 사람은 700코인을 잃고, 3라운드에서 둘이 한 팀이 됐어요.',
          '**황금열쇠 카드 (3라운드 뒤)**: 숙소에 숨겨진 카드 한 장을 찾은 사람이 4라운드 팀 구성에서 한 번 팀원을 맞바꿀 수 있었어요. 다른 곳에는 가짜 카드도 숨겨져 있었어요.',
          '**진짜 뉴스 찾기 (4라운드 뒤)**: 숙소에 흩뿌려진 뉴스 조각 가운데 진짜를 30분 안에 하나씩 골라 냈어요. 기준은 "그날 밤 실제로 일어난 일인가"였고, 맞힌 사람이 1,000코인을 받았어요.',
          '**1:1 맞짱토론 (5라운드 뒤)**: 30개 주제의 설문에서 답이 정반대인 두 사람이 10분 동안 토론하고, 나머지 6명의 투표로 이긴 쪽이 2,000코인을 받았어요. 동점이면 보상이 없어요.',
          '**만장일치 (7라운드 뒤)**: 주제 하나를 두고 토론과 비공개 O·X 투표를 최대 세 번 해요. 세 번 안에 여덟 명의 답이 모두 같아지면 우승 상금이 두 배가 돼요. 실패해도 손해는 없어요.',
        ] },
      ] },
    ],
    disclaimer: DISCLAIMER.ko,
  },
  en: {
    meta: {
      title: 'Betting on Fact games — every round of Wavve’s fake-news game show',
      description: 'The eight rounds of Wavve’s Betting on Fact (2026) in broadcast order: Fact War, Propaganda, Branch Point, News Auction, Fact Gallery, Opinion Leader, Fact Combo Challenge and the final Casting Vote — rules, what decides each, and similar board games.',
      keywords: ['Betting on Fact', 'Betting on Fact games', 'Betting on Fact rules', 'Wavve game show'],
    },
    title: 'Betting on Fact games',
    name: 'Betting on Fact',
    lead: 'One question every round — is this news real? Eight rounds that turn it into auctions, bets, an escape room and true-or-false, all for coins.',
    intro: [
      'Betting on Fact is a Wavve original game show, released on Fridays from 27 March to 8 May 2026 in eight episodes. Eight players, cut off from outside contact for six days, earn “fact coins” in games about telling real news from fake.',
      'It was billed as a survival show, but **nobody is eliminated**: coins from every round add up, and the player with the most at the end wins. This page covers the eight main rounds **in broadcast order**; the vote-only bonus rounds and house events are summarised at the bottom. The news items and debate topics used are not reproduced.',
    ],
    summary: 'Released March–May 2026: an eight-player coin race with no eliminations, every round about real or fake news.',
    format: [
      { type: 'list', items: [
        '**Eight players, six days**, with all phones and devices taken on arrival. Games happen in the “fact zone”, daily life in the “social zone”.',
        '**Fact coins** rise and fall with each round and cannot be given to others.',
        '**Winner**: the player with the most coins after the last game. The prize starts at ₩10 million and changes with some events.',
        '**The faker**: while preparing round 2, players learn that one of them secretly holds the “faker” role — to stop the others from answering correctly. A faker who stays hidden and completes a final mission takes half the prize. On the last day everyone votes on who they think the faker is.',
        '**Hidden totals**: from round 6 on, coin totals were no longer announced.',
      ] },
    ],
    extra: [
      { id: 'bonus', title: 'Bonus rounds and events', blocks: [
        { type: 'p', text: 'Between main rounds came short votes and missions, collected here rather than given pages of their own.' },
        { type: 'list', items: [
          '**Troll vote (after round 2)**: each team named its least helpful member; the two chosen lost 700 coins and formed a pair in round 3.',
          '**Golden key (after round 3)**: one card hidden in the house let its finder swap teammates once for round 4; decoy cards were hidden too.',
          '**Find the real news (after round 4)**: players had 30 minutes to pick one true item from scraps scattered around the house; the test was whether it had really happened that night, and the finder earned 1,000 coins.',
          '**One-on-one debate (after round 5)**: two players with opposite answers on a 30-question survey debated for ten minutes; the other six voted, and the winner took 2,000 coins (nothing on a tie).',
          '**Unanimity (after round 7)**: up to three rounds of debate and secret O/X votes on one topic; if all eight matched within three, the prize doubled. Failing cost nothing.',
        ] },
      ] },
    ],
    disclaimer: DISCLAIMER.en,
  },
};

export default show;
