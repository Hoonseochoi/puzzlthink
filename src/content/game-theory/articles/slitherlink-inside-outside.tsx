// 퍼즐의 게임이론: 육각 슬리더링크와 안개 슬리더 — the loop as an inside/outside colouring (Jordan curve), why the hex
// board makes branches impossible, and what fog changes. Every number comes from scripts/game-theory/loop-parity.ts via
// ../data/loop-parity.ts (hex boards from src/lib/hexslither.ts; fog boards are fresh ones from
// scripts/fog-slither/engine.ts with our own seeds, never the secret pool; no player data). Example boards are drawn by hand.
import type { GTArticle } from '../types';
import { GroupedBars } from '@/components/game-theory/GTSolvedCharts';
import { HexFigure, LoopFigure, type LoopSeg } from '@/components/game-theory/GTPuzzleBoards';
import { LOOP_GT } from '../data/loop-parity';

type Loc = 'ko' | 'en';
const [X4, X5, X6] = LOOP_GT.hex;
const [F5, F7, F8, F10] = LOOP_GT.fog;
const pct = (v: number) => `${Math.round(v * 100)}%`;

// Hex example (side 3, 19 cells): inside = the centre and three neighbours; every clue = differently coloured neighbours.
const HEX_IN = new Set([4, 9, 10, 14]);
const HEX_COLORS = Array.from({ length: 19 }, (_, i) => (HEX_IN.has(i) ? 1 : 2));
const HEX_CLUES = [1, 1, 0, 1, 5, 3, 1, 0, 2, 3, 4, 1, 0, 2, 4, 2, 0, 1, 1];

// Fog example (3×4): only the corner 0 is in sight; its four ✕ lift the fog off the two cells that share a side with it.
const FOG_FULL = [0, 1, 1, 0, 1, 2, 2, 1, 1, 2, 2, 1];
const fogStart = FOG_FULL.map((k, i) => (i === 0 ? k : 'fog' as const));
const fogAfter = FOG_FULL.map((k, i) => ([0, 1, 4].includes(i) ? k : 'fog' as const));
const zeroX: LoopSeg[] = [{ h: [0, 0], s: 'newx' }, { h: [1, 0], s: 'newx' }, { v: [0, 0], s: 'newx' }, { v: [0, 1], s: 'newx' }];

const fogChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? '판 하나를 푸는 데 드는 "두고 걷기" 바퀴 수' : 'Rounds of "settle, then lift the fog" per board'}
    series={[
      { label: loc === 'ko' ? '안개 없이 (모든 숫자 공개)' : 'No fog (every number shown)', color: '#9aa4b8' },
      { label: loc === 'ko' ? '안개 슬리더' : 'Fog Slither', color: '#c98500' },
    ]}
    rows={[F5, F7, F8, F10].map((f) => ({ label: `${f.n}×${f.n}`, values: [f.noFog.roundsMean, f.roundsMean] }))}
    unit=""
    digits={1}
    note={loc === 'ko' ? `크기마다 ${F5.boards}판. 한 바퀴 = 확실한 변을 모두 둔 뒤 새로 보인 숫자나 한 번의 가정으로 다시 이어 간 것. 안개가 없으면 가정할 때만 바퀴가 늘어요.` : `${F5.boards} boards per size. One round = after settling every forced side, carrying on thanks to newly revealed numbers or one what-if. Without fog, rounds only come from what-ifs.`}
  />
);
const hexRows = (loc: Loc) => [X4, X5, X6].map((x) => [
  loc === 'ko' ? `한 변 ${x.size} (${x.cells}칸)` : `side ${x.size} (${x.cells} cells)`,
  pct(x.countsOnlyShare), pct(x.ruleShare.reach), pct(x.ruleShare.probe), x.probesMean.toFixed(1),
]);
const fogRows = (loc: Loc) => [F5, F7, F8, F10].map((f) => [
  `${f.n}×${f.n} ${loc === 'ko' ? ({ easy: '입문', normal: '보통', hard: '어려움' } as const)[f.level] : f.level}`,
  pct(f.shownAtStart), pct(f.firstForcedShare), pct(f.blindShare), `${f.whatIfsMean.toFixed(1)} / ${f.noFog.whatIfsMean.toFixed(1)}`,
]);

const article: GTArticle = {
  slug: 'slitherlink-inside-outside',
  category: 'puzzles',
  updated: '2026-12-17',
  games: ['hexslither', 'fogSlither'],
  related: ['hitori-nurikabe-connectivity', 'light-up-np-complete', 'kakuro-sum-partitions', 'kenken-constraint-propagation'],
  ko: {
    meta: {
      title: '고리의 안과 밖 — 육각 슬리더링크의 조르당 곡선, 그리고 안개가 바꾸는 것 | 퍼즐의 게임이론',
      description: `슬리더링크의 고리는 판을 안과 밖으로 나눠요(조르당 곡선 정리). 칸을 안·밖으로 칠하면 육각판에서는 갈림길이 저절로 사라지고 "양쪽이 이어져 있어야 한다"만 남아요. 실제 육각 슬리더링크 판 ${X4.boards * 3}개와, 숫자가 안개에 숨은 안개 슬리더 판 ${F5.boards * 4}개를 풀어 숫자 규칙·연결 규칙·안개가 각각 하는 일을 셌어요.`,
      keywords: ['육각 슬리더링크', '슬리더링크 공략', '안개 슬리더', '조르당 곡선 정리', '슬리더링크 안과 밖', '슬리더링크 색칠', '퍼즐 수학', '퍼즐의 게임이론'],
    },
    title: '고리의 안과 밖',
    lead: '선을 긋는 퍼즐을 칸을 칠하는 퍼즐로 바꾸면 보이는 것들. 그리고 숫자가 숨으면 달라지는 것.',
    intro: [
      '[육각 슬리더링크](/hex-slitherlink)는 육각형 칸으로 된 판의 변을 따라 **닫힌 고리 하나**를 그리는 퍼즐이에요. 칸의 숫자는 그 칸의 여섯 변 중 고리가 지나는 변의 수예요. [안개 슬리더](/fog-slither)는 PUZZLTHINK 오리지널로, 네모 슬리더링크의 숫자 대부분을 안개로 가려 두고 변을 확정할 때마다 그 변에 닿은 칸의 안개를 걷어 줘요.',
      '두 퍼즐 모두 결국 "고리 하나"를 찾는 문제예요. 이 글은 고리가 판을 **안과 밖**으로 나눈다는 오래된 수학 정리에서 출발해, 그 관점이 육각판에서 왜 특히 강한지, 그리고 숫자가 숨으면 풀이가 어떻게 바뀌는지를 실제 판으로 재 봤어요.',
    ],
    summary: '조르당 곡선 정리로 본 슬리더링크: 칸을 안·밖으로 칠하면 육각판에서는 갈림길이 사라지고 연결만 남아요. 안개 슬리더에서 숨은 숫자가 바꾸는 풀이 순서까지.',
    sections: [
      {
        id: 'jordan',
        title: '닫힌 고리는 안과 밖을 만든다',
        blocks: [
          { type: 'p', text: '평면 위에 스스로 엇갈리지 않는 닫힌 곡선을 그리면, 평면은 정확히 두 부분, **안쪽과 바깥쪽**으로 나뉘어요. 너무 당연해 보이지만 1887년 카미유 조르당이 처음 증명을 내놓았고, 엄밀하게 증명하기 까다로운 정리로 유명해요. 이게 **조르당 곡선 정리**예요.' },
          { type: 'p', text: '이 정리에서 바로 나오는 쓸모 있는 사실이 하나 있어요. **어떤 칸에서 판 밖까지 칸을 건너가며 걸어갈 때, 고리를 넘는 횟수가 홀수면 그 칸은 안쪽, 짝수면 바깥쪽이에요.** 고리를 한 번 넘을 때마다 안과 밖이 바뀌니까요.' },
          { type: 'p', text: '그러면 슬리더링크를 이렇게 다시 쓸 수 있어요. 칸마다 "안" 또는 "밖"을 칠한다. 고리는 **색이 다른 두 칸 사이의 변**이다(판 바깥은 밖으로 친다). 숫자는 **그 칸과 색이 다른 이웃의 수**다. 선을 그리는 퍼즐이 칸을 칠하는 퍼즐로 바뀌었어요. PUZZLTHINK 육각 슬리더링크의 엔진도 실제로 이렇게 풀어요.' },
          { type: 'figure', node: <HexFigure size={3} clues={HEX_CLUES} colors={HEX_COLORS} loop label="한 변 3짜리 육각판: 노란 안쪽 칸 넷과 파란 고리, 모든 숫자" max={280} />, caption: '노란 칸이 안, 회색 칸이 밖이에요. 고리(파란 선)는 색이 다른 칸 사이의 변을 모은 것이고, 숫자는 색이 다른 이웃의 수예요. 판 바깥도 "밖"이라 테두리 칸의 바깥 변도 셈에 들어가요.' },
        ],
      },
      {
        id: 'hex-corners',
        title: '육각판의 선물: 세 칸만 만나는 꼭짓점',
        blocks: [
          { type: 'p', text: `네모 슬리더링크에서는 점 하나에 칸 넷이 모여요. 그 넷을 체스판처럼 엇갈려 칠하면(안·밖·안·밖) 그 점에 선이 넷 모이는 **갈림길**이 생겨요. 그래서 칠하기로 풀려면 "엇갈린 2×2는 안 된다"는 규칙을 따로 붙여야 해요. 육각판에서는 판 안쪽 꼭짓점마다 칸이 **셋**만 모여요(한 변 6짜리 판: 꼭짓점 ${X6.corners}개 중 ${X6.corners3}개). 세 칸을 어떻게 칠해도 색이 다른 쌍은 0개 아니면 2개예요. 즉 **어떤 칠하기든 모든 꼭짓점에 선이 0개나 2개**예요. 갈림길이 원천적으로 불가능해요.` },
          { type: 'p', text: '그럼 남는 조건은 하나예요. 선이 **고리 하나**여야 하니, 안쪽 칸들이 한 덩어리이고 바깥쪽 칸들(판 밖과 함께)도 한 덩어리여야 해요. 안쪽이 둘로 나뉘면 고리가 둘이고, 바깥이 안에 갇히면 고리 안에 구멍이 생기니까요. 이건 「[히토리와 누리카베, 연결 규칙 하나의 무게](/game-theory/hitori-nurikabe-connectivity)」의 그 연결 규칙과 같은 모양이에요.' },
          { type: 'callout', tone: 'note', title: '고리 길이는 언제나 짝수', text: `육각 격자의 꼭짓점은 두 무리로 나뉘고, 변은 늘 서로 다른 무리를 이어요(이분 그래프). 그래서 어떤 고리든 변의 수가 짝수예요. 실제로 생성한 판 ${X4.boards * 3}개의 고리도 모두 짝수였어요(한 변 6짜리 판 평균 ${X6.loopMean.toFixed(0)}변). 숫자의 합을 셀 때 쓸 수 있는 홀짝 검사예요.` },
          { type: 'p', text: `칠하기 관점은 숫자의 분포도 설명해요. 6은 "그 칸만 안이고 이웃이 모두 밖", 즉 고리가 육각형 하나뿐이라는 뜻이라 실제 판에는 나오지 않아요(${X6.boards}판에서 0번). 0은 "이웃이 모두 나와 같은 색"이라 드물어요(숫자의 ${pct(X6.clueHist[0])}).` },
        ],
      },
      {
        id: 'hex-measured',
        title: '숫자 규칙이 멈추는 곳에서 연결이 움직인다',
        blocks: [
          { type: 'p', text: `PUZZLTHINK 육각 슬리더링크 생성기로 크기마다 ${X4.boards}판을 만들고, 게임의 풀이기가 칸 색을 정한 순서를 따라가 봤어요. 이 풀이기는 숫자 규칙(색이 다른 이웃의 수)만으로 갈 수 있는 데까지 먼저 가고, 거기서 멈추면 연결 규칙을 써요.` },
          { type: 'table', caption: '육각 슬리더링크: 숫자 규칙만으로 정해지는 칸, 그리고 그다음', head: ['크기', '숫자 규칙만', '연결 규칙이 정한 칸', '가정이 정한 칸', '판당 가정'], rows: hexRows('ko') },
          { type: 'p', text: `작은 판은 숫자 규칙만으로 칸의 ${pct(X4.countsOnlyShare)}가 정해지지만, 한 변 6짜리 판은 ${pct(X6.countsOnlyShare)}에서 멈춰요. 연결 규칙이 직접 정하는 칸은 ${pct(X6.ruleShare.reach)} 남짓인데, 그 몇 칸이 막힌 곳을 열어 주면 숫자 규칙이 다시 연달아 돌아요. 히토리·누리카베와 똑같은 패턴이에요.` },
        ],
      },
      {
        id: 'fog',
        title: '안개 슬리더: 숫자가 숨으면',
        blocks: [
          { type: 'p', text: '안개 슬리더에서는 처음에 숫자 대부분이 보이지 않아요. 변 하나를 선이나 ✕로 확정하면 그 변에 닿은 칸(안쪽 변이면 둘, 테두리 변이면 하나)의 숫자가 드러나요. 숫자를 알아야 변을 정하고, 변을 정해야 숫자를 알게 되는 구조예요.' },
          { type: 'figure', node: <LoopFigure rows={3} cols={4} cells={fogStart} segs={[]} label="안개 슬리더: 구석의 0 하나만 보이는 시작" max={240} />, caption: '시작. 구석의 0 하나만 보여요.' },
          { type: 'figure', node: <LoopFigure rows={3} cols={4} cells={fogAfter} segs={zeroX} reveal={[1, 4]} label="0의 네 변에 ✕를 두자 이웃 두 칸의 안개가 걷힘" max={240} />, caption: '0의 네 변에 ✕를 두면 안쪽 변 둘이 닿은 이웃 두 칸(금테)이 드러나요. 테두리 변 둘은 아무것도 열지 않았어요. 같은 확신이라면 안쪽 변이 정보가 두 배예요.' },
          { type: 'p', text: `실제로 얼마나 숨어 있을까요. 안개 슬리더와 같은 생성기로 크기마다 ${F5.boards}판을 새로 만들어 봤어요(게임의 판 묶음과는 다른, 이 글만의 시드예요). 새로운 맵과 같은 8×8 보통 판에서 시작할 때 보이는 숫자는 숫자 칸의 ${pct(F8.shownAtStart)} 안팎이고, 그 숫자만으로 바로 확정할 수 있는 변은 ${pct(F8.firstForcedShare)}뿐이에요.` },
          { type: 'table', caption: '안개 슬리더: 숨은 정보의 양', head: ['판', '처음 보이는 숫자', '첫 바퀴에 확정되는 변', '닿은 칸이 모두 안개일 때 정해진 변', '가정 (안개 / 안개 없이)'], rows: fogRows('ko') },
          { type: 'figure', node: fogChart('ko') },
          { type: 'p', text: `안개는 풀이를 **길게** 만들어요. 8×8 판이라면 안개 없이 평균 ${F8.noFog.roundsMean.toFixed(0)}바퀴면 끝날 판이 안개 속에서는 ${F8.roundsMean.toFixed(0)}바퀴가 걸려요. 가정 횟수는 생각만큼 늘지 않아요(${F8.noFog.whatIfsMean.toFixed(1)} → ${F8.whatIfsMean.toFixed(1)}). 생성기가 "보이는 숫자만으로 끝까지 풀리는 판"만 남기기 때문이에요(게임 안내에도 "찍지 않아도 돼요"라고 적혀 있어요). 어려워지는 건 추론의 깊이보다 **순서**예요.` },
          { type: 'p', text: `가장 흥미로운 숫자는 넷째 열이에요. 8×8 판에서 변의 **${pct(F8.blindShare)}**는 그 변에 닿은 칸이 모두 아직 안개 속일 때 정해졌어요. 숫자 없이 무엇으로 정했을까요? 고리 자체의 규칙이에요. 점에는 선이 0개나 2개만 올 수 있고, 고리는 다 그리기 전에 닫히면 안 돼요. 선 끝이 갈 곳이 하나뿐이면 그쪽이 선이에요. 숫자는 안개에 숨어도 **고리의 위상은 숨지 않아요.**` },
        ],
      },
      {
        id: 'info',
        title: '정보를 여는 순서',
        blocks: [
          { type: 'p', text: '게임 이론으로 보면 안개 슬리더는 상대 없는 **정보 수집 게임**이에요. 어느 수를 두든 정답은 같지만, 어느 수를 먼저 두느냐에 따라 다음에 **아는 것**이 달라져요. 그래서 확실한 수가 여럿일 때 고르는 기준이 생겨요.' },
          { type: 'list', ordered: true, items: [
            '**안개에 닿는 변부터.** 이미 보이는 칸 사이의 변은 새로 여는 게 없어요. 같은 확신이면 안개에 닿는 변, 그중에서도 칸 둘에 닿는 안쪽 변이 먼저예요.',
            '**✕도 정보예요.** ✕는 선만큼 안개를 걷어요. 0 둘레처럼 확실한 ✕가 많은 곳은 가장 싸게 판을 여는 곳이에요.',
            '**막히면 선 끝을 따라가세요.** 숫자가 안 보여도 점의 규칙(선은 0개나 2개)과 "일찍 닫히면 안 된다"는 늘 쓸 수 있어요. 실제 판에서 변의 15–40%가 이렇게, 닿은 칸이 모두 안개일 때 정해졌어요.',
            '**흉터도 정보예요.** 틀린 확정은 등불 하나를 잃지만, 그 변은 정답 쪽으로 정해지고 닿은 칸의 안개도 걷혀요. 거기서 다시 이어 가세요.',
          ] },
          { type: 'p', text: '안개 슬리더를 만든 과정은 개발 노트 「[안개 슬리더 개발기](/devlog/making-fog-slither)」에, 실전 요령은 [안개 슬리더 공략](/fog-slither/guide)과 [육각 슬리더링크 공략](/hex-slitherlink/guide)에 있어요.' },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', items: [
            '스크립트: scripts/game-theory/loop-parity.ts. 결과는 src/content/game-theory/data/loop-parity.ts로 저장돼요. 다시 돌리려면 node scripts/game-theory/loop-parity.ts --ts src/content/game-theory/data/loop-parity.ts(30초 안팎).',
            `육각판은 게임과 같은 생성기(src/lib/hexslither.ts generate)로 크기마다 ${X4.boards}판을 고정 시드로 만들고, 게임의 풀이기(solveSteps) 기록을 셌어요. "숫자 규칙만"은 첫 연결·가정 단계 전까지 정해진 칸의 비율이에요.`,
            `안개판은 안개 슬리더 생성기(scripts/fog-slither/engine.ts makeBoard)로 크기마다 ${F5.boards}판을 이 글만의 시드로 새로 만들었어요. 게임에서 실제로 쓰는 판 묶음은 비공개이고 여기 쓰지 않았어요. 사람의 기록도 쓰지 않았어요.`,
            '"바퀴"는 생성기의 가상 플레이어(scripts/fog-slither/engine.ts simulate)가 확실한 변을 모두 둔 뒤, 새로 드러난 숫자나 한 단계 가정으로 다시 이어 간 횟수예요. "안개 없이"는 같은 판에서 모든 숫자를 처음부터 보여 준 경우예요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Camille Jordan, "Cours d’analyse de l’École polytechnique", 1887', note: '조르당 곡선 정리의 첫 증명' },
      { title: 'Thomas C. Hales, "The Jordan Curve Theorem, Formally and Informally", The American Mathematical Monthly 114(10), 882–894, 2007' },
      { title: 'Takayuki Yato, Takahiro Seta, "Complexity and Completeness of Finding Another Solution and Its Application to Puzzles", IEICE Transactions on Fundamentals E86-A(5), 1052–1060, 2003', url: 'https://global.ieice.org/en_transactions/fundamentals/10.1587/e86-a_5_1052/_p', note: '슬리더링크의 ASP-완전성(NP-완전성 포함)' },
    ],
  },
  en: {
    meta: {
      title: 'Inside and outside the loop — the Jordan curve in hexagonal slitherlink, and what fog changes | Game theory in our puzzles',
      description: `A slitherlink loop splits the board into inside and outside (the Jordan curve theorem). Colour cells inside or outside and, on a hexagonal board, branches become impossible, leaving only "both sides stay connected". We solved ${X4.boards * 3} hexagonal slitherlink boards and ${F5.boards * 4} Fog Slither boards to count what the number rules, connectivity and fog each do.`,
      keywords: ['hexagonal slitherlink', 'slitherlink strategy', 'Fog Slither', 'Jordan curve theorem', 'slitherlink inside outside', 'slitherlink colouring', 'puzzle math', 'game theory'],
    },
    title: 'Inside and outside the loop',
    lead: 'What you see when a line-drawing puzzle becomes a cell-colouring puzzle, and what changes when the numbers hide.',
    intro: [
      '[Hexagonal Slitherlink](/hex-slitherlink) asks for **one closed loop** along the sides of a board of hexagons; a number counts how many of its cell’s six sides the loop uses. [Fog Slither](/fog-slither), a PUZZLTHINK original, hides most numbers of a square slitherlink under fog and lifts the fog from the cells a side touches each time you settle that side.',
      'Both come down to finding one loop. This article starts from an old theorem, that a loop splits the board into **inside and outside**, shows why that view is especially strong on a hex board, and measures on real boards how solving changes when numbers hide.',
    ],
    summary: 'Slitherlink through the Jordan curve theorem: colour cells inside or outside and branches vanish on a hex board, leaving only connectivity. Plus how hidden numbers change the order of play in Fog Slither.',
    sections: [
      {
        id: 'jordan',
        title: 'A closed loop makes an inside and an outside',
        blocks: [
          { type: 'p', text: 'Draw a closed curve in the plane that never crosses itself and the plane splits into exactly two parts, **inside and outside**. It sounds obvious, yet Camille Jordan first published a proof only in 1887, and the theorem is famous for being hard to prove rigorously. This is the **Jordan curve theorem**.' },
          { type: 'p', text: 'One useful fact follows at once: **walk from a cell to the outside of the board, cell to cell; if you cross the loop an odd number of times the cell is inside, if even it is outside.** Each crossing swaps inside and outside.' },
          { type: 'p', text: 'So slitherlink can be restated: colour every cell "in" or "out". The loop is **every side between two cells of different colours** (the area beyond the board counts as out). A number is **how many of the cell’s neighbours have the other colour**. A line-drawing puzzle has become a colouring puzzle, and PUZZLTHINK’s hexagonal slitherlink engine actually solves it that way.' },
          { type: 'figure', node: <HexFigure size={3} clues={HEX_CLUES} colors={HEX_COLORS} loop label="A side-3 hex board: four yellow inside cells, the blue loop and every number" max={280} />, caption: 'Yellow cells are in, grey cells out. The loop (blue) is the set of sides between differently coloured cells, and each number counts the differently coloured neighbours. Beyond the board is "out", so a rim cell’s outer sides count too.' },
        ],
      },
      {
        id: 'hex-corners',
        title: 'The hex board’s gift: only three cells per corner',
        blocks: [
          { type: 'p', text: `On a square board four cells meet at each dot. Colour them like a chessboard (in, out, in, out) and four lines meet there: a **branch**. Solving by colouring then needs an extra rule, "no checkerboard 2×2". On a hex board only **three** cells meet at each inner corner (on a side-6 board, ${X6.corners3} of its ${X6.corners} corners). However you colour three cells, the number of differently coloured pairs is 0 or 2. So **every colouring puts 0 or 2 lines at every corner**: branches are impossible by construction.` },
          { type: 'p', text: 'One condition is left. The lines must form **a single loop**, so the inside cells must form one group, and the outside cells (with the area beyond the board) another. Two inside groups would give two loops; an outside group trapped inside would put a hole in the loop. It is the very same rule as in [Hitori and Nurikabe: the weight of one connectivity rule](/game-theory/hitori-nurikabe-connectivity).' },
          { type: 'callout', tone: 'note', title: 'The loop length is always even', text: `The corners of a hex grid fall into two groups, and every side joins one group to the other (a bipartite graph). So every loop has an even number of sides. All ${X4.boards * 3} loops we generated were even (on side-6 boards, ${X6.loopMean.toFixed(0)} sides on average): a parity check you can use when adding up numbers.` },
          { type: 'p', text: `Colouring also explains which numbers appear. A 6 would mean "this cell alone is in and every neighbour is out", a loop of one hexagon, so it never shows up on real boards (0 times in ${X6.boards}). A 0 means "every neighbour has my colour", which is rare (${pct(X6.clueHist[0])} of numbers).` },
        ],
      },
      {
        id: 'hex-measured',
        title: 'Where the number rules stop, connectivity moves',
        blocks: [
          { type: 'p', text: `We built ${X4.boards} boards per size with PUZZLTHINK’s hexagonal slitherlink generator and followed the order in which the game’s solver coloured cells. It goes as far as the number rules (differently coloured neighbours) allow, and only then uses connectivity.` },
          { type: 'table', caption: 'Hexagonal slitherlink: cells settled by the number rules alone, and after', head: ['Size', 'Number rules only', 'Cells settled by connectivity', 'Cells settled by a what-if', 'What-ifs per board'], rows: hexRows('en') },
          { type: 'p', text: `On small boards the number rules alone settle ${pct(X4.countsOnlyShare)} of cells; on side-6 boards they stop at ${pct(X6.countsOnlyShare)}. Connectivity settles only about ${pct(X6.ruleShare.reach)} of cells itself, but those few unblock the board and the number rules start running again. It is the same pattern as in Hitori and Nurikabe.` },
        ],
      },
      {
        id: 'fog',
        title: 'Fog Slither: when the numbers hide',
        blocks: [
          { type: 'p', text: 'In Fog Slither most numbers are hidden at the start. Settle a side as a line or ✕ and the cells it touches (two for an inner side, one on the rim) come out of the fog. You need numbers to settle sides, and you settle sides to get numbers.' },
          { type: 'figure', node: <LoopFigure rows={3} cols={4} cells={fogStart} segs={[]} label="Fog Slither: only the corner 0 is in sight at the start" max={240} />, caption: 'The start: only the corner 0 is in sight.' },
          { type: 'figure', node: <LoopFigure rows={3} cols={4} cells={fogAfter} segs={zeroX} reveal={[1, 4]} label="Four ✕ around the 0 lift the fog from its two neighbours" max={240} />, caption: 'Four ✕ around the 0: its two inner sides reveal the two neighbouring cells (gold). The two rim sides revealed nothing. With equal certainty, an inner side is worth twice the information.' },
          { type: 'p', text: `How much is hidden? We made ${F5.boards} fresh boards per size with Fog Slither’s generator, on seeds of our own (not the game’s board pool). On 8×8 normal boards (the size of a map) about ${pct(F8.shownAtStart)} of numbered cells are in sight at the start, and only ${pct(F8.firstForcedShare)} of the sides can be settled from them at once.` },
          { type: 'table', caption: 'Fog Slither: how much is hidden', head: ['Board', 'Numbers in sight at start', 'Sides settled in round 1', 'Sides settled with every touching cell in fog', 'What-ifs (fog / no fog)'], rows: fogRows('en') },
          { type: 'figure', node: fogChart('en') },
          { type: 'p', text: `Fog makes solving **longer**. A board that takes ${F8.noFog.roundsMean.toFixed(0)} rounds without fog takes ${F8.roundsMean.toFixed(0)} under it (8×8). What-ifs grow less than you might think (${F8.noFog.whatIfsMean.toFixed(1)} → ${F8.whatIfsMean.toFixed(1)}), because the generator keeps only boards that fall to the numbers in sight. What gets harder is the **order**, more than the depth.` },
          { type: 'p', text: `The most telling number is in the fourth column. On 8×8 boards, **${pct(F8.blindShare)}** of sides were settled while every cell they touch was still in fog. Settled by what, with no number? By the loop itself: a dot takes 0 or 2 lines, and the loop must not close early, so a line end with only one way to go goes that way. Numbers can hide under fog; **the loop’s topology cannot.**` },
        ],
      },
      {
        id: 'info',
        title: 'The order in which to open information',
        blocks: [
          { type: 'p', text: 'Through a game-theory lens, Fog Slither is an **information-gathering game** with no opponent. The answer is the same whatever you play, but which move you make first changes what you **know** next. That gives a way to choose between sure moves.' },
          { type: 'list', ordered: true, items: [
            '**Sides that touch fog first.** A side between two visible cells opens nothing. With equal certainty, prefer a side touching fog, and an inner side touching two cells most of all.',
            '**A ✕ is information too.** A ✕ lifts as much fog as a line. Places full of sure ✕, like around a 0, are the cheapest way to open the board.',
            '**When stuck, follow line ends.** Even with no numbers in sight, the dot rule (0 or 2 lines) and "no early loop" always work. On real boards 15–40% of sides were settled this way, with every touching cell still in fog.',
            '**A scar is information too.** A wrong settle costs a lamp, but the side is then set to the right value and the fog lifts from its cells. Carry on from there.',
          ] },
          { type: 'p', text: 'How Fog Slither was made is in the devlog post [Making Fog Slither](/devlog/making-fog-slither); playing tips are in the [Fog Slither guide](/fog-slither/guide) and the [hexagonal slitherlink guide](/hex-slitherlink/guide).' },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', items: [
            'Script: scripts/game-theory/loop-parity.ts, writing src/content/game-theory/data/loop-parity.ts. Rerun with node scripts/game-theory/loop-parity.ts --ts src/content/game-theory/data/loop-parity.ts (about 30 s).',
            `Hex boards: the game’s own generator (src/lib/hexslither.ts generate), ${X4.boards} per size with fixed seeds, counting the log of the game’s solver (solveSteps). "Number rules only" is the share of cells settled before its first connectivity or what-if step.`,
            `Fog boards: Fog Slither’s generator (scripts/fog-slither/engine.ts makeBoard), ${F5.boards} per size on seeds of our own. The board pool the game uses is private and was not used. No player records are used.`,
            'A "round" is each time the generator’s virtual player (scripts/fog-slither/engine.ts simulate), having settled every forced side, carries on thanks to newly revealed numbers or a one-step what-if. "No fog" is the same board with every number shown from the start.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Camille Jordan, "Cours d’analyse de l’École polytechnique", 1887', note: 'first proof of the Jordan curve theorem' },
      { title: 'Thomas C. Hales, "The Jordan Curve Theorem, Formally and Informally", The American Mathematical Monthly 114(10), 882–894, 2007' },
      { title: 'Takayuki Yato, Takahiro Seta, "Complexity and Completeness of Finding Another Solution and Its Application to Puzzles", IEICE Transactions on Fundamentals E86-A(5), 1052–1060, 2003', url: 'https://global.ieice.org/en_transactions/fundamentals/10.1587/e86-a_5_1052/_p', note: 'ASP-completeness (and so NP-completeness) of Slither Link' },
    ],
  },
};

export default article;
