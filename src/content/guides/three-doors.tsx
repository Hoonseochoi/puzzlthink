// 3개의 문 guide (short). Rules and numbers follow src/lib/threeDoors.ts and the td_* functions
// (supabase/migrations/20271228110000_three_doors.sql): the 헬 door is drawn on the server when a door is picked,
// odds of passing n rooms = (2/3)^n, ranking = best rooms, ties to whoever reached them first.
import type { GameGuide } from './types';
import TdReads from '@/components/threeDoors/TdReads';

const ODDS_KO = [
  ['3', '1/3.4', '29.6%', '동전 앞면 1번 연속'],
  ['5', '1/7.6', '13.2%', '주사위 한 번에 6보다 희귀'],
  ['10', '1/58', '1.7%', '로또 5등보다 희귀'],
  ['15', '1/438', '0.23%', '처음 본 사람 생일 맞히기보다 희귀'],
  ['20', '1/3,325', '0.03%', '주사위 6 네 번 연속보다 희귀'],
  ['26', '1/37,877', '0.0026%', '로또 3등보다 희귀'],
  ['40', '1/1,106만', '0.000009%', '로또 1등(1/8,145,060)보다 희귀'],
];
const ODDS_EN = [
  ['3', '1 in 3.4', '29.6%', 'one head in a row'],
  ['5', '1 in 7.6', '13.2%', 'rarer than rolling a 6'],
  ['10', '1 in 58', '1.7%', 'rarer than Korean Lotto 5th prize'],
  ['15', '1 in 438', '0.23%', "rarer than guessing a stranger's birthday"],
  ['20', '1 in 3,325', '0.03%', 'rarer than four sixes in a row'],
  ['26', '1 in 37,877', '0.0026%', 'rarer than Korean Lotto 3rd prize'],
  ['40', '1 in 11.1M', '0.000009%', 'rarer than Korean Lotto 1st prize (1 in 8,145,060)'],
];

const guide: GameGuide = {
  game: 'threeDoors',
  origin: { kind: 'original' },
  updated: '2026-12-18',
  related: ['russianRoulette', 'mysterySign', 'fogSlither', 'hitStay'],
  ko: {
    meta: {
      title: '3개의 문 — 몇 번째 방까지 갈 수 있을까? 운 테스트 게임 규칙과 확률표',
      description: '문 3개 중 2개는 퍼띵 바둑알, 1개는 헬 바둑알. 고를 때마다 서버가 그 자리에서 정해서 아무도 미리 알 수 없어요. n번째 방까지 갈 확률 (2/3)^n과 로또·동전·주사위로 본 확률표, 랭킹 규칙.',
      keywords: ['3개의 문', '세 개의 문', '운 테스트', '운빨 게임', '확률 게임', '문 고르기 게임', '퍼즐띵크 오리지널'],
    },
    title: '3개의 문 — 규칙과 확률표',
    gamePageTitle: '3개의 문 규칙과 확률: 몇 번째 방까지 갈 수 있을까',
    lead: '생각은 필요 없어요. 고르고, 열고, 들어가요.',
    intro: [
      '방마다 문이 3개 있어요. 2개 뒤에는 퍼띵 바둑알, 1개 뒤에는 헬 바둑알이 있어요. 퍼띵 바둑알이면 그 문을 지나 다음 방으로, 헬 바둑알이면 거기서 끝. 몇 번째 방까지 가는지 겨루는 순수한 운 테스트예요.',
    ],
    summary: '문 3개 중 하나를 계속 고르며 헬 바둑알을 피하는 운 테스트. n번째 방까지 갈 확률은 (2/3)^n.',
    sections: [
      {
        id: 'rules', title: '규칙', onGamePage: true,
        blocks: [
          { type: 'steps', items: [
            { title: '문을 골라요', body: '방에는 문이 3개. 하나를 누르면(또는 키보드 1·2·3) 문이 떨리다가 열려요.' },
            { title: '퍼띵 바둑알이면 통과', body: '카메라가 문 안으로 들어가고, 다음 방에 새 문 3개가 기다려요. 방이 깊어질수록 나무 대문 → 동굴 석문 → 금고 → 네온 → 자동문 → 신전 → 얼음 성 → 궁전 → 우주 포털 → 전설의 문으로 바뀌어요.' },
            { title: '헬 바둑알이면 끝', body: '통과한 방 수가 기록이에요. 다른 두 문 뒤에 뭐가 있었는지도 보여 줘요.' },
          ] },
          { type: 'callout', tone: 'note', title: '공정하게', text: '헬 문은 미리 정해져 있지 않아요. 문을 고르는 순간 서버가 무작위로 정해요. 화면도, 다른 사람도 알 수 없어요. 너무 빠른 연속 클릭은 받지 않아요.' },
        ],
      },
      {
        id: 'odds', title: '확률표', onGamePage: true,
        lead: '방 하나를 통과할 확률은 2/3. n개를 연속으로 통과할 확률은 (2/3)^n이에요.',
        blocks: [
          { type: 'table', head: ['통과한 방', '확률', '이만큼 간 사람', '비유'], rows: ODDS_KO },
          { type: 'p', text: '로또 6/45 1등은 1/8,145,060, 3등은 1/35,724예요. 포커 첫 5장 로열 스트레이트 플러시는 1/649,740. 벼락은 미국 기상청 기준 1년에 약 1/1,509,000이에요.' },
        ],
      },
      {
        id: 'ranking', title: '랭킹', onGamePage: true,
        blocks: [
          { type: 'list', items: [
            '로그인한 기록만 랭킹에 올라가요. 로그인 없이도 플레이와 공유는 돼요.',
            '순위는 내 최고 기록(방 수) 순, 같으면 그 방에 먼저 도달한 사람이 위예요.',
            '오늘 랭킹(한국 시간 0시 시작)과 전체 랭킹이 있고, 전체 1위는 3개의 문 왕관 아이콘을 받아요.',
          ] },
        ],
      },
      {
        id: 'reads', title: '더 읽을거리: 운과 확률',
        lead: '확률표를 1~40번째 방까지 늘리고, 몬티홀 문제와 도박사의 오류, 행운 아이콘의 희귀함까지 직접 계산했어요.',
        blocks: [{ type: 'figure', wide: true, node: <TdReads locale="ko" /> }],
      },
    ],
    faq: [
      { q: '요령이 있나요?', a: '없어요. 매 방 헬 문은 고르는 순간 서버가 새로 정하고, 앞선 방과 아무 관계가 없어요. 어느 문을 골라도 통과 확률은 2/3이에요. 사회자가 문을 열어 주는 몬티홀 문제와 달리, 고른 뒤에 얻는 정보도 없어요.' },
      { q: '10번째 방까지 갈 확률은?', a: '(2/3)^10 = 약 1/58이에요. 100명 중 1.7명꼴이에요.' },
      { q: '중간에 나가면 기록은?', a: '그때까지 통과한 방 수로 기록돼요.' },
    ],
    cta: { title: '첫 번째 방 앞에 섰어요', body: '어느 문을 열까요?', button: '3개의 문 시작' },
  },
  en: {
    meta: {
      title: 'Three Doors — how many rooms can you get through? Rules and odds of a pure luck test',
      description: 'Two doors hide a lucky stone, one hides the hell stone, drawn by the server the moment you pick. Odds of passing n rooms are (2/3)^n, compared with lotteries, coins and dice, plus the ranking rules.',
      keywords: ['Three Doors', 'luck test', 'luck game', 'probability game', 'pick a door game', 'PUZZLTHINK original'],
    },
    title: 'Three Doors — rules and odds',
    lead: 'No thinking needed. Pick, open, walk in.',
    intro: [
      'Every room has three doors. Two hide a lucky stone, one hides the hell stone. Lucky: through the door to the next room. Hell: the run ends. How far you get is all that counts.',
    ],
    summary: 'Keep picking one of three doors and dodge the hell stone. Odds of passing n rooms: (2/3)^n.',
    sections: [
      {
        id: 'rules', title: 'Rules', onGamePage: true,
        blocks: [
          { type: 'steps', items: [
            { title: 'Pick a door', body: 'Tap one (or press 1, 2, 3). It trembles, then opens.' },
            { title: 'Lucky stone: through', body: 'The camera dives in and three new doors wait in the next room. Deeper rooms bring rarer doors: wooden gate, cave stone, vault, neon, airlock, temple, ice castle, palace, cosmic portal, legendary door.' },
            { title: 'Hell stone: done', body: 'Rooms passed are your score, and you see what the other two doors hid.' },
          ] },
          { type: 'callout', tone: 'note', title: 'Fair play', text: 'The hell door is never set in advance: the server draws it the moment you pick, so nobody can know it. Picks that come too fast are refused.' },
        ],
      },
      {
        id: 'odds', title: 'Odds', onGamePage: true,
        lead: 'Each room is passed with probability 2/3, so n rooms in a row is (2/3)^n.',
        blocks: [
          { type: 'table', head: ['Rooms passed', 'Odds', 'Players this far', 'Compare'], rows: ODDS_EN },
          { type: 'p', text: 'Korean Lotto 6/45: 1st prize 1 in 8,145,060, 3rd prize 1 in 35,724. A royal flush in your first five cards: 1 in 649,740. Lightning: about 1 in 1,509,000 a year (US National Weather Service).' },
        ],
      },
      {
        id: 'ranking', title: 'Ranking', onGamePage: true,
        blocks: [
          { type: 'list', items: [
            'Only signed-in runs are ranked; anyone can play and share.',
            'Ranked by your best run (rooms); on a tie, whoever reached that room first.',
            'A daily board (from midnight KST) and an all-time board; the all-time #1 wears the Three Doors crown icon.',
          ] },
        ],
      },
      {
        id: 'reads', title: 'Read more: luck and probability',
        lead: 'The odds table extended to room 40, the Monty Hall problem, the gambler’s fallacy and how rare the lucky icons are, all worked out.',
        blocks: [{ type: 'figure', wide: true, node: <TdReads locale="en" /> }],
      },
    ],
    faq: [
      { q: 'Is there a trick?', a: 'No. Each room’s hell door is drawn fresh when you pick, independent of earlier rooms. Any door passes with probability 2/3. Unlike the Monty Hall problem, no host opens a door, so there is nothing to learn after you pick.' },
      { q: 'Odds of passing 10 rooms?', a: '(2/3)^10, about 1 in 58: 1.7 players in 100.' },
      { q: 'What if I leave mid-run?', a: 'The run counts with the rooms you had passed.' },
    ],
    cta: { title: 'You stand before the first room', body: 'Which door will you open?', button: 'Start Three Doors' },
  },
};

export default guide;
