// 개발 이야기: 육각 슬리더링크 (12/12). The engine works on cell colours instead of lines, which is sound on a hex board
// because three cells meet at every corner; the board is laid out in axial coordinates and drawn as SVG, and taps and
// drags are matched to the nearest side or corner. Numbers: scripts/hexslither/check.ts 50, run 2026-12-17 KST.
// The figure's colouring is drawn from the engine's own geometry and edgesOf. Scheduled: goes live 2026-12-20 KST.
import type { DevlogArticle } from './types';
import { CodeFigure, HexColourFigure, TryLinks } from '@/components/devlog/NewGameFigures';

type Loc = 'ko' | 'en';

/** A ⬡3 colouring (cell indices of geometry(3)): connected, no holes, so its outline is one loop. */
const INSIDE = [4, 5, 8, 9, 13];

const AXIAL_CODE = `for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) {
  if (Math.abs(q + r) > R) continue;
  cells.push({ q, r, x: SQ3 * (q + r / 2), y: 1.5 * r });
}`;

// check.ts 50 (2026-12-17): size, cells / sides, clues (mean), what-ifs (mean), ms per board (median)
const CHECK = [
  ['⬡4', '37 / 132', '15.8', '0.0', '1'],
  ['⬡5', '61 / 210', '25.3', '0.0', '2'],
  ['⬡6', '91 / 306', '36.7', '2.0', '17'],
];

const colours = (loc: Loc) => (
  <HexColourFigure size={3} inside={INSIDE}
    label={loc === 'ko' ? '⬡3 판에서 안쪽 칸 다섯 개를 칠하면, 안팎이 갈리는 변이 고리가 되고 칸마다 고리 변의 수가 숫자가 돼요' : 'On a ⬡3 board, five shaded inside cells: the sides between inside and outside form the loop, and each number counts its loop sides'} />
);
const tryIt = (loc: Loc) => (
  <TryLinks links={[
    { href: '/hex-slitherlink', label: loc === 'ko' ? '육각 슬리더링크 풀기' : 'Play Hex Slitherlink', color: '#9ad8ff' },
    { href: '/slitherlink', label: loc === 'ko' ? '슬리더링크' : 'Slitherlink', color: '#ffd24a' },
  ]} />
);

const article: DevlogArticle = {
  slug: 'making-hex-slitherlink',
  category: 'making',
  games: ['hexslither', 'slitherlink'],
  published: '2026-12-20',
  publishAt: '2026-12-20',
  updated: '2026-12-20',
  ko: {
    meta: {
      title: '육각 슬리더링크 개발기 — 선 대신 칸을 칠하는 풀이기, 육각 격자 그리기와 터치 입력 | 개발 노트',
      description: '12월 12일에 연 크리스마스 퍼즐 육각 슬리더링크를 만든 과정. 꼭짓점마다 칸 세 개가 만나는 육각 격자에서는 선 대신 칸의 안팎을 칠하면 된다는 발견, 축 좌표로 판 그리기, 가까운 변과 꼭짓점을 찾는 터치 입력, 판 50개 검산까지.',
      keywords: ['육각 슬리더링크', '슬리더링크', '육각 격자', '퍼즐 생성기', '논리 퍼즐 만들기', '크리스마스 퍼즐', '개발 노트'],
    },
    title: '육각 슬리더링크를 만든 이야기',
    lead: '네모 칸에서 육각 칸으로 바꾸니, 풀이기가 오히려 단순해졌어요.',
    intro: [
      '육각 슬리더링크는 육각형 칸으로 된 큰 육각형 판 위에 닫힌 고리 하나를 그리는 퍼즐이에요. 숫자는 그 칸의 여섯 변 가운데 몇 개를 고리가 지나는지 알려 줘요. 12월 12일 밤에 크리스마스판 논리 퍼즐로 열렸고, 처음부터 맵 뺏기 챌린지와 연습(⬡4 · ⬡5 · ⬡6), 친구 대결, 그림 공략이 함께 들어갔어요.',
      '슬리더링크를 육각으로 옮기는 일은 생각보다 많은 걸 바꿨어요. 이 글은 **선이 아니라 칸을 칠하는 풀이기**, 육각 격자를 좌표로 다루고 그리는 방법, 손가락으로 변을 고르는 입력, 그리고 판을 검산한 숫자를 정리한 개발 노트예요.',
    ],
    summary: '꼭짓점마다 칸 세 개 → 칸을 안팎으로 칠하면 고리가 저절로. 축 좌표, SVG 판, 가장 가까운 변을 찾는 탭과 꼭짓점을 잇는 끌기, ⬡6 판 50개 검산.',
    sections: [
      {
        id: 'colours',
        title: '선 대신 칸을 칠해요',
        lead: '고리 안쪽 칸과 바깥쪽 칸을 정하면, 고리는 그 경계예요.',
        blocks: [
          { type: 'p', text: '닫힌 고리는 판을 **안쪽과 바깥쪽**으로 나눠요. 거꾸로, 칸마다 안인지 밖인지 정하면 고리는 안쪽 칸과 바깥쪽 칸 사이의 변들이에요. 판 테두리 바깥은 바깥쪽으로 쳐요. 그러면 숫자는 "이웃 여섯 칸(테두리 포함) 가운데 나와 색이 다른 칸의 수"가 돼요.' },
          { type: 'figure', node: colours('ko'), caption: '가장 작은 ⬡3 판(19칸)에서 칸 다섯 개를 안쪽으로 칠한 예. 굵은 선이 안팎의 경계, 곧 고리예요. 숫자는 이 그림에서 저절로 나온 값이에요.' },
          { type: 'p', text: '이 바꿔 보기가 육각에서 특히 잘 맞는 이유가 있어요. **육각 격자의 안쪽 꼭짓점에는 칸이 꼭 세 개 만나요.** 세 칸의 색을 아무렇게나 정해도, 색이 다른 쌍은 0개(셋 다 같음)나 2개(하나만 다름)밖에 안 나와요. 1개나 3개는 불가능해요. 그래서 꼭짓점에 선이 0개나 2개라는 슬리더링크의 기본 조건이 **어떻게 칠해도 저절로** 지켜져요.' },
          { type: 'p', text: '네모 칸에서는 그렇지 않아요. 꼭짓점에 칸 네 개가 만나니, 대각선으로 엇갈려 칠하면(안·밖·안·밖) 한 꼭짓점에 선이 네 개 생겨요. 그걸 따로 막는 규칙이 필요해요. 육각에서는 남는 조건이 둘뿐이에요.' },
          { type: 'list', items: [
            '**안쪽 칸들이 모두 이어져 있어야 해요.** 아니면 고리가 둘 이상이에요.',
            '**바깥쪽 칸들(테두리 포함)도 모두 이어져 있어야 해요.** 아니면 안쪽에 구멍이 생겨 고리가 둘이 돼요.',
          ] },
          { type: 'p', text: '그래서 육각 슬리더링크의 풀이기는 변 306개(⬡6)를 다루는 대신 **칸 91개를 두 색으로 칠하는 문제**를 풀어요. 숫자 규칙(0과 6, 숫자만큼 다른 색, 테두리 칸), 그리고 "이 칸이 없으면 안쪽이 둘로 끊긴다"를 찾는 연결 규칙을 써요. 연결 규칙은 그래프의 단절점(끊으면 그래프가 갈라지는 점)을 한 번에 찾는 방법으로, 두 색에 대해 같이 돌려요.' },
        ],
      },
      {
        id: 'grid',
        title: '육각 격자를 좌표로',
        blocks: [
          { type: 'p', text: '육각 칸에는 행과 열이 깔끔하게 없어요. 그래서 **축 좌표**(q, r)를 써요. 한 변에 칸이 s개인 큰 육각형은 |q|, |r|, |q+r|이 모두 s−1 이하인 칸들이에요. ⬡4는 37칸, ⬡5는 61칸, ⬡6은 91칸이에요.' },
          { type: 'figure', node: <CodeFigure file="src/lib/hexslither.ts" code={AXIAL_CODE} />, wide: true, caption: 'R = s − 1. 칸의 중심은 x = √3·(q + r/2), y = 1.5·r. 꼭짓점이 위로 향한 육각형이에요.' },
          { type: 'p', text: '칸마다 중심에서 여섯 꼭짓점을 계산하면, 이웃한 칸끼리 같은 꼭짓점을 여러 번 만들게 돼요. 그래서 꼭짓점 좌표를 1/1000 단위로 반올림한 값을 열쇠로 써서 하나로 합치고, 변도 양 끝 꼭짓점 번호로 합쳐요. 변마다 양쪽 칸이 기록되고(테두리 변은 한쪽이 비어요), 칸마다 여섯 변과 그 건너편 칸, 꼭짓점마다 닿는 변(2개나 3개)을 미리 표로 만들어 둬요. 풀이기·판 그리기·입력이 모두 이 표 하나를 같이 써요.' },
          { type: 'p', text: '판은 SVG로 그려요. 좌표가 판 단위 그대로라 화면 크기와 상관없이 선명하고, 판의 테두리 상자에 여백을 조금 둔 viewBox 하나로 휴대폰과 데스크톱에 다 맞춰요. 여백은 휴대폰에서 판이 최대한 크게 보이도록 좁게 잡았어요.' },
        ],
      },
      {
        id: 'input',
        title: '손가락으로 변 고르기',
        blocks: [
          { type: 'p', text: '네모 슬리더링크는 탭한 위치가 어느 칸의 어느 쪽인지 나눗셈 몇 번이면 알 수 있어요. 육각 판에서는 변이 세 방향으로 기울어 있어서 그렇게 안 돼요. 그래서 탭한 점을 판 좌표로 바꾼 뒤(화면 변환 행렬의 역행렬), **모든 변까지의 거리**를 재서 가장 가까운 변을 골라요. 변 306개라도 한 번 탭에 순식간이에요. 어느 변에서도 멀리 떨어진 탭, 누른 채 조금 움직인 탭은 무시해요.' },
          { type: 'list', items: [
            '**펜 탭**: 빈 변 ↔ 선. ✕가 있던 변은 지워져요.',
            '**펜 끌기**: 손가락이 꼭짓점 근처를 지날 때마다 직전 꼭짓점과 잇는 변을 찾아 선을 그어요. 꼭짓점과 꼭짓점 사이만 잇기 때문에, 비스듬히 끌어도 엉뚱한 변이 칠해지지 않아요. 선 위에서 시작하면 지우는 끌기가 돼요. ✕는 끌기로 덮어쓰지 않아요.',
            '**지우개**는 변을 비우고, ✕는 **마커**로만 켜고 꺼요. 전체 지우기는 두 번 눌러야 해요. 이 도구들은 출시 18분 뒤에 슬리더링크와 같은 방식으로 맞춰 넣었어요.',
            '탭이든 끌기든 한 번이 되돌리기 한 번이에요.',
          ] },
          { type: 'p', text: '틀린 곳은 바로 보여요. 선이 세 개 닿은 꼭짓점은 빨간 점이 되고, 숫자보다 선이 많은 칸은 숫자가 빨개지며 점선 고리가 둘러요. 숫자를 다 채운 칸은 흐려지는데(크리스마스판에서는 작은 금별이 붙어요), 0은 여섯 변이 모두 ✕일 때만 흐려지게 했어요. 아무것도 안 한 판에서 0이 미리 "다 됐다"고 보이면 안 되니까요.' },
        ],
      },
      {
        id: 'boards',
        title: '판 만들기와 검산',
        blocks: [
          { type: 'p', text: '생성기는 다른 논리 퍼즐과 같은 틀이에요. 구멍 없이 이어진 안쪽 영역을 무작위로 키워 고리를 정하고, 모든 칸에 숫자를 적은 뒤, 풀이기가 그 크기의 규칙 안에서 끝까지 푸는 동안 숫자를 하나씩 지워요. 크기마다 요구하는 것이 달라요. ⬡4는 숫자 규칙만으로, ⬡5는 연결 규칙이 적어도 한 번 필요하게, ⬡6(챌린지)은 연결 규칙 두 번 이상과 **"만약에" 한 번 이상**이 필요한 판만 남겨요. 큰 판이 그냥 큰 판에 그치지 않게요.' },
          { type: 'table', head: ['판', '칸 / 변', '숫자', '만약에', 'ms'], rows: CHECK, caption: '`scripts/hexslither/check.ts`, 크기마다 50판, 2026-12-17. 숫자·만약에는 평균, ms는 판 하나 만드는 시간의 중앙값.' },
          { type: 'list', items: [
            '**완전 검사.** ⬡2와 ⬡3에서 칸을 안팎으로 칠하는 모든 경우를 만들고, 칠하기와는 상관없이 변만 보는 검사(꼭짓점마다 선 0개나 2개, 하나로 이어진 고리)로 고리인지 따로 판정해요. 무작위 숫자 판 420개에서 답의 개수가 모두 풀이기와 같았어요.',
            '**생성된 판.** 같은 시드면 같은 판, 탐색으로 고리가 정확히 하나, 풀이기가 크기 규칙 안에서 끝까지 풀어요.',
            '**수 기록 재생.** 선, ✕, 잘못 그었다 지운 선, 끌기가 섞인 기록을 서버와 같은 방식으로 재생하면 정답에 닿고, 마지막 선 하나 전에는 정답이 아니어야 해요. 50개 기록 모두 통과했어요.',
          ] },
        ],
      },
      {
        id: 'xmas',
        title: '크리스마스판',
        blocks: [
          { type: 'p', text: '12월 31일까지는 크리스마스 모습이 기본이에요. 칸은 종이와 민트색, 테두리는 솔잎색, 판의 여섯 모서리에는 눈송이가 붙어요. 고리를 닫으면 **고리를 따라 걷는 순서대로** 전구가 하나씩 켜져요. 그래서 고리 변을 걷는 순서를 따로 계산해 둬요. 모습만 바뀌고, 판이 평소보다 답을 더 알려 주는 일은 없어요. 원하면 꺼서 평소의 얼음색 판으로 풀 수 있어요.' },
        ],
      },
      {
        id: 'try',
        title: '직접 해 보기',
        blocks: [
          { type: 'p', text: '처음이라면 ⬡4 연습부터 해 보세요. 숫자 규칙만으로 풀려요. 막히면 선 대신 칸을 생각해 보세요. "이 칸은 고리 안쪽일까 바깥쪽일까?"를 칠해 나가면, 이 글의 풀이기와 같은 길로 풀 수 있어요.' },
          { type: 'figure', node: tryIt('ko'), wide: true },
        ],
      },
    ],
    sources: [
      '`src/lib/hexslither.ts` — 축 좌표 격자(geometry), 칠하기와 고리(edgesOf), 연결 규칙(reachForced), 풀이기(solveSteps), 생성기(generate, LADDER)',
      '`src/components/logic/HexSlitherBoard.tsx` — SVG 판, 가까운 변·꼭짓점 찾기(nearEdge, nearVert), 도구',
      '`scripts/hexslither/check.ts` — 크기마다 50판, 2026-12-17 실행',
      '`src/lib/xmasTheme.ts` — 크리스마스 모습과 기간',
      '커밋 e3a77dab (12/12 21:51 육각 슬리더링크), dde15fc9 (22:09 펜·지우개·마커와 두 번 눌러 전체 지우기)',
    ],
  },
  en: {
    meta: {
      title: 'Making Hex Slitherlink — a solver that colours cells instead of lines, a hex grid on screen, and touch input | Devlog',
      description: 'How Hex Slitherlink, the Christmas logic puzzle that opened on 12 December, was built: why colouring cells in or out is enough on a hex grid where three cells meet at every corner, axial coordinates, touch input that finds the nearest side or corner, and checks on 50 boards per size.',
      keywords: ['Hex Slitherlink', 'slitherlink', 'hexagonal grid', 'puzzle generator', 'making logic puzzles', 'Christmas puzzle', 'devlog'],
    },
    title: 'Making Hex Slitherlink',
    lead: 'Going from squares to hexagons made the solver simpler, not harder.',
    intro: [
      'In Hex Slitherlink you draw one closed loop on a big hexagon made of hexagonal cells. A number tells how many of its cell\'s six sides the loop uses. It opened on the night of 12 December as the Christmas logic puzzle, with a map challenge, practice on ⬡4 · ⬡5 · ⬡6, friend matches and an illustrated guide from day one.',
      'Moving slitherlink onto hexagons changed more than expected. These notes cover **a solver that colours cells instead of lines**, handling and drawing a hex grid with coordinates, picking a side with a finger, and the numbers from checking the boards.',
    ],
    summary: 'Three cells at every corner → colour cells in or out and the loop takes care of itself. Axial coordinates, an SVG board, taps to the nearest side and drags from corner to corner, 50 boards per size checked.',
    sections: [
      {
        id: 'colours',
        title: 'Colour cells, not lines',
        lead: 'Decide which cells are inside the loop and which are outside; the loop is the border between them.',
        blocks: [
          { type: 'p', text: 'A closed loop splits the board into **inside and outside**. Turn that around: decide for every cell whether it is in or out, and the loop is the set of sides between an inside cell and an outside one. Beyond the rim counts as outside. A number then becomes "how many of my six neighbours (the rim included) have the other colour".' },
          { type: 'figure', node: colours('en'), caption: 'The smallest ⬡3 board (19 cells) with five cells shaded as inside. The thick line is the border between in and out: the loop. The numbers follow from the picture.' },
          { type: 'p', text: 'There is a reason this fits hexagons so well. **At every inner corner of a hex grid exactly three cells meet.** Colour those three any way you like and the number of differently coloured pairs is 0 (all the same) or 2 (one differs), never 1 or 3. So slitherlink\'s basic condition, 0 or 2 lines at every dot, holds **for any colouring at all**.' },
          { type: 'p', text: 'Squares are different: four cells meet at a corner, and a diagonal checkerboard (in, out, in, out) puts four lines on one dot, which needs a rule of its own. On hexagons only two conditions are left.' },
          { type: 'list', items: [
            '**The inside cells must all be connected**, or there is more than one loop.',
            '**The outside cells (with the rim) must all be connected**, or the inside has a hole and again there are two loops.',
          ] },
          { type: 'p', text: 'So instead of handling 306 sides (⬡6), the solver solves **a two-colour problem on 91 cells**. It uses the number rules (0s and 6s, a number\'s count of other colours, cells on the rim) and a connection rule that finds "without this cell the inside splits in two". The connection rule finds the graph\'s cut vertices (the points whose removal splits it) in one pass, run for both colours.' },
        ],
      },
      {
        id: 'grid',
        title: 'A hex grid in coordinates',
        blocks: [
          { type: 'p', text: 'Hexagonal cells have no tidy rows and columns, so we use **axial coordinates** (q, r). A big hexagon with s cells per side is the cells with |q|, |r| and |q+r| all at most s−1: 37 cells for ⬡4, 61 for ⬡5, 91 for ⬡6.' },
          { type: 'figure', node: <CodeFigure file="src/lib/hexslither.ts" code={AXIAL_CODE} />, wide: true, caption: 'R = s − 1. A cell\'s centre is x = √3·(q + r/2), y = 1.5·r, for pointy-top hexagons.' },
          { type: 'p', text: 'Computing six corners from each cell\'s centre creates the same corner several times over for neighbouring cells. So corners are merged by their coordinates rounded to a thousandth, and sides by their two corner numbers. Each side records its two cells (a rim side has one), and tables are built once for each cell\'s six sides and the cells across them, and for the sides at each corner (2 or 3). The solver, the drawing and the input all share these tables.' },
          { type: 'p', text: 'The board is SVG. Coordinates stay in board units, so it is sharp at any size, and one viewBox with a little margin round the bounding box fits phones and desktops alike. The margin is kept tight so the board shows as big as it can on a phone.' },
        ],
      },
      {
        id: 'input',
        title: 'Picking a side with a finger',
        blocks: [
          { type: 'p', text: 'On a square slitherlink a couple of divisions tell you which side of which cell a tap is on. Hex sides lean three ways, so that does not work. Instead the tap is turned into board coordinates (the inverse of the screen transform) and **the distance to every side** is measured; the nearest wins. Even 306 sides take no time for one tap. A tap far from every side, or one that slid a little while pressed, is ignored.' },
          { type: 'list', items: [
            '**Pen tap**: empty ↔ line. A side with an ✕ is cleared.',
            '**Pen drag**: each time the finger passes near a corner, the side joining it to the previous corner gets a line. Joining corner to corner means a slanted drag never paints the wrong side. A drag that starts on a line erases instead. Drags never overwrite an ✕.',
            'The **eraser** clears a side, and only the **marker** toggles ✕. Clear-all takes two taps. These tools arrived 18 minutes after launch, matched to slitherlink\'s.',
            'One tap or one drag is one undo step.',
          ] },
          { type: 'p', text: 'Mistakes show at once: a dot with three lines turns into a red dot, and a number with more lines than it says turns red inside a dashed ring. A number that is met fades (in the Christmas look it gets a small gold star); a 0 fades only once all six of its sides are ✕, so a fresh board does not look half done.' },
        ],
      },
      {
        id: 'boards',
        title: 'Making and checking boards',
        blocks: [
          { type: 'p', text: 'The generator follows the other logic puzzles: grow a random inside region with no holes to fix the loop, write every number, then take numbers away while the solver still finishes within the size\'s rules. Each size asks for something different: ⬡4 solves on the number rules, ⬡5 needs the connection rule at least once, and ⬡6 (the challenge) keeps only boards that need the connection rule twice or more and **at least one what-if**, so a big board is more than just big.' },
          { type: 'table', head: ['Board', 'Cells / sides', 'Numbers', 'What-ifs', 'ms'], rows: CHECK, caption: '`scripts/hexslither/check.ts`, 50 boards per size, 2026-12-17. Numbers and what-ifs: mean. ms: median time to make one board.' },
          { type: 'list', items: [
            '**Exhaustive check.** On ⬡2 and ⬡3 every in/out colouring is built, and a separate check that looks only at sides (0 or 2 lines at each dot, one connected loop) decides which are loops. On 420 random clue boards the answer counts matched the solver every time.',
            '**Generated boards.** Same seed, same board; exactly one loop by search; the solver finishes within the size\'s rules.',
            '**Move-log replay.** A log mixing lines, ✕s, a wrong line erased and a drag, replayed the server\'s way, reaches the answer, and the board one line before the end does not. All 50 logs passed.',
          ] },
        ],
      },
      {
        id: 'xmas',
        title: 'The Christmas edition',
        blocks: [
          { type: 'p', text: 'Until 31 December the Christmas look is on by default: paper and mint cells, a pine frame and snowflakes on the six corners of the board. When the loop closes, the garland lights come on one by one **in the order you would walk the loop**, which is why that order is worked out separately. It is looks only; the board never tells you more than its everyday look. You can switch it off and solve on the usual icy board.' },
        ],
      },
      {
        id: 'try',
        title: 'Try it',
        blocks: [
          { type: 'p', text: 'New to it? Start with ⬡4 practice; it solves on the number rules. When you are stuck, think in cells instead of lines: colour in "is this cell inside or outside the loop?" and you are solving the same way as the solver in these notes.' },
          { type: 'figure', node: tryIt('en'), wide: true },
        ],
      },
    ],
    sources: [
      '`src/lib/hexslither.ts` — the axial grid (geometry), colours to loop (edgesOf), the connection rule (reachForced), the solver (solveSteps), the generator (generate, LADDER)',
      '`src/components/logic/HexSlitherBoard.tsx` — the SVG board, nearest side and corner (nearEdge, nearVert), the tools',
      '`scripts/hexslither/check.ts` — 50 boards per size, run 2026-12-17',
      '`src/lib/xmasTheme.ts` — the Christmas look and its season',
      'Commits e3a77dab (12/12 21:51 Hex Slitherlink), dde15fc9 (22:09 pen, eraser, marker and two-tap clear)',
    ],
  },
};

export default article;
