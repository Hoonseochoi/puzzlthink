// 대학전쟁 (University War) season 1. Coupang Play, 2023-11-03 – 2023-12-15, 8 episodes (two on the first day, then
// one every Friday). Five Korean universities, Harvard from round 2; four rounds and a best-of-three final.
import type { Show } from '../types';
import { DISCLAIMER, broadcast, namuMain, tvdb } from './shared';
import { balanceGame, electronicBrain, equationArchery, perfectNumber, pixelNumber, primeCheck, signalInvestigation, threeHundred } from './s1-a';
import { birthdays, blindGomoku, findMe, matchAndMix, relayMatch1, rotatingRps, silentHumanChess, traceOfDice } from './s1-b';
import { equationSafe, exitStrategy, hiddenPattern } from './s1-final';

const show: Show = {
  slug: 'university-war-1',
  series: 'university-war',
  short: { ko: '대학전쟁1', en: 'University War 1' },
  aired: { start: '2023-11-03', end: '2023-12-15' },
  network: { ko: '쿠팡플레이', en: 'Coupang Play' },
  episodes: 8,
  color: '#3fb6a8',
  spoiler: false,
  updated: '2026-12-07',
  games: [
    electronicBrain, primeCheck, threeHundred, equationArchery,
    perfectNumber, balanceGame, signalInvestigation, pixelNumber,
    birthdays, blindGomoku, silentHumanChess, matchAndMix,
    traceOfDice, relayMatch1, findMe, rotatingRps,
    equationSafe, exitStrategy, hiddenPattern,
  ],
  sources: [
    namuMain(1),
    tvdb,
    { label: { ko: 'OSEN — 「대학전쟁」 11월 3일 1·2화 공개, 매주 금요일 저녁 8시 보도 (2023년 11월 6일)', en: 'OSEN — University War premieres 3 November with two episodes, Fridays at 8 pm (6 November 2023)' }, url: 'https://www.osen.co.kr/article/G1112217126' },
    broadcast(1),
  ],
  ko: {
    meta: {
      title: '대학전쟁 시즌1 게임 정리 — 쿠팡플레이 대학전쟁 전 게임 규칙 19개',
      description: '쿠팡플레이 「대학전쟁」 시즌1(2023)에 나온 게임 19개를 방송 순서대로 정리했어요. 에이스 선발전·에이스 매치·메인 매치·데스 매치로 짜인 회전 구조, 전자 두뇌와 300부터 블라인드 오목, 침묵 인간 체스, 회전! 가위바위보, 결승 수식 금고·출구 전략·숨은 패턴 찾기까지.',
      keywords: ['대학전쟁', '대학전쟁 시즌1', '대학전쟁 게임', '대학전쟁 게임 정리', '대학전쟁 규칙', '쿠팡플레이 대학전쟁', '대학전쟁 블라인드 오목'],
    },
    title: '대학전쟁 시즌1 게임 정리',
    name: '대학전쟁',
    lead: '정치도 배신도 없이, 학교 이름을 건 4인 팀이 암산·기억·추리·공간 감각으로만 겨루는 두뇌 서바이벌. 시즌1의 게임 19개를 방송 순서대로 모았어요.',
    intro: [
      '「대학전쟁」은 쿠팡플레이의 두뇌 서바이벌로, 시즌1은 2023년 11월 3일 1·2화를 시작으로 매주 금요일 한 편씩 공개되어 12월 15일 8화로 끝났어요. 국내 다섯 대학의 재학생이 학교마다 4명씩 팀을 이루고, 2회전부터는 해외 대학 팀이 하나 더 들어와요.',
      '다른 두뇌 서바이벌과 가장 크게 다른 점은 **사람 사이의 거래가 게임에 들어오지 않는다**는 거예요. 연합을 맺거나 정보를 속여 남을 떨어뜨리는 장치가 거의 없고, 대부분의 게임이 계산 속도, 암기량, 논리 추론, 머릿속 회전 같은 측정 가능한 능력을 직접 겨뤄요. 그래서 게임 하나하나가 "무엇을 시험하는가"가 분명하고, 집에서 따라 풀어 보기도 좋아요.',
      '이 페이지는 시즌1의 게임 19개를 **방송 순서대로** 정리한 목차예요. 회전마다 선발전, 에이스 매치, 메인 매치, 데스 매치가 하나씩 있고, 결승은 세 게임으로 치러져요. 각 게임 페이지에는 규칙, 진행 순서, 승리 조건과 함께 그 게임이 실제로 무엇을 겨루는지에 대한 PUZZLTHINK의 분석을 적었어요. 3회전 에이스 매치의 **블라인드 오목**은 PUZZLTHINK에서 직접 둘 수 있어요(규칙은 조금 달라요).',
    ],
    summary: '2023년 11–12월 공개된 시즌1. 국내 다섯 대학 + 해외 한 팀, 4회전과 결승, 암산·기억·추리 게임 19개.',
    format: [
      { type: 'p', text: '대학전쟁의 기본 단위는 **회전**이에요. 한 회전은 네 단계로 짜여 있고, 회전이 끝날 때마다 한 팀이 떠나요.' },
      { type: 'steps', items: [
        { title: '에이스 선발전', body: '남은 모든 참가자가 각자 같은 문제를 풀어요. 학교마다 가장 먼저 맞힌 한 명이 그 회전의 에이스가 되고, 전체 1등은 에이스 매치의 상대를 고르는 권리를 가져요.' },
        { title: '에이스 매치', body: '선발전 1등이 다른 학교 에이스 한 명을 지목해 1:1로 붙어요. 이긴 학교는 메인 매치에서 쓸 베네핏을 받는데, 베네핏의 내용은 메인 매치 규칙이 공개된 뒤에야 알 수 있어요.' },
        { title: '메인 매치', body: '모든 학교가 함께 참여하는 팀 게임이에요. 하위 두 팀을 뺀 나머지는 다음 회전으로 가요. 3회전처럼 두 학교씩 연합을 이루는 판도 있어요.' },
        { title: '데스 매치', body: '메인 매치 하위 두 팀이 맞붙어, 진 팀이 그 회전에서 탈락해요.' },
      ] },
      { type: 'list', items: [
        '**인원**: 학교당 4명. 시작은 국내 다섯 대학이고, 2회전(3화)부터 해외 대학 팀이 합류해요.',
        '**결승**: 남은 두 팀이 세 게임(수식 금고, 출구 전략, 숨은 패턴 찾기)을 치르고, **두 게임을 먼저 이긴 팀**이 우승해요.',
        '**상금**: 우승 팀에 1인당 1,000만 원, 모두 4,000만 원의 장학금.',
        '**4회전의 예외**: 선발전은 정답자 전원이 통과하고, 에이스 매치는 남은 전원이 참여하는 릴레이 매치로 치러져 학교별 승점으로 베네핏을 가려요. 메인 매치 1위는 바로 결승으로 가요.',
      ] },
      { type: 'callout', tone: 'note', title: '이 페이지가 다루지 않는 것', text: '어느 학교가 몇 위를 했는지, 누가 어떤 게임에서 활약했는지는 적지 않았어요. 게임의 규칙과 구조만 다뤄요.' },
    ],
    extra: [
      {
        id: 'skills',
        title: '시즌1 게임이 시험한 능력',
        blocks: [
          { type: 'p', text: '대학전쟁 시즌1의 게임을 "주로 무엇을 겨루는가"로 나눠 보면 아래와 같아요. 분류는 PUZZLTHINK의 판단이고, 대부분의 게임은 두 가지 이상의 능력을 함께 요구해요.' },
          { type: 'table', head: ['능력', '게임', '개수'], rows: [
            ['계산', '전자 두뇌 · 소수 체크 · 300 · 수식 양궁 · 릴레이 매치 · 수식 금고', '6'],
            ['기억', '생년월일 · 블라인드 오목 · 매치 & 믹스 · 회전! 가위바위보 · 수식 금고', '5'],
            ['추리·논리', '퍼펙트 넘버 · 밸런스 게임 · 시그널 수사 · 나를 찾아줘', '4'],
            ['공간 지각', '픽셀 넘버 · 주사위의 흔적 · 회전! 가위바위보 · 출구 전략 · 숨은 패턴 찾기', '5'],
            ['전략·협동', '침묵 인간 체스 · 출구 전략 · 시그널 수사', '3'],
          ], caption: '한 게임이 두 줄에 들어간 경우가 있어 개수의 합은 게임 수보다 많아요.' },
          { type: 'p', text: '흐름을 보면 앞 회전은 **혼자서도 할 수 있는 계산과 암기**가 많고, 뒤로 갈수록 **팀이 한 몸처럼 움직여야 하는 게임**(침묵 인간 체스, 나를 찾아줘, 출구 전략)과 **여러 능력을 동시에 쓰는 게임**(회전! 가위바위보, 수식 금고)이 늘어나요. 선발전은 모두 한두 분 안에 끝나는 짧은 문제이고, 데스 매치는 거의 모두 1:1 또는 소수 대 소수의 득점 경쟁이에요.' },
        ],
      },
    ],
    disclaimer: DISCLAIMER.ko,
  },
  en: {
    meta: {
      title: 'University War season 1 games — all 19 games of Coupang Play’s University War',
      description: 'All nineteen games of Coupang Play’s University War season 1 (2023) in broadcast order: the round structure of ace selection, ace match, main match and death match, from Electronic Brain and 300 to Blind Gomoku, Silent Human Chess, Rotating Rock-Paper-Scissors and the final’s Equation Safe, Exit Strategy and Hidden Pattern.',
      keywords: ['University War', 'University War season 1', 'University War games', 'Coupang Play University War', '대학전쟁'],
    },
    title: 'University War season 1 games',
    name: 'University War',
    lead: 'No politics, no betrayal: four-person university teams compete on mental arithmetic, memory, deduction and spatial sense alone. The nineteen games of season 1 in broadcast order.',
    intro: [
      'University War (대학전쟁) is a Coupang Play brain-survival show. Season 1 premiered on 3 November 2023 with two episodes, then released one each Friday until episode 8 on 15 December. Students from five Korean universities play in teams of four, and an overseas university team joins from round 2.',
      'What sets it apart is that **dealings between people stay out of the games**. There are almost no alliances to broker or lies to tell; most games directly measure calculation speed, memory, logical deduction or mental rotation. That makes it unusually clear what each game tests, and many are easy to try at home.',
      'This page lists the season’s nineteen games **in broadcast order**. Every round has an ace selection, an ace match, a main match and a death match, and the final is three games. Each game page gives the rules, the flow, the win condition and PUZZLTHINK’s own analysis of what the game really tests. The round-3 ace match, **Blind Gomoku**, can be played on PUZZLTHINK (with somewhat different rules).',
    ],
    summary: 'Season 1, released November–December 2023: five Korean universities plus one overseas team, four rounds and a final, nineteen games.',
    format: [
      { type: 'p', text: 'The unit of University War is the **round**. Each has four stages, and one team leaves at the end of each.' },
      { type: 'steps', items: [
        { title: 'Ace selection', body: 'Every remaining player solves the same problem alone. The first correct player from each university is its ace for the round; the fastest overall picks the ace-match opponent.' },
        { title: 'Ace match', body: 'The selection winner calls out one rival ace for a one-on-one game. The winner’s university gets a benefit for the main match, revealed only after the main match’s rules.' },
        { title: 'Main match', body: 'A team game for every university. All but the bottom two go through; some, like round 3, are played in two-university alliances.' },
        { title: 'Death match', body: 'The bottom two teams play; the loser is eliminated.' },
      ] },
      { type: 'list', items: [
        '**Teams**: four per university; five Korean universities at the start, with an overseas university team from round 2 (episode 3).',
        '**Final**: the last two teams play three games (Equation Safe, Exit Strategy, Hidden Pattern); **the first to win two** takes the title.',
        '**Prize**: ₩10 million per winning player, ₩40 million in scholarships in all.',
        '**Round 4 differs**: everyone who solves the selection goes through, the ace match is a relay for all, decided by total wins per university, and the main match’s top team goes straight to the final.',
      ] },
      { type: 'callout', tone: 'note', title: 'What this page leaves out', text: 'Which university finished where, and who shone in which game, are not covered: only the rules and structure of the games.' },
    ],
    extra: [
      {
        id: 'skills',
        title: 'What season 1 tested',
        blocks: [
          { type: 'p', text: 'Grouping season 1’s games by what they mainly test gives the table below. The grouping is PUZZLTHINK’s judgement, and most games call on more than one skill.' },
          { type: 'table', head: ['Skill', 'Games', 'Count'], rows: [
            ['Calculation', 'Electronic Brain · Prime Check · 300 · Equation Archery · Relay Match · Equation Safe', '6'],
            ['Memory', 'Birthdays · Blind Gomoku · Match & Mix · Rotating RPS · Equation Safe', '5'],
            ['Deduction and logic', 'Perfect Number · Balance Game · Signal Investigation · Find Me', '4'],
            ['Spatial', 'Pixel Number · Trace of Dice · Rotating RPS · Exit Strategy · Hidden Pattern', '5'],
            ['Strategy and teamwork', 'Silent Human Chess · Exit Strategy · Signal Investigation', '3'],
          ], caption: 'Some games appear on two lines, so the counts add up to more than the number of games.' },
          { type: 'p', text: 'Early rounds lean on **calculation and memory you could do alone**; later ones add **games where a team must move as one** (Silent Human Chess, Find Me, Exit Strategy) and **games that need several skills at once** (Rotating RPS, Equation Safe). Selections are short problems of a minute or two, and death matches are almost all one-on-one or small-team scoring races.' },
        ],
      },
    ],
    disclaimer: DISCLAIMER.en,
  },
};

export default show;
