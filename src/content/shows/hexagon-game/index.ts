// 육각형 게임 (Hexagon Game), 2023: Geekble's YouTube survival show, 2023-11-09 (episode 0) – 2023-11-25 (episode 7).
// Eighteen creators and specialists, six rounds plus a benefit round and a hidden revival round. Only the five games with
// enough written rules have pages; the three physical team missions are summarised in an extra section.
import type { Show } from '../types';
import { DISCLAIMER, broadcast, copsAndRobbers, hexChess, namuMain, namuResults, numberPuzzle, redAndBlack, twoThirds } from './games';

const show: Show = {
  slug: 'hexagon-game',
  series: 'hexagon-game',
  short: { ko: '육각형 게임', en: 'Hexagon Game' },
  aired: { start: '2023-11-09', end: '2023-11-25' },
  network: { ko: '유튜브 (긱블)', en: 'YouTube (Geekble)' },
  episodes: 8,
  color: '#1f8a70',
  spoiler: false,
  updated: '2026-12-07',
  games: [hexChess, numberPuzzle, redAndBlack, twoThirds, copsAndRobbers],
  sources: [namuMain, namuResults, broadcast],
  ko: {
    meta: {
      title: '육각형 게임 게임 정리 — 긱블 육각형 인재 서바이벌, 육각형 체스·숫자 퍼즐·평균의 2/3·경찰과 도둑',
      description: '긱블 유튜브 웹예능 「육각형 게임」(2023)에 나온 게임을 정리했어요. 18명이 세 팀으로 겨루는 팀 미션과 개인전, 턱걸이로 기물을 사는 육각형 체스, 상식 15퍼즐, 죄수의 딜레마 레드 앤 블랙 카드, 평균의 2/3 맞히기, 기둥 위의 경찰과 도둑까지 규칙과 승부처.',
      keywords: ['육각형 게임', '육겜', '긱블 육각형 게임', '육각형 인재', '긱블 서바이벌', '유튜브 두뇌 서바이벌'],
    },
    title: '육각형 게임 게임 정리',
    name: '육각형 게임',
    lead: '수학, 과학, 예술, 체육, 논리, 통찰력. 여섯 능력을 고루 갖춘 "육각형 인재"를 찾겠다는 서바이벌이에요. 두뇌 게임과 몸을 쓰는 미션이 섞인 여덟 경기 중, 규칙이 충분히 알려진 다섯 게임을 정리했어요.',
    intro: [
      '「육각형 게임」은 과학 콘텐츠 채널 긱블이 만든 유튜브 웹예능이에요. 2023년 11월 9일 사전 미팅을 담은 0화를 시작으로 11월 25일 7화까지 공개됐어요. 과학자, 크리에이터, 마술사, 성우 등 여러 분야의 18명이 참가했고, 마지막 한 명에게 "육각형 인재"라는 칭호와 상금 1,000만 원이 걸렸어요. 긱블의 「문과 vs 이과」 시리즈를 키운 확장판이에요.',
      '구성은 팀전에서 개인전으로 좁혀 가는 방식이에요. 18명이 스스로 6명씩 세 팀을 꾸려 1–3라운드 팀 미션을 치르고, 점수가 가장 낮은 팀 6명이 한꺼번에 떠나요. 4라운드는 두 팀의 데스매치, 5라운드는 개인전 준결승, 6라운드는 1:1 결승이에요. 그 사이에 팀에게 비밀 혜택을 주는 베네핏 라운드와, 탈락자가 돌아올 수 있는 히든 라운드가 끼어 있어요.',
      '이 방송의 게임은 두 부류로 나뉘어요. 거대한 나무 퍼즐, 물 나르기, 방 탈출처럼 큰 세트와 체력을 쓰는 미션이 한쪽이고, 15퍼즐, 죄수의 딜레마, 평균의 2/3 게임, 그래프 위의 추격처럼 수학·게임이론에 뿌리를 둔 게임이 다른 쪽이에요. 이 페이지는 규칙이 글로 충분히 확인되는 다섯 게임에 각각 페이지를 두고, 나머지 세 미션은 아래 "몸으로 하는 팀 미션"에 짧게 정리했어요.',
      '특히 레드 앤 블랙 카드와 평균의 2/3 맞히기는 게임이론 교과서에 나오는 실험을 그대로 서바이벌로 옮긴 경우라, 이론의 답과 실제 사람들의 선택이 어떻게 다른지 생각해 보기 좋아요. 각 게임의 해설은 그런 관점에서 쓴 우리의 분석이에요.',
    ],
    summary: '2023년 11월 긱블 유튜브 공개. 18명, 팀전에서 1:1 결승까지 6라운드. 체력 미션과 게임이론 게임이 섞인 "육각형 인재" 서바이벌이에요.',
    format: [
      { type: 'table', head: ['단계', '내용'], rows: [
        ['팀 선정', '전체 규칙과 1–4라운드 게임 이름을 미리 듣고, 자기소개 뒤 참가자들이 스스로 6명씩 세 팀을 꾸려요.'],
        ['베네핏 라운드', '세 팀이 육각형 체스로 겨뤄, 이긴 팀이 내용을 모르는 혜택을 받아요.'],
        ['1–3라운드 (팀 미션)', '세 팀이 자이언트 퍼즐, 숫자 퍼즐, 수조 채우기를 차례로 해요. 라운드마다 순위대로 3·2·1점(실패 0점)을 받고, 합계 최하위 팀 6명이 모두 탈락해요.'],
        ['4라운드 (팀 데스매치)', '남은 두 팀이 방 탈출로 겨뤄, 진 팀 6명이 탈락해요.'],
        ['히든 라운드', '4라운드에서 진 6명이 레드 앤 블랙 카드로 겨뤄, 상위 2명이 부활해요.'],
        ['5라운드 (준결승)', '8명이 평균의 2/3 맞히기로 한 명씩 떨어져 2명이 남아요.'],
        ['6라운드 (결승)', '두 사람이 경찰과 도둑으로 우승자를 가려요.'],
      ] },
    ],
    extra: [
      { id: 'physical', title: '몸으로 하는 팀 미션', blocks: [
        { type: 'p', text: '아래 세 미션은 큰 세트와 체력이 중심이고, 글로 확인되는 규칙이 짧아 따로 페이지를 만들지 않았어요.' },
        { type: 'cards', items: [
          { title: '1라운드 — 자이언트 퍼즐', body: '사람 키만 한 나무 입체 퍼즐 세 종류를 팀이 함께 풀어요. 3분 준비(가림막 접촉 금지) 뒤 화면으로 완성 모양이 공개되고, 제한 시간은 40분, 30분이 지나면 힌트가 나와요. 퍼즐을 변형하거나 부수면 반칙이에요. 공간 지각, 추리, 체력, 팀워크가 함께 필요한 미션이에요.' },
          { title: '3라운드 — 수조 채우기', body: '큰 수조의 물을 여러 도구로 옮겨, 계단 모양 장애물 너머의 작은 수조를 30분 안에 더 많이 채우는 미션이에요. 수조 사이를 오갈 때는 반드시 장애물을 넘어야 하고, 빨간 선까지 차면 끝나요. 도구를 어떻게 쓰느냐가 과학적 아이디어를 시험해요.' },
          { title: '4라운드 — 그림과 소리 그리고 벽', body: '두 팀이 가운데 벽 하나로 나뉜 같은 구조의 방에 갇혀, 네 자리 자물쇠 두 개를 먼저 여는 방 탈출이에요. 문 위의 글귀, 벽의 오선지, 바닥 그림, 반복되는 멜로디가 단서이고, 가운데 벽은 밀어서 움직일 수 있어 상대 팀을 방해할 수도 있어요.' },
        ], columns: 1 },
      ] },
    ],
    disclaimer: DISCLAIMER.ko,
  },
  en: {
    meta: {
      title: 'Hexagon Game games — Geekble’s all-rounder survival show: hexagon chess, number puzzle, two-thirds of the average, cops and robbers',
      description: 'The games of Geekble’s YouTube survival show Hexagon Game (2023): eighteen players in team missions and individual rounds, hexagon chess bought with pull-ups, a trivia 15-puzzle, the prisoner’s-dilemma Red and Black Cards, two-thirds of the average and a pillar-top Cops and Robbers — rules and analysis.',
      keywords: ['Hexagon Game', 'Geekble', '육각형 게임', 'Korean YouTube survival show'],
    },
    title: 'Hexagon Game games',
    name: 'Hexagon Game (육각형 게임)',
    lead: 'Maths, science, art, sport, logic and insight: a survival show hunting for an all-rounder — a “hexagon talent”. Of its eight contests, mixing brain games and physical missions, the five with well-documented rules are covered here.',
    intro: [
      'Hexagon Game is a YouTube web show by the science channel Geekble, released from an episode 0 pre-meeting on 9 November 2023 to episode 7 on 25 November. Eighteen scientists, creators, magicians, voice actors and others competed for the title of “hexagon talent” and ₩10 million. It grew out of Geekble’s “arts vs science” series.',
      'It narrows from teams to individuals. The eighteen form three teams of six for team missions in rounds 1–3, after which the lowest-scoring team of six leaves together. Round 4 is a team death match, round 5 an individual semifinal and round 6 a one-on-one final, with a benefit round for a secret team advantage and a hidden round to revive eliminated players.',
      'The games fall into two families: big-set physical missions (a giant wooden puzzle, carrying water, an escape room) and games rooted in maths and game theory (a 15-puzzle, the prisoner’s dilemma, two-thirds of the average, a pursuit on a graph). The five with enough written rules each have a page; the three physical missions are summarised below.',
      'Red and Black Cards and Two-Thirds of the Average lift textbook game-theory experiments straight into a survival show, which makes them good for comparing the theory’s answer with what people actually choose. The analysis on each page is ours, written from that angle.',
    ],
    summary: 'Geekble YouTube, November 2023: eighteen players, six rounds from teams to a one-on-one final, mixing physical missions and game-theory games.',
    format: [
      { type: 'table', head: ['Stage', 'How it works'], rows: [
        ['Teams', 'After hearing the rules and the names of rounds 1–4, players formed three teams of six themselves.'],
        ['Benefit round', 'The teams played hexagon chess; the winner took a hidden advantage.'],
        ['Rounds 1–3 (team missions)', 'Giant Puzzle, Number Puzzle and Water Tank, scored 3, 2, 1 by finishing order (0 for failing); the lowest total team of six was eliminated.'],
        ['Round 4 (team death match)', 'The two remaining teams raced an escape room; the losing six were eliminated.'],
        ['Hidden round', 'Those six played Red and Black Cards; the top two came back.'],
        ['Round 5 (semifinal)', 'Eight played Two-Thirds of the Average, losing one per round down to two.'],
        ['Round 6 (final)', 'Cops and Robbers decided the winner.'],
      ] },
    ],
    extra: [
      { id: 'physical', title: 'Physical team missions', blocks: [
        { type: 'p', text: 'These three missions centred on big sets and strength, and their written rules are too brief for pages of their own.' },
        { type: 'cards', items: [
          { title: 'Round 1 — Giant Puzzle', body: 'Teams solve three person-sized wooden 3D puzzles. After three minutes’ preparation (no touching the covers) the target shapes appear on screen; the limit is 40 minutes with a hint at 30. Reshaping or breaking pieces is a foul.' },
          { title: 'Round 3 — Water Tank', body: 'Move water from a big tank with the tools provided to fill a small tank beyond a stepped obstacle within 30 minutes; every crossing must go over the obstacle, and reaching the red line ends it.' },
          { title: 'Round 4 — Pictures, Sounds and a Wall', body: 'Each team is locked in a matching room divided by a movable wall and must open two four-digit locks first. Clues include a line above the door, a stave on the wall, a floor picture and a repeating melody; pushing the wall can hinder the other team.' },
        ], columns: 1 },
      ] },
    ],
    disclaimer: DISCLAIMER.en,
  },
};

export default show;
