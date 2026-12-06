// Life's Game (2025): LG Group's brain-survival web show with twelve LG employees. LG YouTube, 2025-03-05 – 2025-04-23,
// 10 episodes (Wavve from 2025-04-16). Five rounds: a main game and a survival game in rounds 1–4, then a final game.
import type { Show } from '../types';
import { DISCLAIMER, broadcast, namuMain } from './shared';
import { elevator, meetingRooms, officeInterests, officeTerritory } from './rounds-1-2';
import { combinationBetting, newBusinessRace, salesRace, structureAnalysis, teamBudget } from './rounds-3-5';

const show: Show = {
  slug: 'lifes-game',
  series: 'lifes-game',
  short: { ko: '라이프스 게임', en: 'Life’s Game' },
  aired: { start: '2025-03-05', end: '2025-04-23' },
  network: { ko: 'LG그룹 유튜브 (웨이브 동시 공개)', en: 'LG Group YouTube (also on Wavve)' },
  episodes: 10,
  color: '#a50034',
  spoiler: true,
  updated: '2026-12-07',
  games: [officeInterests, meetingRooms, elevator, officeTerritory, salesRace, teamBudget, newBusinessRace, structureAnalysis, combinationBetting],
  sources: [namuMain, broadcast],
  ko: {
    meta: {
      title: 'Life’s Game(라이프스 게임) 게임 정리 — LG 회사원 두뇌 서바이벌 메인 게임·생존 게임 규칙',
      description: 'LG그룹 웹예능 「Life’s Game」(라이프스 게임, 2025, 10부작)의 게임 9개를 방송 순서대로 정리했어요. 사내 이해관계, 회의실 예약, 출근 엘리베이터, 사무실 땅따먹기, 회사 매출 경쟁, 팀 예산 확보, 신사업 레이스, 구조 분석 설계, 최종 게임 콤비네이션 베팅까지 규칙과 승부처.',
      keywords: ["Life's Game", '라이프스 게임', '라이프스게임', 'LG 서바이벌', 'LG 웹예능', '회사원 두뇌 서바이벌', 'Life’s Game 게임'],
    },
    title: 'Life’s Game(라이프스 게임) 게임 정리',
    name: 'Life’s Game (라이프스 게임)',
    lead: '출근하자마자 두뇌 서바이벌이 시작돼요. LG 계열사 직원 열두 명이 회사 생활을 닮은 게임으로 다섯 회전을 겨뤘어요. 그 아홉 게임을 방송 순서대로 모았어요.',
    intro: [
      '「Life’s Game」은 LG그룹이 만든 회사원 두뇌 서바이벌 웹예능이에요. 2025년 3월 5일부터 4월 23일까지 LG그룹 유튜브에 10부작으로 공개됐고, 4월 16일부터는 웨이브에서도 볼 수 있었어요. 참가자 열두 명은 사내 선발을 거친 LG 계열사 직원들이고, 방송에서는 본명 대신 별명으로 불렸어요.',
      '형식은 두뇌 서바이벌의 정통 구조를 따라요. 회전마다 모두가 하는 **메인 게임**으로 순위를 정하고, 탈락 후보끼리 **생존 게임**을 해서 떨어질 사람을 가려요. 다른 방송과 다른 점은 메인 게임의 순위가 정확히 매겨져 상위권에 화폐인 "크레딧"이 차등 지급되고, 두 번째 탈락 후보를 꼴찌가 아니라 **1위가 지목**한다는 거예요. 반전용 "히든 룰"이 없는 것도 특징이에요.',
      '게임은 회사 생활을 소재로 삼았어요. 역량을 상징하는 원소 카드로 서로를 견제하는 **사내 이해관계**, 가벼운 쪽만 올라가는 **출근 엘리베이터**, 스파이가 섞인 영업팀 대결 **회사 매출 경쟁**, 블루오션에 갔다가 불황에서 도망치는 **신사업 레이스**가 메인 게임이었어요. 생존 게임은 기억(회의실 예약), 영역(사무실 땅따먹기), 만칼라(팀 예산 확보), 공간 지각(구조 분석 설계)으로 매번 성격이 달랐고, 결승은 수식과 포커를 합친 **콤비네이션 베팅**이었어요.',
      '크레딧은 서로 자유롭게 주고받을 수 있고, 게임 안에서 카드 교체나 숫자 올리기 같은 이점을 사는 데 쓰여요. 결승에서는 가진 크레딧이 칩으로 바뀌어, 앞선 회전의 성적이 결승의 체력이 돼요. 각 게임 페이지의 해설은 규칙에서 출발한 우리의 분석이에요.',
    ],
    summary: '2025년 3–4월 LG그룹 유튜브 공개. LG 직원 12명, 5회전. 메인 게임 순위로 크레딧을 나누고 1위가 탈락 후보를 지목하는 회사원 서바이벌이에요.',
    format: [
      { type: 'table', head: ['구분', '내용'], rows: [
        ['메인 게임', '생존자 전원이 참가해요. 1위가 우승자, 최하위가 첫 번째 탈락 후보가 되고, 우승자가 자신과 최하위를 뺀 한 명을 두 번째 탈락 후보로 지목해요. 상위권은 순위에 따라 크레딧을 받아요. 3·4회전은 게임 규칙에 따라 탈락 후보가 4명이었어요.'],
        ['생존 게임', '탈락 후보는 사원증을 반납하고 생존 게임에 나가요. 진 사람이 그 회전에 떠나요. 이긴 사람은 크레딧을 받아요.'],
        ['크레딧', '게임의 화폐이자 신뢰의 증표예요. 회전마다 메인 게임 전에 보유 현황이 공지되고, 자유롭게 주고받을 수 있어요.'],
        ['최종 게임', '5회전은 남은 다섯 명이 한 게임으로 마지막 한 명을 가려요. 우승자에게는 1,000만 원 상당의 상품이 주어졌어요.'],
      ] },
      { type: 'p', text: '1회전 메인 게임 전에는 서로의 별명을 맞히는 짧은 "크레딧 게임"으로 첫 크레딧과 순서를 정했어요. 게임장은 라운지, 게임홀, 마스터룸, 회의실과 생존 게임 전용 통제구역 등으로 나뉘고, 정해진 공간 밖으로 나가면 게임 포기로 쳐요.' },
    ],
    disclaimer: DISCLAIMER.ko,
  },
  en: {
    meta: {
      title: 'Life’s Game games — every main game and survival game of LG’s office brain-survival show',
      description: 'All nine games of LG Group’s web show Life’s Game (2025, ten episodes) in broadcast order: Office Interests, Meeting Room Booking, Commute Elevator, Office Territory, Company Sales Race, Team Budget, New Business Race, Structure Analysis and the final, Combination Betting — rules and analysis.',
      keywords: ["Life's Game", 'LG survival show', 'Korean office survival show', 'Life’s Game games'],
    },
    title: 'Life’s Game — every game',
    name: 'Life’s Game',
    lead: 'The brain survival starts the moment you clock in: twelve LG employees competed over five rounds of office-themed games. Here are all nine, in broadcast order.',
    intro: [
      'Life’s Game is LG Group’s office brain-survival web show, released in ten episodes on LG’s YouTube channel from 5 March to 23 April 2025 and on Wavve from 16 April. The twelve players were LG employees chosen internally, known on the show by nicknames.',
      'It follows the classic shape: every round a **main game** ranks everyone and the elimination candidates play a **survival game**. What differs is that the main game ranks everyone precisely, pays graded “credits” to the top places, and **the winner — not last place — names the second candidate**. There are no surprise “hidden rules”.',
      'The games borrow from office life: **Office Interests**, elemental cards checking each other; **Commute Elevator**, where only the lighter lift rises; **Company Sales Race**, sales teams with spies; and **New Business Race**, into the blue ocean and away from recession. The survival games tested memory (Meeting Room Booking), territory (Office Territory), mancala (Team Budget) and spatial sense (Structure Analysis), and the final was **Combination Betting**, equations meets poker.',
      'Credits can be traded freely and buy advantages within games; in the final they turn into chips, so earlier results become stamina. The analysis on each page is our own, starting from the rules.',
    ],
    summary: 'LG Group YouTube, March–April 2025: twelve LG employees, five rounds, credits for main-game rankings and the winner naming a candidate.',
    format: [
      { type: 'table', head: ['Stage', 'How it works'], rows: [
        ['Main game', 'Everyone plays. First wins, last is the first candidate, and the winner names one more (not themselves or last). Top places earn credits by rank. Rounds 3 and 4 produced four candidates under their own rules.'],
        ['Survival game', 'Candidates hand in their staff passes and play; the loser leaves. Winners earn credits.'],
        ['Credits', 'The currency and a token of trust: announced before each main game and freely tradeable.'],
        ['Final game', 'In round 5 the last five play one game to a single survivor, who won prizes worth ₩10 million.'],
      ] },
      { type: 'p', text: 'A short “credit game” of matching each other’s nicknames set the first credits and turn order before round 1. The venue was split into a lounge, game hall, master room, meeting rooms and a restricted zone for survival games; leaving the permitted areas counted as quitting.' },
    ],
    disclaimer: DISCLAIMER.en,
  },
};

export default show;
