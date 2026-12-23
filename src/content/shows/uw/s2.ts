// 대학전쟁2 (University War 2). Coupang Play, 2024-11-15 – 2024-12-27, 8 episodes (two on the first day, then one
// every Friday). Five Korean universities plus two overseas teams revealed in round 1; three rounds, a one-game
// semifinal and a final.
import type { Show } from '../types';
import { DISCLAIMER, broadcast, namuMain, tvdb } from './shared';
import { aceSelection2, blankExam, equationPuzzle, pyramidGame, rpsChess, signalInvestigation2, sumDiffOmok } from './s2-a';
import { blindSudoku, codeBreaking, equationLandGrab, exitStrategy2, rainbowSequence, tripleMaze } from './s2-b';

const show: Show = {
  slug: 'university-war-2',
  series: 'university-war',
  short: { ko: '대학전쟁2', en: 'University War 2' },
  aired: { start: '2024-11-15', end: '2024-12-27' },
  network: { ko: '쿠팡플레이', en: 'Coupang Play' },
  episodes: 8,
  color: '#4f8df0',
  spoiler: false,
  updated: '2026-12-07',
  games: [
    aceSelection2, equationPuzzle, signalInvestigation2, rpsChess,
    pyramidGame, blankExam, sumDiffOmok,
    blindSudoku, exitStrategy2, rainbowSequence,
    codeBreaking,
    tripleMaze, equationLandGrab,
  ],
  sources: [
    namuMain(2),
    tvdb,
    broadcast(2),
  ],
  ko: {
    meta: {
      title: '대학전쟁2 게임 정리 — 쿠팡플레이 대학전쟁 시즌2 전 게임 규칙 13개',
      description: '쿠팡플레이 「대학전쟁2」(2024)에 나온 게임 13개를 방송 순서대로 정리했어요. 베네핏 매치·메인 매치·데스 매치로 바뀐 회전 구조, 수식 퍼즐과 시그널 수사2, 피라미드 게임, 백지 수능, 합차 오목, 블라인드 스도쿠, 레인보우 수열, 암호 해독, 결승 삼중 미로와 수식 땅따먹기까지.',
      keywords: ['대학전쟁2', '대학전쟁 시즌2', '대학전쟁2 게임', '대학전쟁2 게임 정리', '대학전쟁 백지 수능', '대학전쟁 합차 오목', '쿠팡플레이 대학전쟁2'],
    },
    title: '대학전쟁2 게임 정리',
    name: '대학전쟁2',
    lead: '팀은 일곱으로 늘고, 에이스 매치는 사라지고, 게임은 한층 길고 깊어졌어요. 시즌2의 게임 13개를 방송 순서대로 모았어요.',
    intro: [
      '「대학전쟁2」는 쿠팡플레이 두뇌 서바이벌 「대학전쟁」의 두 번째 시즌이에요. 2024년 11월 15일 1·2화가 함께 공개되고, 이후 매주 금요일 한 편씩 나와 12월 27일 8화로 끝났어요. 국내 다섯 대학에 더해, 첫 회전에서 해외 대학 두 팀이 모습을 드러내 모두 일곱 팀이 경쟁해요.',
      '시즌1과 비교하면 **한 판의 무게**가 달라졌어요. 짧은 암산 문제 대신, 모의고사 열 번의 총점만으로 시험의 정답을 추리하는 백지 수능, 모르는 언어를 해독하는 시그널 수사2, 블랙박스처럼 신호를 쏘아 숨은 장치를 찾는 암호 해독처럼 **정보를 모으고 해석하는 과정 자체가 게임**인 경우가 많아요. 기억 게임도 단순 암기가 아니라 규칙을 찾아 외울 양을 줄이는 방향(레인보우 수열, 블라인드 스도쿠)으로 바뀌었어요.',
      '이 페이지는 시즌2의 게임 13개를 **방송 순서대로** 정리한 목차예요. 각 게임 페이지에는 규칙과 진행, 승리 조건, 그리고 경우의 수나 정보량 같은 관점에서 본 PUZZLTHINK의 분석을 적었어요. 블라인드 스도쿠는 사이트의 **스도쿠**, 합차 오목은 **포인트 오목**과 함께 보면 비교가 쉬워요.',
    ],
    summary: '2024년 11–12월 공개된 시즌2. 국내 다섯 대학 + 해외 두 팀, 3회전·준결승·결승, 추리 비중이 커진 게임 13개.',
    format: [
      { type: 'p', text: '시즌2의 회전은 세 단계예요. 시즌1의 "에이스 선발전 → 에이스 매치"가 하나의 **베네핏 매치**로 합쳐졌어요.' },
      { type: 'steps', items: [
        { title: '베네핏 매치', body: '남은 모든 팀의 참가자가 참여해 가장 뛰어난 한 명(또는 한 팀)을 가려요. 이긴 팀은 메인 매치에서 쓸 베네핏을 받아요. 2회전처럼 베네핏 매치의 꼴찌 팀이 바로 데스 매치로 가는 경우도 있어요.' },
        { title: '메인 매치', body: '다음 회전에 갈 팀과 데스 매치로 갈 팀을 나눠요. 3회전은 두 학교씩 짠 연합전이었어요.' },
        { title: '데스 매치', body: '진 팀이 그 회전에서 탈락해요. 1회전은 하위 세 팀이 두 번의 데스 매치를 치러 두 팀이 떠났어요.' },
      ] },
      { type: 'list', items: [
        '**인원**: 학교당 4명, 일곱 팀(국내 다섯 대학 + 1회전에 공개된 해외 대학 두 팀).',
        '**4회전 준결승**: 남은 세 팀이 한 게임(암호 해독)으로 겨뤄, 상위 두 팀이 결승에 가고 최하위는 바로 탈락해요.',
        '**결승**: 두 게임을 먼저 이긴 팀이 우승이에요. 이 페이지에는 방송된 결승 게임 두 개(삼중 미로, 수식 땅따먹기)를 실었어요.',
        '**상금**: 우승 팀에 8,000만 원.',
      ] },
      { type: 'callout', tone: 'note', title: '이 페이지가 다루지 않는 것', text: '학교별 순위와 개인의 활약은 적지 않았어요. 게임의 규칙과 구조만 다뤄요.' },
    ],
    extra: [
      {
        id: 'changes',
        title: '시즌1에서 달라진 점',
        blocks: [
          { type: 'table', head: ['항목', '시즌1', '시즌2'], rows: [
            ['팀 수', '국내 5 + 해외 1(2회전부터)', '국내 5 + 해외 2(1회전부터)'],
            ['회전 구조', '선발전 → 에이스 매치 → 메인 → 데스', '베네핏 매치 → 메인 → 데스'],
            ['1:1 비중', '에이스 매치·데스 매치에 1:1이 많음', '베네핏 매치는 전원 참여형, 1:1은 주로 데스 매치'],
            ['돌아온 게임', '—', '시그널 수사(→ 언어 해독), 픽셀 넘버(→ 선발전 문제), 출구 전략(→ 연합전)'],
            ['결승 전 단계', '4회전 메인 1위가 결승 직행', '준결승 한 게임으로 두 팀 선발'],
          ] },
          { type: 'p', text: '가장 눈에 띄는 변화는 **같은 이름의 게임이 다른 능력을 재도록 바뀐 것**이에요. 시즌1의 시그널 수사는 미리 쓴 카드로 범인을 전하는 소통 게임이었지만, 시즌2에서는 가상의 언어를 해독하는 언어 추리가 됐어요. 출구 전략도 시즌1에서는 모두가 자유롭게 말하며 움직였지만, 시즌2에서는 판 위의 말이 침묵하고 리더만 지시하는 구조로 바뀌었어요.' },
        ],
      },
    ],
    disclaimer: DISCLAIMER.ko,
  },
  en: {
    meta: {
      title: 'University War 2 games — all 13 games of Coupang Play’s University War season 2',
      description: 'All thirteen games of Coupang Play’s University War 2 (2024) in broadcast order: the new benefit match, main match and death match rounds, Equation Puzzle, Signal Investigation 2, Pyramid Game, Blank Exam, Sum-Difference Omok, Blind Sudoku, Rainbow Sequence, Code Breaking, and the final’s Triple Maze and Equation Land Grab.',
      keywords: ['University War 2', 'University War season 2', 'University War 2 games', 'Coupang Play University War', '대학전쟁2'],
    },
    title: 'University War 2 games',
    name: 'University War 2',
    lead: 'Seven teams, no more ace matches, and longer, deeper games. The thirteen games of season 2 in broadcast order.',
    intro: [
      'University War 2 (대학전쟁2) is the second season of Coupang Play’s brain-survival show. Episodes 1 and 2 came out together on 15 November 2024, then one each Friday until episode 8 on 27 December. Alongside five Korean universities, two overseas university teams appear in the first round, making seven.',
      'Compared with season 1, **each game weighs more**. Instead of quick mental arithmetic, many games make **gathering and interpreting information the game itself**: Blank Exam deduces an answer key from ten mock-exam totals, Signal Investigation 2 decodes an unknown language, and Code Breaking fires signals into a black box. Memory games shift from rote learning to finding rules that shrink the load (Rainbow Sequence, Blind Sudoku).',
      'This page lists the season’s thirteen games **in broadcast order**. Each game page gives the rules, the flow, the win condition and PUZZLTHINK’s analysis in terms of counting and information. Blind Sudoku is easiest to compare with the site’s **Sudoku**, and Sum-Difference Omok with **Point Gomoku**.',
    ],
    summary: 'Season 2, released November–December 2024: five Korean universities plus two overseas teams, three rounds, a semifinal and a final, thirteen games with more deduction.',
    format: [
      { type: 'p', text: 'A season-2 round has three stages: season 1’s ace selection and ace match merge into one **benefit match**.' },
      { type: 'steps', items: [
        { title: 'Benefit match', body: 'Every remaining player takes part to find the best individual (or team), whose team gets a benefit for the main match. In round 2 the last team of the benefit match also went straight to the death match.' },
        { title: 'Main match', body: 'Splits teams into those going through and those facing the death match. Round 3 was played in two-university alliances.' },
        { title: 'Death match', body: 'The loser is eliminated. In round 1 the bottom three played two death matches and two teams left.' },
      ] },
      { type: 'list', items: [
        '**Teams**: four per university; seven teams (five Korean universities plus two overseas teams revealed in round 1).',
        '**Round 4 semifinal**: the last three teams play one game (Code Breaking); the top two reach the final and the last is out.',
        '**Final**: the first team to win two games. This page covers the two final games that were broadcast (Triple Maze, Equation Land Grab).',
        '**Prize**: ₩80 million for the winning team.',
      ] },
      { type: 'callout', tone: 'note', title: 'What this page leaves out', text: 'University rankings and individual performances are not covered: only the rules and structure of the games.' },
    ],
    extra: [
      {
        id: 'changes',
        title: 'What changed from season 1',
        blocks: [
          { type: 'table', head: ['', 'Season 1', 'Season 2'], rows: [
            ['Teams', '5 Korean + 1 overseas (from round 2)', '5 Korean + 2 overseas (from round 1)'],
            ['Round shape', 'Selection → ace match → main → death', 'Benefit match → main → death'],
            ['One-on-one games', 'Many, in ace and death matches', 'Benefit matches involve everyone; one-on-one mostly in death matches'],
            ['Returning games', '—', 'Signal Investigation (→ language decoding), Pixel Number (→ a selection problem), Exit Strategy (→ alliance match)'],
            ['Before the final', 'Round-4 main-match winner goes straight through', 'A one-game semifinal picks two teams'],
          ] },
          { type: 'p', text: 'The clearest change is that **games with the same name now test different skills**. Season 1’s Signal Investigation was a communication game with pre-written cards; season 2’s is language decoding. Exit Strategy went from everyone talking freely to silent pieces directed only by leaders.' },
        ],
      },
    ],
    disclaimer: DISCLAIMER.en,
  },
};

export default show;
