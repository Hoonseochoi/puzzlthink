// 싱크로게임 (Synchro Game). tvN, 2026-02-23 – 2026-02-24, 2 episodes: six two-person teams, each a "brain" and a
// "physical"; a pre-test, two stages that each cut two teams, and a two-team final. Games in broadcast order.
import type { Show } from '../types';
import { DISCLAIMER, broadcast, epGuide, kocca, namuMain, namuResults } from './shared';
import { lockedRoom, mazeWarehouse, nimbyRace, quizArena } from './games';

const show: Show = {
  slug: 'synchro-game',
  series: 'synchro-game',
  short: { ko: '싱크로게임', en: 'Synchro Game' },
  aired: { start: '2026-02-23', end: '2026-02-24' },
  network: { ko: 'tvN', en: 'tvN' },
  episodes: 2,
  color: '#14b39a',
  spoiler: true,
  updated: '2026-12-07',
  games: [lockedRoom, nimbyRace, quizArena, mazeWarehouse],
  sources: [namuMain, namuResults, kocca, epGuide, broadcast],
  ko: {
    meta: {
      title: '싱크로게임 게임 정리 — tvN 싱크로게임 브레인·피지컬 전 게임 규칙',
      description: 'tvN 「싱크로게임」(2026)에 나온 게임 4개를 방송 순서대로 정리했어요. 사전 테스트 밀실 탈출 게임, 님비 레이스, 퀴즈 아레나, 파이널 미로 물류창고까지 규칙과 승부처, 비슷한 보드게임.',
      keywords: ['싱크로게임', '싱크로 게임', 'tvN 싱크로게임', '싱크로게임 게임', '싱크로게임 게임 정리', '싱크로게임 님비 레이스'],
    },
    title: '싱크로게임 게임 정리',
    name: '싱크로게임',
    lead: '머리를 쓰는 사람과 몸을 쓰는 사람이 한 팀. 서로 다른 공간에서 목소리와 카메라만으로 맞춰 가며 치른 네 게임을 모았어요.',
    intro: [
      '「싱크로게임」은 tvN의 두뇌·피지컬 서바이벌이에요. 2026년 2월 23일과 24일 이틀에 걸쳐 2부작으로 방송됐어요. 처음에는 1월 16일 공개 예정이었다가 한 달여 미뤄졌어요.',
      '두 사람이 한 팀을 이뤄 한 명은 "브레인", 한 명은 "피지컬"을 맡아요. 이 페이지는 방송에 나온 게임 4개를 **방송 순서대로** 정리했어요. 몸으로 겨루는 부분은 짧게 적고, 두 사람의 역할이 어떻게 맞물리는지를 중심으로 규칙과 승부처를 풀었어요.',
    ],
    summary: '2026년 2월 방송, 2부작. 브레인과 피지컬 2인 6팀이 사전 테스트와 스테이지 두 개, 결승을 치러요.',
    format: [
      { type: 'list', items: [
        '**2인 6팀**: 팀마다 브레인 1명과 피지컬 1명. 직업과 관계가 다양한 조합이에요.',
        '**따로, 함께**: 스테이지 1부터 브레인은 "브레인 룸"에서 헤드셋으로, 피지컬은 현장에서 이어셋과 머리 카메라를 달고 게임을 해요. 브레인은 피지컬의 카메라 화면으로 현장을 봐요.',
        '**진행**: 사전 테스트(탈락 없음, 순서에 따라 베네핏·패널티) → 스테이지 1(6팀 중 2팀 탈락) → 스테이지 2(4팀 중 2팀 탈락) → 파이널(2팀).',
        '**우승**: 파이널에서 이긴 한 팀.',
      ] },
    ],
    disclaimer: DISCLAIMER.ko,
  },
  en: {
    meta: {
      title: 'Synchro Game games — every game of tvN’s brain-and-physical survival show',
      description: 'The four games of tvN’s Synchro Game (2026) in broadcast order: the Locked Room Escape pre-test, Nimby Race, Quiz Arena and the Maze Warehouse final — rules, what decides each one, and similar board games.',
      keywords: ['Synchro Game', 'tvN Synchro Game', 'Synchro Game games', 'Korean brain physical survival show'],
    },
    title: 'Synchro Game games',
    name: 'Synchro Game',
    lead: 'One thinker and one athlete per team, in separate rooms, linked only by voice and camera. The four games they played.',
    intro: [
      'Synchro Game is a tvN survival show mixing brains and physical ability, aired as two episodes on 23 and 24 February 2026 after its January premiere was pushed back by about a month.',
      'Each team pairs a “brain” with a “physical”. This page covers the show’s four games **in broadcast order**, keeping the physical contests brief and focusing on how the two roles interlock.',
    ],
    summary: 'Aired February 2026 in two episodes: six brain-and-physical pairs through a pre-test, two stages and a final.',
    format: [
      { type: 'list', items: [
        '**Six pairs**, each a brain and a physical.',
        '**Apart, together**: from stage 1 the brain plays from a “brain room” by headset; the physical works on set with an earpiece and a head camera, through which the brain sees the action.',
        '**Structure**: pre-test (no elimination; order earns a benefit or a penalty) → stage 1 (two of six teams out) → stage 2 (two of four out) → final (two teams).',
        '**Winner**: the team that wins the final.',
      ] },
    ],
    disclaimer: DISCLAIMER.en,
  },
};

export default show;
