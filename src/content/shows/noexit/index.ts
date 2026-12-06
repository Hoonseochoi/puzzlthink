// 노엑싯게임룸 (NO EXIT GAME ROOM), 2025: a board-game survival web show. YouTube 아무거나보틀 (episodes 1–2 from
// 2025-11-25) and Wavve (episodes 3–6 on 2025-12-16), six episodes in three one-day sessions with different casts.
import type { Show } from '../types';
import { DISCLAIMER, broadcast, namuMain, namuResults } from './shared';
import { numberFight, turnTables } from './session-1';
import { deceptionDice, secretGame } from './session-2';
import { battlefield, fiveDice } from './session-3';

const show: Show = {
  slug: 'no-exit-game-room',
  series: 'no-exit-game-room',
  short: { ko: '노엑싯게임룸', en: 'No Exit Game Room' },
  aired: { start: '2025-11-25', end: '2025-12-16' },
  network: { ko: '유튜브 아무거나보틀 · 웨이브', en: 'YouTube (아무거나보틀) and Wavve' },
  episodes: 6,
  color: '#b5532a',
  spoiler: true,
  updated: '2026-12-07',
  games: [numberFight, turnTables, secretGame, deceptionDice, battlefield, fiveDice],
  sources: [namuMain, namuResults, broadcast],
  ko: {
    meta: {
      title: '노엑싯게임룸 게임 정리 — 수싸움·태세전환·비밀 게임·기만의 주사위·격전지·파이브 다이스 규칙',
      description: '보드게임 서바이벌 웹예능 「노엑싯게임룸」(2025, 6부작)의 게임 6개를 방송 순서대로 정리했어요. 세 번의 하루짜리 회차마다 메인 매치로 세 명을 고르고 위너스 매치로 우승자를 가리는 형식, 수싸움·태세전환·비밀 게임·기만의 주사위·격전지·파이브 다이스의 규칙과 승부처.',
      keywords: ['노엑싯게임룸', '노 엑싯 게임룸', 'NO EXIT GAME ROOM', '노엑싯게임룸 게임', '빠니보틀 게임', '빠니보틀 서바이벌', '보드게임 서바이벌'],
    },
    title: '노엑싯게임룸 게임 정리',
    name: '노엑싯게임룸 (NO EXIT GAME ROOM)',
    lead: '게임이 끝나기 전에는 아무도 나갈 수 없는 방에서, 하루 동안 보드게임 두 판으로 우승자를 가려요. 세 번의 회차에 쓰인 게임 여섯 개를 방송 순서대로 모았어요.',
    intro: [
      '「노엑싯게임룸」은 여행 유튜버 빠니보틀이 제작을 총괄한 보드게임 서바이벌 웹예능이에요. 1·2화는 2025년 11월 25일과 26일 유튜브 채널 「아무거나보틀」에 먼저 공개됐고, 3–6화는 12월 16일 웨이브에서 한꺼번에 공개된 뒤 유튜브에 올라왔어요. 모두 6부작이에요.',
      '다른 두뇌 서바이벌과 가장 다른 점은 **회차마다 출연자와 게임이 완전히 바뀐다**는 거예요. 합숙하며 한 명씩 떨어지는 긴 시즌 대신, 하루짜리 회차 세 번이 각각 독립된 경기예요. 회차마다 전원이 메인 매치를 하고, 상위 세 명만 위너스 매치에 올라가 그날의 우승자를 가려요. 두뇌 게임 오프라인 행사에서 흔히 쓰는 하루 진행 방식을 그대로 방송으로 옮긴 셈이에요.',
      '게임들은 이름 있는 보드게임의 뼈대를 빌려 와 바꾼 것이 많아요. 기만의 주사위는 라이어스 다이스(페루도), 격전지는 라스베가스, 비밀 게임은 딕싯과 닮았고, 파이브 다이스는 데블스 플랜: 데스룸의 저격 홀덤을 주사위로 옮겼어요. 그래서 원작 보드게임을 아는 사람에게는 무엇을 바꿨는지가 잘 보이고, 이 페이지의 해설도 그 차이가 게임을 어떻게 바꾸는지에 초점을 맞췄어요.',
      '회차마다 메인 매치와 위너스 매치가 같은 주제로 묶여 있어요. 1회차는 숫자와 블러핑(수싸움 → 태세전환), 2회차는 거짓말(비밀 게임 → 기만의 주사위), 3회차는 주사위(격전지 → 파이브 다이스)예요. 저격 홀덤은 PUZZLTHINK에서 바로 해 볼 수 있어, 파이브 다이스와 비교해 보기 좋아요.',
    ],
    summary: '2025년 11–12월 공개. 하루짜리 회차 세 번, 회차마다 메인 매치 → 위너스 매치로 우승자 한 명을 가리는 보드게임 서바이벌이에요.',
    format: [
      { type: 'table', head: ['구분', '내용'], rows: [
        ['회차', '세 번의 회차는 서로 독립된 하루짜리 경기예요. 회차마다 출연자가 다르고(8명·6명·7명), 게임이 끝나기 전에는 아무도 현장을 떠날 수 없어요.'],
        ['메인 매치', '참가자 전원이 해요. 보통 점수 1위와 2위, 그리고 1위가 지목한 한 명(1·2위와 꼴찌 제외)이 위너스 매치에 올라가요. 회차에 따라 상위 3명이 그대로 올라가기도 해요.'],
        ['위너스 매치', '세 명이 겨뤄 이긴 한 명이 그 회차의 최종 우승자가 되고, 상금 100만 원을 받아요.'],
        ['금지', '폭력, 절도, 상금 나눠 갖기 약속, 비매너 행동은 금지예요.'],
      ] },
      { type: 'p', text: '진행은 딜러 역의 "Mr. Note"가, 주최는 "Mr. Hammer"라는 인물이 맡는 설정이에요. 규칙 설명 영상에는 핵심만 담고, 세부 규칙은 게임 중 해당 상황이 오면 덧붙여 설명하는 방식이었어요.' },
    ],
    disclaimer: DISCLAIMER.ko,
  },
  en: {
    meta: {
      title: 'No Exit Game Room games — rules of all six board-game survival matches',
      description: 'All six games of the Korean web show No Exit Game Room (2025, six episodes) in broadcast order: three one-day sessions, each a main match that picks three players and a winners’ match that picks the day’s winner, with the rules and analysis of Number Fight, Turn the Tables, Secret Game, Deception Dice, Battlefield and Five Dice.',
      keywords: ['No Exit Game Room', '노엑싯게임룸', 'Korean board game survival show', 'Korean web show games'],
    },
    title: 'No Exit Game Room games',
    name: 'No Exit Game Room',
    lead: 'Nobody leaves the room until the game is over: each one-day session uses two board games to find a winner. Here are the six games of its three sessions, in broadcast order.',
    intro: [
      'No Exit Game Room (노엑싯게임룸) is a Korean board-game survival web show produced by the travel YouTuber Pani Bottle. Episodes 1 and 2 came out on the 아무거나보틀 YouTube channel on 25 and 26 November 2025; episodes 3–6 were released together on Wavve on 16 December and reached YouTube later. Six episodes in all.',
      'What sets it apart is that **every session has a new cast and new games**. Instead of a long residential season with weekly eliminations, there are three independent one-day contests. Everyone plays a main match, and only the top three reach the winners’ match for the day’s title — the format of offline brain-game events, brought to the screen.',
      'Many games rework well-known board games: Deception Dice is close to Liar’s Dice (Perudo), Battlefield to Las Vegas, Secret Game to Dixit, and Five Dice moves Sniper Hold’em from Devil’s Plan: Death Room onto dice. The analysis on these pages focuses on how those changes alter the games.',
      'Each session pairs its two games by theme: numbers and bluffing (Number Fight → Turn the Tables), lying (Secret Game → Deception Dice) and dice (Battlefield → Five Dice). Sniper Hold’em is playable on PUZZLTHINK, which makes a handy comparison with Five Dice.',
    ],
    summary: 'Released November–December 2025: three one-day sessions, each a main match then a winners’ match to crown one winner.',
    format: [
      { type: 'table', head: ['Stage', 'How it works'], rows: [
        ['Sessions', 'Three independent one-day contests with different casts (8, 6 and 7 players). Nobody may leave until the game ends.'],
        ['Main match', 'Everyone plays. Usually first and second place plus one player chosen by first (not second or last) advance; in some sessions the top three simply go through.'],
        ['Winners’ match', 'Three players compete; the winner takes the session and ₩1,000,000.'],
        ['Banned', 'Violence, theft, agreements to split the prize, and bad manners.'],
      ] },
      { type: 'p', text: 'A dealer character, “Mr. Note”, runs the games for an unseen organiser, “Mr. Hammer”. Rule videos carried the essentials, and finer points were explained when they came up during play.' },
    ],
    disclaimer: DISCLAIMER.en,
  },
};

export default show;
