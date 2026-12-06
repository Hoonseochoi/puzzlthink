// 네 가지 소원 (Four Wishes), 2026: Studio MindZero's self-funded YouTube brain-survival show. Episodes 1–8 from
// 2026-01-02 to 2026-02-01, plus a closing episode 0; ten non-celebrity players, seven rounds (round 1 had no game).
import type { Show } from '../types';
import { DISCLAIMER, broadcast, namuMain, namuRules } from './shared';
import { goldBank, hideAndSeek, miniHideAndSeek, quest } from './games-a';
import { checkmate, everythingAuction, reversePlayoff } from './games-b';

const show: Show = {
  slug: 'four-wishes',
  series: 'four-wishes',
  short: { ko: '네 가지 소원', en: 'Four Wishes' },
  aired: { start: '2026-01-02', end: '2026-02-01' },
  network: { ko: '유튜브 (스튜디오 마인드제로)', en: 'YouTube (Studio MindZero)' },
  episodes: 9,
  color: '#3d5a99',
  spoiler: true,
  updated: '2026-12-07',
  games: [quest, hideAndSeek, miniHideAndSeek, goldBank, reversePlayoff, everythingAuction, checkmate],
  sources: [namuMain, namuRules, broadcast],
  ko: {
    meta: {
      title: '네 가지 소원 게임 정리 — 퀘스트·숨바꼭질·골드 뱅크·리버스 플레이오프·만물 경매·체크메이트 규칙',
      description: '유튜브 두뇌 서바이벌 「네 가지 소원」(2026)의 게임 7개를 방송 순서대로 정리했어요. 징표·소원석·별이 오가는 7회전 형식과, 퀘스트, 숨바꼭질, 미니 숨바꼭질, 골드 뱅크, 리버스 플레이오프(챌린지퍼즐·크라임룰렛·시간 줄다리기), 만물 경매, 결승 체크메이트의 규칙과 승부처.',
      keywords: ['네 가지 소원', '네가지소원', '네 가지 소원 게임', '네 가지 소원 규칙', '스튜디오 마인드제로', '유튜브 두뇌 서바이벌', '두뇌 서바이벌 웹예능'],
    },
    title: '네 가지 소원 게임 정리',
    name: '네 가지 소원',
    lead: '비밀의 저택에 모인 일반인 열 명이 일곱 회전의 두뇌 게임을 치러요. 판을 뒤집는 네 개의 징표와 별이라는 화폐가 회전을 넘나들며 쌓여요. 그 게임들을 방송 순서대로 모았어요.',
    intro: [
      '「네 가지 소원」은 스튜디오 마인드제로가 만든 유튜브 두뇌 서바이벌이에요. 2026년 1월 2일 1화를 시작으로 2월 1일 8화와 마지막 0화까지 공개됐어요. 촬영은 2024년 2월에 나흘 동안 했고, 외부 투자 없이 제작진이 직접 비용을 대 만든 작품이에요. 출연자 열 명은 모두 방송 경험이 없는 일반인이에요.',
      '가장 큰 특징은 **회전을 넘나드는 장치**예요. 저택 어딘가의 상자에 지혜·물질·시간·불사의 징표가 하나씩 숨어 있고, 상자를 열면 한 회전에 한 번 쓸 수 있는 강력한 능력을 얻어요. 징표에 짝이 되는 소원석까지 모으면 소원을 빌 수 있지만, 그 순간 둘 다 사라져요. 게임에서 얻는 별은 아이템을 사는 화폐이자 6회전 경매의 자금이 돼요.',
      '게임은 대부분 이 방송을 위해 새로 만든 것이에요. 배수·약수로 이어 내는 숫자 카드로 업적을 다투는 **퀘스트**, 한글 코드네임의 자음과 모음으로 움직이는 **숨바꼭질**, 진행 순서에 반전이 숨은 공공재 게임 **골드 뱅크**, 퍼즐·추리 베팅·시간 싸움이 이어지는 **리버스 플레이오프**, 뒷면을 모르는 물품 39개를 사는 **만물 경매**, 그리고 승리 조건을 불빛으로 추리하는 결승 **체크메이트**까지, 게임마다 다른 능력을 시험해요.',
      '이 페이지는 규칙과 형식만 다뤄요. 매 회전 우승자에게 주어지는 "기밀 문서"와 방송이 숨겨 둔 이야기의 비밀은 시청의 재미를 위해 적지 않았어요. 각 게임의 해설은 규칙에서 출발한 우리의 분석이에요.',
    ],
    summary: '2026년 1–2월 유튜브 공개. 일반인 10명, 7회전. 징표·소원석·별이 회전을 넘나들며 판을 바꾸는 독립 제작 두뇌 서바이벌이에요.',
    format: [
      { type: 'table', head: ['구분', '내용'], rows: [
        ['인원·회전', '10명이 7회전을 치러요. 3회전에 2명, 5회전에 3명, 6회전에 3명, 7회전(결승)에 1명이 떨어져요. 마지막 한 명이 상금 300만 원을 받아요.'],
        ['1회전', '규칙 영상이 시작되려는 순간 화면이 끊기는 연출과 함께 게임 없이 끝나요. 이 공백 자체가 이야기의 장치예요.'],
        ['징표', '지혜·물질·시간·불사의 징표가 하나씩 있어요. 저택의 상자가 요구하는 것을 올려놓아야 열 수 있고, 한 회전에 한 번 회전을 넘나드는 능력을 써요.'],
        ['소원석', '징표마다 짝이 되는 소원석이 있어요. 둘을 합치면 판도를 크게 바꾸는 소원을 빌 수 있지만, 쓰면 둘 다 사라져요.'],
        ['별', '게임으로 얻고 아이템을 사는 데 쓰는 화폐예요. 6회전 경매에서 특히 중요해요.'],
        ['교환·탈락', '징표, 소원석, 별은 기본적으로 주고받을 수 있어요. 탈락자는 가진 아이템을 모두 생존자에게 넘기고, 이후 게임에서 완전히 빠져요.'],
        ['우승자 보상', '매 회전 우승자는 게임에 숨겨진 비밀에 관한 기밀 문서를 볼 수 있어요.'],
      ] },
      { type: 'p', text: '**시간의 방**: 특정 조건을 채운 사람은 "시간의 방"에 들어가 별로 물건을 살 수 있어요. 각 회전에 쓰였거나 쓰일 물건이 진열돼 있어, 과거나 미래 회전의 도구를 미리 사 둘 수 있어요. 기본적으로 한 사람이 하나만 살 수 있어요.' },
      { type: 'p', text: '우승을 위한 모든 수단이 허용되지만 폭력과 절도, 그에 준하는 행동은 금지이고, 어기면 즉시 탈락이에요.' },
    ],
    disclaimer: DISCLAIMER.ko,
  },
  en: {
    meta: {
      title: 'Four Wishes games — rules of Quest, Hide and Seek, Gold Bank, Reverse Playoff, Everything Auction and Checkmate',
      description: 'All seven games of the Korean YouTube brain-survival show Four Wishes (네 가지 소원, 2026) in broadcast order: a seven-round format of tokens, wish stones and stars, with the rules and analysis of Quest, Hide and Seek, Mini Hide and Seek, Gold Bank, Reverse Playoff (Challenge Puzzle, Crime Roulette, Time Tug of War), the Everything Auction and the final, Checkmate.',
      keywords: ['Four Wishes', '네 가지 소원', 'Four Wishes games', 'Korean YouTube survival show', 'Studio MindZero'],
    },
    title: 'Four Wishes games',
    name: 'Four Wishes (네 가지 소원)',
    lead: 'Ten ordinary people in a mysterious mansion play seven rounds of brain games, while four game-changing tokens and a currency of stars carry over from round to round. Here are the games, in broadcast order.',
    intro: [
      'Four Wishes is a Korean YouTube brain-survival show by Studio MindZero, released from episode 1 on 2 January 2026 to episode 8 and a closing episode 0 on 1 February. It was filmed over four days in February 2024 and self-funded by its makers. All ten players were non-celebrities.',
      'Its signature is **what carries across rounds**. Boxes hidden in the mansion hold four tokens — Wisdom, Matter, Time and Immortality — each granting a powerful ability once per round. Pairing a token with its wish stone allows a wish, after which both vanish. Stars won in games buy items and fund the round 6 auction.',
      'Most games were made for the show: **Quest**, number-card duels chained by multiples and divisors; **Hide and Seek**, moving by the consonants and vowels of a Korean codename; **Gold Bank**, a public-goods game with a twist in its round order; **Reverse Playoff**, a chain of puzzle, deduction-betting and time duels; the **Everything Auction** of 39 lots with secret backs; and the final, **Checkmate**, where the win condition must be read from lights.',
      'This page covers rules and format only. The “classified documents” given to round winners and the secrets of the show’s hidden story are deliberately left out. The analysis of each game is our own, starting from the rules.',
    ],
    summary: 'YouTube, January–February 2026: ten ordinary players, seven rounds, and tokens, wish stones and stars that reshape the game across rounds.',
    format: [
      { type: 'table', head: ['Element', 'How it works'], rows: [
        ['Players and rounds', 'Ten players, seven rounds; two leave in round 3, three in round 5, three in round 6 and one in round 7 (the final). The last one standing wins ₩3,000,000.'],
        ['Round 1', 'It ends without a game as the rule video cuts out — a gap that is part of the story.'],
        ['Tokens', 'One each of Wisdom, Matter, Time and Immortality. A box opens when given what it asks for; each token grants a cross-round ability once per round.'],
        ['Wish stones', 'Each token has a matching wish stone; together they grant a powerful wish, after which both disappear.'],
        ['Stars', 'Currency won in games and spent on items, crucial in round 6’s auction.'],
        ['Trading and elimination', 'Tokens, wish stones and stars can normally be traded. Eliminated players must hand all items to survivors and are out for good.'],
        ['Winner’s reward', 'Each round’s winner reads a classified document about the game’s hidden secret.'],
      ] },
      { type: 'p', text: '**The Room of Time**: players who earn entry can spend stars on items from every round, past and future, displayed there — usually one purchase each.' },
      { type: 'p', text: 'Any means of winning is allowed except violence, theft and the like, which mean instant elimination.' },
    ],
    disclaimer: DISCLAIMER.en,
  },
};

export default show;
