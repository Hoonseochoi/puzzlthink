// 개발 이야기: why 안개 슬리더 hides its numbers, and how a board is made that still solves under the fog.
// Numbers: scripts/fog-slither/engine.ts makeBoard, 200 boards per size from fixed seeds 1000…, run 2026-12-15 KST
// (time per board on the build machine). Nothing here is from the live pool, and no board is shown.
import type { DevlogArticle } from './types';

const STATS = [
  // size, level (ko|en), visible at start (median), numbered cells (avg), rounds (median), what-ifs (median, min–max), ms per board
  ['5×5', '입문|Starter', '2', '20.6 / 25', '5', '0 (0–0)', '0.8'],
  ['7×7', '보통|Medium', '4', '35.0 / 49', '17', '4 (1–6)', '33'],
  ['8×8', '보통 · 맵|Medium · maps', '5', '45.6 / 64', '21', '4 (1–6)', '93'],
  ['10×10', '어려움|Hard', '12', '62.5 / 100', '51', '19 (6–43)', '112'],
];
const rows = (loc: 0 | 1) => STATS.map(([size, level, ...rest]) => [size, level.split('|')[loc], ...rest]);

const article: DevlogArticle = {
  slug: 'making-fog-slither',
  category: 'making',
  games: ['fogSlither', 'slitherlink'],
  published: '2026-12-16',
  publishAt: '2026-12-16',
  updated: '2026-12-16',
  ko: {
    meta: {
      title: '안개 슬리더 개발기 — 숫자를 안개에 숨긴 슬리더링크, 안개 아래에서도 풀리는 판 만들기 | 개발 노트',
      description: '슬리더링크의 숫자를 안개에 숨긴 오리지널 퍼즐 안개 슬리더를 만든 과정. 왜 안개를 씌웠는지, 확실한 수만 두는 가상 플레이어로 "안개 아래에서도 끝까지 풀리는 판"을 고르는 방법, 서버가 판을 쥐고 수마다 확인하는 구조, 새벽 호숫가 테마까지.',
      keywords: ['안개 슬리더', '슬리더링크', '퍼즐 생성기', '논리 퍼즐 만들기', '맵 뺏기', '개발 노트', '퍼즐띵크 오리지널'],
    },
    title: '안개 슬리더 개발기',
    lead: '숫자를 숨기면 퍼즐이 탐험이 돼요. 대신 안개 아래에서도 풀려야 해요.',
    intro: [
      '안개 슬리더는 슬리더링크의 숫자 대부분을 안개 속에 숨긴 PUZZLTHINK 오리지널 퍼즐이에요. 변 하나를 선이나 ✕로 확정할 때마다 그 변에 닿은 칸이 드러나요. 규칙은 한 줄 늘었을 뿐인데, 푸는 느낌은 꽤 달라져요.',
      '이 글은 왜 안개를 씌웠는지, 숫자를 숨기고도 **찍지 않고 끝까지 풀리는 판**을 어떻게 고르는지, 그리고 판을 화면에 보내지 않고 게임을 굴리는 구조를 정리한 개발 노트예요.',
    ],
    summary: '왜 숫자를 숨겼나, 확실한 수만 두는 가상 플레이어로 판 고르기, 크기별 판의 숫자, 서버가 판을 쥐는 구조, 새벽 호숫가 테마.',
    sections: [
      {
        id: 'why-fog',
        title: '왜 안개를 씌웠나',
        blocks: [
          { type: 'p', text: '슬리더링크는 시작부터 판 전체가 보여요. 좋은 점이지만, 그 말은 **판을 통째로 옮길 수 있다**는 뜻이기도 해요. 화면을 찍어 풀이기나 AI에 넣으면 정답이 바로 나와요. 기록을 겨루는 순위표에서는 이게 늘 숙제였어요.' },
          { type: 'p', text: '안개 슬리더는 판을 **서버에만** 두기로 했어요. 화면에는 지금까지 걷힌 숫자만 오고, 변을 확정할 때마다 서버가 맞는지 보고 그때 드러날 숫자만 돌려줘요. 처음 화면에 보이는 숫자는 8×8 판 64칸 가운데 다섯 개 안팎이에요. 그것만으로는 판을 정할 수 없으니, 통째로 옮겨 풀 방법이 없어요.' },
          { type: 'p', text: '그리고 숨긴 덕에 생긴 재미가 있어요. 슬리더링크에서는 "가장 쉬운 곳"을 찾지만, 안개 슬리더에서는 **"어디를 걷어야 길이 열릴까"**를 같이 고르게 돼요. 확실한 수가 여러 개일 때 안쪽 변(칸 두 개를 걷어요)과 안개 쪽으로 뻗는 변을 먼저 두는 게 유리하고, ✕도 선만큼 안개를 걷어요.' },
        ],
      },
      {
        id: 'generator',
        title: '안개 아래에서도 풀리는 판',
        lead: '숫자를 숨기면 답이 하나인 것만으로는 부족해요. 보이는 것만으로 다음 수가 늘 있어야 해요.',
        blocks: [
          { type: 'p', text: '보통 슬리더링크 생성기는 "답이 하나뿐인가"만 확인하면 돼요. 안개 슬리더는 그걸로 모자라요. 답이 하나여도, 처음 보이는 숫자로는 확실한 수가 하나도 없으면 찍을 수밖에 없거든요. 그래서 판을 만들 때 **안개 속을 직접 풀어 보는 가상 플레이어**를 돌려요.' },
          { type: 'steps', items: [
            { title: '고리', body: '격자 위에 무작위로 영역을 키워 그 테두리를 정답 고리로 써요.' },
            { title: '숫자와 빈 칸', body: '칸마다 고리가 지나는 변의 수를 적고, 일부는 빈 칸으로 비워요. 판 크기와 난이도마다 숫자가 남는 비율이 달라요.' },
            { title: '가상 플레이어', body: '처음 보이는 칸만 아는 플레이어가 **확실한 수만** 둬요. 점에는 선이 0개나 2개, 숫자는 둘레 선의 수, 고리는 다 그리기 전에 닫히면 안 된다는 규칙만 써요. 수를 둘 때마다 닿은 칸의 숫자를 보여 주고, 더 둘 수가 없을 때까지 반복해요.' },
            { title: '한 수 가정', body: '패턴으로 막히면(보통·어려움) 변 하나를 선이나 ✕로 가정해 보고, 모순이 나면 반대쪽으로 확정해요. 가정은 한 겹까지만 써요.' },
            { title: '처음 보이는 칸 줄이기', body: '가상 플레이어가 끝까지 풀어내는 한, 처음 보이는 칸을 하나씩 안개 속으로 넣어요. 더 넣으면 막히는 지점에서 멈춰요.' },
            { title: '마지막 조건', body: '첫 수가 있는 판(0, 모서리의 3이나 1, 나란한 3 같은 시작점), 처음 보이는 칸이 한쪽에 쏠리지 않은 판, 처음부터 확실한 수가 두 개 이상인 판만 남겨요.' },
          ] },
          { type: 'callout', tone: 'note', title: '순서가 달라도 풀리는 이유', text: '가상 플레이어는 **틀릴 수 없는 추론**만 써요. 그러면 아는 것은 늘기만 하고 줄지 않아요. 사람이 다른 순서로 풀어도, 확실한 수만 둔다면 가상 플레이어가 아는 것을 언젠가 다 알게 되고, 그래서 막히지 않아요. 생성기는 추론 하나하나를 정답과 맞춰 보고, 하나라도 어긋나면 그 판을 버려요.' },
        ],
      },
      {
        id: 'numbers',
        title: '크기별 판의 숫자',
        lead: '생성기로 크기마다 판 200개를 만들어 본 결과예요 (2026-12-15).',
        blocks: [
          { type: 'table', head: ['판', '난이도', '처음 보이는 칸', '숫자가 있는 칸', '가상 플레이어 라운드', '한 수 가정', '판 하나 만드는 시간(ms)'], rows: rows(0), caption: '처음 보이는 칸·라운드는 중앙값, 숫자가 있는 칸은 평균, 한 수 가정은 중앙값(최소–최대).' },
          { type: 'p', text: '난이도는 **한 수 가정을 몇 번 써야 하는지**로 나눴어요. 입문은 가정 없이 패턴만으로, 보통은 몇 번, 어려움은 그보다 훨씬 많이 써야 풀려요. 판은 미리 만들어 서버의 풀에 넣어 두고, 새로운 맵을 펼칠 때마다 아직 아무도 쓰지 않은 판을 하나 꺼내요. 한 번 쓴 판은 다시 나오지 않아요.' },
        ],
      },
      {
        id: 'server',
        title: '판은 서버가 쥐고 있어요',
        blocks: [
          { type: 'list', items: [
            '판을 시작하면 서버가 그 판을 **여덟 방향(돌리기·뒤집기) 가운데 하나**로 바꿔 그 사람 몫으로 저장해요. 같은 맵을 여러 사람이 풀어도 화면은 사람마다 달라요.',
            '변을 확정하면 서버가 맞는지 보고, **그 변에 닿은 칸의 숫자만** 돌려줘요. 틀리면 등불을 하나 끄고, 그 변의 정답을 알려 줘요.',
            '시계도 서버가 재요. 창을 닫아도 멈추지 않아요. 기록은 시간에 실수 1번당 30초, 새벽바람 20초를 더해요.',
            '정답은 연습 판이 끝났을 때만 보내요. 맵은 다른 사람이 계속 도전하니, 맵에서는 실패해도 정답을 보여 주지 않아요.',
            '연필은 서버에 가지 않아요. 기기에만 남아요.',
          ] },
          { type: 'p', text: '수 하나마다 서버를 다녀오니, 화면은 기다리지 않게 만들었어요. 확정한 변은 바로 그려 두고 서버의 답을 받으면 굳히고, 여러 수를 빠르게 두면 묶어서 한 번에 보내요. 틀렸다는 답이 오면 그 뒤에 쌓인 수는 거둬들여요.' },
        ],
      },
      {
        id: 'look',
        title: '새벽 호숫가',
        blocks: [
          { type: 'p', text: '테마는 **새벽 호숫가의 등불지기**예요. 등불지기는 PUZZLTHINK 아이콘처럼 검은 바둑알이고, 등불을 들고 있어요. 고리의 선은 호숫가 둘레길에 건 등불 빛, 목숨 세 개는 등불 세 개, 힌트는 안개를 한 번 걷어 주는 새벽바람이에요.' },
          { type: 'p', text: '안개는 판 위에 얹은 캔버스에 그려요. 칸마다 안개 농도를 두고, 느리게 흐르는 노이즈 무늬를 그 농도만큼만 남겨요. 칸이 드러나면 그 칸의 농도가 천천히 빠져서 안개가 걷히는 것처럼 보여요. 소리는 등불을 걸 때마다 음계를 따라 올라가는 유리 종소리로 만들었어요.' },
          { type: 'p', text: '고리를 닫으면 불빛 하나가 고리를 따라 한 바퀴 돌고, 안개가 걷히고, 고리 안쪽이 밝아지며 하늘이 해 뜨는 색으로 바뀌어요. 밤 화면과 새벽(밝은) 화면은 기기 설정을 따르고, 직접 바꿀 수도 있어요.' },
        ],
      },
    ],
    sources: [
      'scripts/fog-slither/engine.ts — 고리, 숫자, 가상 플레이어(simulate), 판 고르기(makeBoard)',
      'scripts/fog-slither/pool.ts — 서버 풀에 넣을 판 묶음 만들기',
      'supabase/migrations/20271226100000_fog_slither.sql — 판 시작, 수 확인(fog_move), 새벽바람, 기록과 순위',
      'src/components/fogSlither/FogBoard.tsx — 안개 캔버스와 판 그리기',
      '크기별 숫자: makeBoard로 크기마다 200판, 2026-12-15 측정',
    ],
  },
  en: {
    meta: {
      title: 'Making Fog Slither — a slitherlink with its numbers in fog, and boards that still solve under it | Devlog',
      description: 'How Fog Slither, a PUZZLTHINK original that hides slitherlink\'s numbers in fog, was made: why the fog, how a simulated player that only makes sure moves picks boards that solve under the fog, how the server keeps the board and checks every move, and the dawn-lake theme.',
      keywords: ['Fog Slither', 'slitherlink', 'puzzle generator', 'making logic puzzles', 'map challenge', 'devlog', 'PUZZLTHINK original'],
    },
    title: 'Making Fog Slither',
    lead: 'Hide the numbers and a puzzle turns into exploring. But it still has to solve under the fog.',
    intro: [
      'Fog Slither is a PUZZLTHINK original that hides most of a slitherlink\'s numbers in fog. Each time you settle an edge as a line or an ✕, the cells it touches come out. It is one extra rule, and it changes how solving feels quite a lot.',
      'These notes cover why the fog, how we pick boards that **solve to the end without guessing** even with the numbers hidden, and how the game runs without ever sending the board to your screen.',
    ],
    summary: 'Why hide the numbers, picking boards with a simulated sure-move player, numbers by size, the server keeping the board, the dawn-lake theme.',
    sections: [
      {
        id: 'why-fog',
        title: 'Why the fog',
        blocks: [
          { type: 'p', text: 'A slitherlink shows the whole board from the start. That is nice, but it also means **the board can be carried away whole**: snap the screen, feed it to a solver or an AI, and out comes the answer. For a ranked leaderboard that was always a problem.' },
          { type: 'p', text: 'Fog Slither keeps the board **on the server only**. Your screen gets just the numbers uncovered so far, and each time you settle an edge the server checks it and sends back only the numbers it uncovers. At the start an 8×8 board shows around five of its 64 cells. That does not pin the board down, so there is nothing whole to carry away.' },
          { type: 'p', text: 'And hiding things made a new kind of fun. In slitherlink you look for the easiest spot; in Fog Slither you also choose **where to open up next**. With several sure moves it pays to settle inner edges (they uncover two cells) and edges that reach into the fog, and an ✕ lifts as much fog as a line.' },
        ],
      },
      {
        id: 'generator',
        title: 'Boards that solve under the fog',
        lead: 'With the numbers hidden, a unique answer is not enough. There must always be a next move from what you can see.',
        blocks: [
          { type: 'p', text: 'A normal slitherlink generator only has to check that the answer is unique. That is not enough here: a board can have one answer and still offer no sure move from the numbers you start with, which leaves you guessing. So when a board is made we run **a simulated player that solves it under the fog**.' },
          { type: 'steps', items: [
            { title: 'The loop', body: 'Grow a random region on the grid and use its outline as the answer loop.' },
            { title: 'Numbers and blanks', body: 'Write in each cell how many of its sides the loop uses, and leave some cells blank. How many numbers stay depends on the size and the level.' },
            { title: 'The simulated player', body: 'A player who knows only the cells visible at the start makes **sure moves only**: a dot has 0 or 2 lines, a number counts its lines, and the loop may not close before it is complete. Each move uncovers the cells it touches, and this repeats until nothing more can be settled.' },
            { title: 'One what-if', body: 'When patterns run out (medium and hard), it supposes one edge is a line or an ✕, and if that leads to a contradiction it settles the other way. Suppositions go one level deep, no more.' },
            { title: 'Hiding more of the start', body: 'As long as the simulated player still finishes, cells visible at the start go back under the fog one at a time. It stops where one more would leave it stuck.' },
            { title: 'Final checks', body: 'Keep only boards with a first move (a 0, a 3 or 1 in a corner, two 3s side by side), a start that is not bunched on one side, and at least two sure moves from the very beginning.' },
          ] },
          { type: 'callout', tone: 'note', title: 'Why any order works', text: 'The simulated player only uses **deductions that cannot be wrong**, so what it knows only grows. A person solving in a different order, making only sure moves, eventually knows everything it knew, so they never get stuck. The generator also checks every deduction against the answer and throws the board away if a single one disagrees.' },
        ],
      },
      {
        id: 'numbers',
        title: 'The boards in numbers',
        lead: '200 boards per size from the generator (2026-12-15).',
        blocks: [
          { type: 'table', head: ['Board', 'Level', 'Visible at start', 'Cells with a number', 'Simulated rounds', 'What-ifs', 'ms per board'], rows: rows(1), caption: 'Visible at start and rounds: median. Cells with a number: mean. What-ifs: median (min–max).' },
          { type: 'p', text: 'The levels are split by **how many what-ifs a board needs**. Starter boards solve on patterns alone, medium needs a few, and hard needs many more. Boards are made in advance into a pool on the server, and every new map takes one nobody has used yet. A board is never handed out twice.' },
        ],
      },
      {
        id: 'server',
        title: 'The server keeps the board',
        blocks: [
          { type: 'list', items: [
            'When you start a board the server turns it into **one of eight orientations (rotations and mirrors)** and stores that copy as yours. Many players try the same map, but everyone\'s screen differs.',
            'When you settle an edge the server checks it and sends back **only the numbers of the cells it touches**. A wrong one puts out a lamp and tells you that edge\'s answer.',
            'The server keeps the clock as well, and closing the window does not stop it. A score is the time plus 30 s a miss and 20 s for the Dawn Wind.',
            'The answer is sent only when a practice board ends. Others keep trying a map, so a map never shows its answer, even after a loss.',
            'The Pencil never goes to the server. It stays on your device.',
          ] },
          { type: 'p', text: 'With a trip to the server for every move, the screen is built not to wait. A settled edge is drawn at once and firmed up when the server answers, and quick moves are sent together in one batch. If an answer comes back wrong, the moves queued after it are taken back.' },
        ],
      },
      {
        id: 'look',
        title: 'A lake at dawn',
        blocks: [
          { type: 'p', text: 'The theme is **the lamp keeper of a lake at dawn**. The keeper is a black go stone, like the other PUZZLTHINK icons, carrying a lamp. The loop\'s lines are lamplight along the shore path, the three lives are three lamps, and the hint is a dawn wind that clears the fog once.' },
          { type: 'p', text: 'The fog is painted on a canvas over the board. Every cell has a fog density, and a slowly drifting noise pattern is kept only as thick as that density. When a cell is uncovered its density drains away, so the fog seems to lift. Each lamp you hang rings a glass bell, one step up a scale.' },
          { type: 'p', text: 'When the loop closes, a light runs once around it, the fog lifts, the inside glows and the sky turns to sunrise. The night and dawn (light) looks follow your device and can be switched by hand.' },
        ],
      },
    ],
    sources: [
      'scripts/fog-slither/engine.ts — the loop, numbers, the simulated player (simulate) and board picking (makeBoard)',
      'scripts/fog-slither/pool.ts — making batches of boards for the server pool',
      'supabase/migrations/20271226100000_fog_slither.sql — starting a board, checking moves (fog_move), the Dawn Wind, scores and ranking',
      'src/components/fogSlither/FogBoard.tsx — the fog canvas and board drawing',
      'Numbers by size: 200 boards per size with makeBoard, measured 2026-12-15',
    ],
  },
};

export default article;
