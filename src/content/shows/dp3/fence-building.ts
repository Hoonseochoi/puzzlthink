import type { ShowGame } from '../types';
import { broadcast, namuExile, siteEngine } from './shared';

const game: ShowGame = {
  slug: 'fence-building',
  kind: 'exile',
  when: { ko: '8화 유배지 매치 · 슬리더링크', en: 'Episode 8 exile match · Slitherlink' },
  site: 'slitherlink',
  related: ['slitherlink', 'fogSlither', 'hexslither'],
  updated: '2026-12-25',
  sources: [
    namuExile,
    { label: { ko: '디시인사이드 데블스플랜3 미니 갤러리 — 8화 유배지 매치 울타리 치기가 슬리더링크라는 글', en: "DC Inside, Devil's Plan 3 gallery — a post naming episode 8's exile match as Slitherlink (Korean)" }, url: 'https://gall.dcinside.com/mini/board/view/?id=devilsplans3&no=54110' },
    siteEngine({ ko: '슬리더링크', en: 'Slitherlink' }, 'src/lib/slitherlink.ts'),
    broadcast,
  ],
  ko: {
    meta: {
      title: '울타리 치기 규칙 — 데블스플랜3 유배지 매치, 슬리더링크로 바로 풀기',
      description: '데블스플랜3(데블스 플랜: 데드 어게인) 8화 유배지 매치로 나온 울타리 치기는 논리 퍼즐 슬리더링크예요. 숫자만큼 선을 긋는 규칙, 고리 하나로 끝내는 조건, 빨리 푸는 순서와 무료로 바로 풀 수 있는 판까지 정리했어요.',
      keywords: ['울타리 치기', '울타리치기', '데블스플랜3 울타리 치기', '데블스플랜3 유배지', '데블스플랜3 슬리더링크', '유배지 매치', '슬리더링크 규칙'],
    },
    title: '울타리 치기 — 데블스플랜3 유배지 매치',
    name: '울타리 치기',
    lead: '숫자가 말하는 만큼만 울타리를 세워, 끊기지도 갈라지지도 않는 고리 하나를 만드는 퍼즐이에요. 퍼즐 이름은 슬리더링크예요.',
    summary: '숫자 둘레에 그 수만큼 선을 그어 고리 하나를 완성하는 논리 퍼즐, 슬리더링크.',
    setup: [
      { type: 'list', items: [
        '**판**: 점이 바둑판처럼 찍혀 있고, 점 네 개로 둘러싸인 칸 일부에 0부터 3까지 숫자가 있어요. PUZZLTHINK 챌린지는 11×11칸이에요.',
        '**목표**: 이웃한 점과 점을 선(울타리)으로 이어 고리 하나를 만들어요.',
      ] },
    ],
    flow: [
      { type: 'steps', items: [
        { title: '숫자 읽기', body: '칸의 숫자는 그 칸의 네 변 가운데 **선이 지나가는 변의 수**예요. 숫자가 없는 칸은 몇 개든 괜찮아요.' },
        { title: '선 긋기', body: '선은 이웃한 두 점 사이에 가로나 세로로만 그어요. 선이 없는 게 확실한 변에는 ×를 표시해 두면 편해요.' },
        { title: '고리 닫기', body: '모든 선이 이어져 하나의 닫힌 고리가 되면 끝나요.' },
      ] },
    ],
    win: [
      { type: 'list', items: ['모든 숫자가 맞고, 선 전체가 **고리 하나**를 이루면 완성이에요.'] },
    ],
    exceptions: [
      { type: 'list', items: [
        '선은 갈라지거나 서로 만나면 안 돼요. 점 하나에는 선이 없거나 딱 두 개만 닿아요.',
        '고리가 두 개 이상 생기면 숫자가 다 맞아도 오답이에요.',
      ] },
    ],
    analysis: [
      { type: 'p', text: '울타리 치기는 운이나 눈치가 끼어들 틈이 없는 **순수한 논리 퍼즐**이에요. 빨리 푸는 사람은 선을 빨리 긋는 게 아니라, 확실한 자리부터 찾아요.' },
      { type: 'cards', items: [
        { title: '0부터 지우기', body: '0 둘레에는 선이 하나도 없어요. 네 변에 모두 ×를 치면 옆 칸의 숫자가 바로 풀리는 경우가 많아요. 0 옆에 3이 붙어 있으면 3의 나머지 세 변이 한 번에 정해져요.' },
        { title: '나란한 3과 3', body: '3 두 개가 변을 맞대고 있으면, 맞댄 변과 바깥쪽 평행한 두 변에는 반드시 선이 있어요. 작은 고리 하나로 닫히는 판만 예외예요.' },
        { title: '점 하나에 선 두 개', body: '점에 선이 하나만 닿아 있고 갈 수 있는 길이 하나뿐이면 그 길이 정답이에요. 반대로 이미 두 개가 닿았다면 나머지는 모두 ×예요.' },
        { title: '너무 일찍 닫지 않기', body: '숫자가 남았는데 고리가 닫히는 선은 답이 될 수 없어요. 막혔을 때 이 규칙으로 지울 수 있는 변이 꽤 많아요.' },
      ], columns: 1 },
    ],
    siteDiff: [
      { type: 'list', items: [
        'PUZZLTHINK 슬리더링크는 정답이 하나뿐인 판을 매번 새로 내줘요. 혼자 연습하기, 11×11 챌린지 랭킹, 친구 2~4명 동시 대결이 있어요.',
        '방송의 유배지에서는 낯선 문자로 적힌 규칙을 먼저 해독해야 했어요. 여기서는 규칙을 처음부터 알려 드려요.',
      ] },
    ],
    similar: [
      { name: '마슈 (Masyu)', players: '1명', alike: '고리 하나를 완성하는 니코리 계열 논리 퍼즐이에요.', differs: '숫자 대신 흰 돌과 검은 돌이 선이 꺾이는 자리를 알려 줘요.' },
      { name: '노노그램', players: '1명', alike: '숫자 힌트만 보고 확실한 칸부터 채워 나가요.', differs: '선이 아니라 칸을 칠해 그림을 만들어요.' },
    ],
    sourceNote: '확인한 것은 8화 유배지 매치에 나왔다는 점과 이 퍼즐이 슬리더링크라는 점이에요. 그날의 제한 시간과 순위를 정한 방식은 확실한 자료를 찾지 못해 적지 않았고, 규칙은 널리 알려진 슬리더링크 규칙으로 정리했어요.',
  },
  en: {
    meta: {
      title: "Fence Building rules — The Devil's Plan 3 exile match (Slitherlink)",
      description: "Fence Building, an exile match in episode 8 of The Devil's Plan: Dead Again (season 3), is the logic puzzle Slitherlink. How the numbers work, why there can be only one loop, where to start, and boards to play free.",
      keywords: ['Fence Building', "Devil's Plan 3 Slitherlink", "Devil's Plan fence puzzle", "Devil's Plan exile match", 'Slitherlink rules'],
    },
    title: "Fence Building — The Devil's Plan 3 exile match",
    name: 'Fence Building',
    lead: 'Draw exactly as much fence around each number as it says, until everything joins into one unbroken loop. The puzzle is better known as Slitherlink.',
    summary: 'Draw lines around the numbers to make a single loop: the logic puzzle Slitherlink.',
    setup: [
      { type: 'list', items: [
        '**Board**: a grid of dots, with a number from 0 to 3 in some of the cells between them. The PUZZLTHINK challenge is 11×11 cells.',
        '**Goal**: join neighbouring dots with lines (the fence) to make one loop.',
      ] },
    ],
    flow: [
      { type: 'steps', items: [
        { title: 'Read the numbers', body: 'A number says **how many of its cell’s four sides have a line**. A cell without a number can have any.' },
        { title: 'Draw lines', body: 'Lines run across or down between two neighbouring dots. Marking sides that cannot have a line with an × helps.' },
        { title: 'Close the loop', body: 'You are done when every line is part of one closed loop.' },
      ] },
    ],
    win: [
      { type: 'list', items: ['Every number is right and all the lines form **a single loop**.'] },
    ],
    exceptions: [
      { type: 'list', items: [
        'The fence never branches or crosses: each dot has either no lines or exactly two.',
        'Two or more separate loops are wrong, even if every number fits.',
      ] },
    ],
    analysis: [
      { type: 'p', text: 'Fence Building leaves no room for luck or reading people: it is **pure logic**. Fast solvers do not draw faster; they find the certain sides first.' },
      { type: 'cards', items: [
        { title: 'Clear the zeros', body: 'A 0 has no lines at all. Cross out its four sides and the numbers beside it often fall into place. A 3 right next to a 0 has its other three sides settled at once.' },
        { title: 'Two 3s side by side', body: 'When two 3s share a side, that side and the two outer sides parallel to it always have a line, unless the whole answer is one tiny loop.' },
        { title: 'Two lines to a dot', body: 'If a dot has one line and only one way on, that way is right. If it already has two, every other side there is an ×.' },
        { title: 'Do not close too early', body: 'A line that closes a loop while numbers are still open cannot be right. When you are stuck, this rule removes more sides than you expect.' },
      ], columns: 1 },
    ],
    siteDiff: [
      { type: 'list', items: [
        'PUZZLTHINK’s Slitherlink deals a new board with exactly one answer every time: solo practice, an 11×11 challenge with a ranking, and races for 2–4 friends.',
        'In the exile zone players first had to decode rules written in an unknown script. Here you get them up front.',
      ] },
    ],
    similar: [
      { name: 'Masyu', players: '1', alike: 'Another Nikoli-style puzzle about drawing one loop.', differs: 'White and black stones, not numbers, tell you where the line turns.' },
      { name: 'Nonogram', players: '1', alike: 'You work from number clues, starting with what is certain.', differs: 'You fill cells to make a picture instead of drawing a line.' },
    ],
    sourceNote: 'What could be confirmed is that this was an exile match in episode 8 and that the puzzle is Slitherlink. No reliable record of the time limit or how players were ranked was found, so those are left out, and the rules here are the standard ones for Slitherlink.',
  },
};

export default game;
