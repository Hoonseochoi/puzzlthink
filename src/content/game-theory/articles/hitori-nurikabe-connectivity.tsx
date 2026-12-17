// 퍼즐의 게임이론: 히토리와 누리카베 — the one global rule ("keep it connected"): rarely the reason for a move, yet the
// rule that makes most boards have a single answer. Every number comes from scripts/game-theory/connectivity.ts via
// ../data/connectivity.ts (boards from the games' own generators; answers counted by search; no player data).
// The example boards are drawn by hand.
import type { GTArticle } from '../types';
import { GroupedBars } from '@/components/game-theory/GTSolvedCharts';
import { GridFigure, type GridCell } from '@/components/game-theory/GTPuzzleBoards';
import { CONNECT_GT } from '../data/connectivity';

type Loc = 'ko' | 'en';
const H = CONNECT_GT.hitori, N = CONNECT_GT.nurikabe;
const [HW6, HW8] = CONNECT_GT.without.hitori;
const [NW6, NW8] = CONNECT_GT.without.nurikabe;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const pct1 = (v: number) => `${(v * 100).toFixed(1)}%`;
const sum = (o: Record<string, number>, keys: readonly string[]) => keys.reduce((s, k) => s + (o[k] ?? 0), 0);

// 히토리: the corner 2 is kept and its right neighbour is a stone, so covering the 1 below it would cut the corner off.
const hitoriCut: GridCell[] = [
  { t: 2, g: 'ring' }, { t: 3, g: 'stone' }, { t: 3, g: 'ring' }, { t: 4 },
  { t: 1, g: 'ring', tone: 'new' }, { t: 2 }, { t: 4 }, { t: 1, g: 'stone', tone: 'new' },
  { t: 4 }, { t: 1 }, { t: 2 }, { t: 3 },
];
// 누리카베: the finished 1 is walled by sea; the top-left sea cell has one way out, so the cell below it is sea.
const nuriSea: GridCell[] = [
  { k: 'sea' }, { k: 'island', t: 1 }, { k: 'sea' }, {},
  { k: 'sea', tone: 'hl' }, { k: 'sea' }, {}, {},
  { k: 'island', t: 3 }, {}, {}, {},
];

const H_GROUPS = { local: ['alone', 'sandwich', 'pair', 'twin'], beside: ['beside'], conn: ['cut'], probe: ['probe'] } as const;
const N_GROUPS = { local: ['one', 'between', 'full', 'far', 'exit', 'count'], square: ['square'], conn: ['sea'], probe: ['probe'] } as const;
const hitoriRows = () => H.map((h) => [`${h.n}×${h.n}`, pct(sum(h.ruleShare, H_GROUPS.local)), pct(sum(h.ruleShare, H_GROUPS.beside)), pct1(sum(h.ruleShare, H_GROUPS.conn)), pct1(sum(h.ruleShare, H_GROUPS.probe))]);
const nuriRows = () => N.map((x) => [`${x.n}×${x.n}`, pct(sum(x.ruleShare, N_GROUPS.local)), pct(sum(x.ruleShare, N_GROUPS.square)), pct1(sum(x.ruleShare, N_GROUPS.conn)), pct1(sum(x.ruleShare, N_GROUPS.probe))]);
const withoutChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? '연결 규칙을 빼면 답이 여러 개가 되는 판' : 'Boards with more than one answer once connectivity is dropped'}
    series={[{ label: loc === 'ko' ? '답이 2개 이상' : 'Two or more answers', color: '#c98500' }]}
    rows={[
      { label: loc === 'ko' ? '히토리 6×6' : 'Hitori 6×6', values: [100 * (1 - HW6.stillUnique)] },
      { label: loc === 'ko' ? '히토리 8×8' : 'Hitori 8×8', values: [100 * (1 - HW8.stillUnique)] },
      { label: loc === 'ko' ? '누리카베 6×6' : 'Nurikabe 6×6', values: [100 * (1 - NW6.stillUnique)] },
      { label: loc === 'ko' ? '누리카베 8×8' : 'Nurikabe 8×8', values: [100 * (1 - NW8.stillUnique)] },
    ]}
    max={100}
    note={loc === 'ko' ? `6×6은 ${HW6.boards}판, 8×8은 ${HW8.boards}판씩. 연결 규칙을 다시 넣으면 모든 판이 원래 답 하나로 돌아와요.` : `${HW6.boards} boards at 6×6 and ${HW8.boards} at 8×8 for each puzzle. With connectivity back on, every board returns to its one answer.`}
  />
);
const countRows = (loc: Loc) => [
  [loc === 'ko' ? '히토리 6×6' : 'Hitori 6×6', String(HW6.median), HW6.mean.toFixed(1), String(HW6.max)],
  [loc === 'ko' ? '히토리 8×8' : 'Hitori 8×8', String(HW8.median), HW8.mean.toFixed(1), String(HW8.max)],
  [loc === 'ko' ? '누리카베 6×6' : 'Nurikabe 6×6', String(NW6.median), NW6.mean.toFixed(1), String(NW6.max)],
  [loc === 'ko' ? '누리카베 8×8' : 'Nurikabe 8×8', String(NW8.median), NW8.mean.toFixed(1), String(NW8.max)],
];
const connShare = (loc: Loc) => {
  const h = H.map((x) => x.ruleShare.cut), nu = N.map((x) => x.ruleShare.sea);
  const lo = Math.min(...h, ...nu), hi = Math.max(...h, ...nu);
  return loc === 'ko' ? `${pct1(lo)}~${pct1(hi)}` : `${pct1(lo)}–${pct1(hi)}`;
};

const article: GTArticle = {
  slug: 'hitori-nurikabe-connectivity',
  category: 'puzzles',
  updated: '2026-12-17',
  games: ['hitori', 'nurikabe'],
  related: ['slitherlink-inside-outside', 'light-up-np-complete', 'kenken-constraint-propagation', 'kakuro-sum-partitions'],
  ko: {
    meta: {
      title: '히토리와 누리카베, "이어져 있어야 한다"는 규칙 하나의 무게 | 퍼즐의 게임이론',
      description: `히토리와 누리카베에는 판 전체를 봐야 하는 규칙이 하나씩 있어요. 남은 칸(히토리)과 바다(누리카베)가 하나로 이어져야 한다는 연결 규칙이에요. 실제 판에서 이 규칙이 직접 정하는 칸은 ${connShare('ko')}뿐인데, 빼면 히토리 판의 ${pct(1 - HW6.stillUnique)}가 답이 여러 개가 돼요. 국소 규칙과 전역 규칙의 차이를 예제와 숫자로 정리했어요.`,
      keywords: ['히토리', '히토리 공략', '누리카베', '누리카베 공략', '연결 규칙', '논리 퍼즐 NP-완전', '퍼즐 수학', '퍼즐의 게임이론'],
    },
    title: '히토리와 누리카베, 연결 규칙 하나의 무게',
    lead: '거의 쓰이지 않는 규칙이 판의 답을 하나로 만들어요.',
    intro: [
      '[히토리](/hitori)는 숫자가 가득한 판에서 칸을 돌로 덮어, 각 행과 열에 같은 숫자가 두 번 남지 않게 하는 퍼즐이에요. [누리카베](/nurikabe)는 빈 판에 바다(돌)를 칠해, 숫자마다 그 크기의 섬을 남기는 퍼즐이에요. 겉모습은 딴판인데, 두 퍼즐에는 똑같이 생긴 규칙이 하나씩 있어요.',
      '**"남은 것이 하나로 이어져 있어야 한다."** 히토리에서는 덮지 않은 칸들이, 누리카베에서는 바다가 상하좌우로 한 덩어리여야 해요. 다른 규칙은 몇 칸만 보면 확인되는데, 이 규칙만은 판 전체를 봐야 해요. 이 글은 이 규칙 하나가 판에서 실제로 무슨 일을 하는지 재 봤어요.',
    ],
    summary: '히토리와 누리카베의 연결 규칙: 직접 쓰이는 일은 드물지만, 빼면 판 대부분이 답을 하나로 정하지 못해요. 국소 규칙과 전역 규칙의 차이.',
    sections: [
      {
        id: 'local-global',
        title: '국소 규칙과 전역 규칙',
        blocks: [
          { type: 'p', text: '규칙을 두 종류로 나눠 볼 수 있어요. **국소 규칙**은 몇 칸만 보면 지켜졌는지 알 수 있는 규칙이에요. 히토리의 "돌끼리 붙으면 안 된다", "한 줄에 같은 숫자가 두 번 남으면 안 된다", 누리카베의 "2×2가 전부 바다면 안 된다", "섬의 크기는 숫자와 같다"가 그래요. **전역 규칙**은 판 전체를 봐야 하는 규칙이에요. 연결 규칙이 대표적이에요. 칸 하나를 덮었을 때 판이 둘로 갈라지는지는, 그 칸에서 아주 먼 곳까지 따라가 봐야 알 수 있어요.' },
          { type: 'p', text: '확인하는 건 컴퓨터에게 쉬워요. 한 칸에서 출발해 이웃을 따라 칠해 보면(플러드 필) 칸 수에 비례하는 시간에 끝나요. 어려운 건 **추론**이에요. "이 칸을 덮으면 어딘가가 끊긴다"는 판 전체의 모양을 머릿속에 그려야 보여요. 사람이 히토리에서 가장 자주 놓치는 수가 이 수예요.' },
          { type: 'callout', tone: 'note', title: '둘 다 NP-완전이에요', text: '누리카베는 마르쿠스 홀처, 안드레아스 클라인, 마르틴 쿠트리프가 2004년에 NP-완전임을 보였어요. 숫자가 1과 2뿐인 판도 그래요. 히토리의 NP-완전성은 로버트 헌과 에릭 드메인의 책 「Games, Puzzles, and Computation」(2009)에 실려 있어요. 출제된 판이 사람 손으로 풀리는 이유는 「[라이트업은 NP-완전인데 왜 손으로 풀릴까](/game-theory/light-up-np-complete)」에서 다뤘어요.' },
        ],
      },
      {
        id: 'hitori-cut',
        title: '히토리: 끊김 규칙',
        blocks: [
          { type: 'p', text: '히토리의 연결 규칙은 이렇게 써요. **어떤 칸을 돌로 덮으면 남은 칸이 둘로 갈라진다면, 그 칸은 덮을 수 없어요.** 가장 흔한 모양은 구석이에요.' },
          { type: 'figure', node: <GridFigure cols={4} cells={hitoriCut} label="히토리: 구석 2의 오른쪽이 돌이라, 아래 1을 덮으면 구석이 고립됨. 그래서 1을 남기고 같은 행의 다른 1을 덮음" max={260} />, caption: '왼쪽 위 2는 남은 칸이고 오른쪽 3은 돌이에요. 아래 칸 1까지 덮으면 구석 2가 혼자 떨어져요. 그래서 1은 남겨야 하고(파란 동그라미), 같은 행의 다른 1은 덮어요(돌). 그 돌의 이웃은 다시 남는 칸이 되고, 사슬이 이어져요.' },
          { type: 'p', text: '구석만 그런 건 아니에요. 돌이 대각선으로 줄지어 판을 가로지르려 할 때, 그 줄을 완성하는 마지막 칸은 덮을 수 없어요. 대각선 돌 사슬이 벽에서 벽으로 이어지면 판이 둘로 잘리거든요.' },
        ],
      },
      {
        id: 'nurikabe-sea',
        title: '누리카베: 바다의 출구',
        blocks: [
          { type: 'p', text: '누리카베의 연결 규칙은 바다 쪽에서 봐요. **바다 한 조각이 나머지 바다와 이어질 길이 한 칸뿐이면, 그 칸은 바다예요.**' },
          { type: 'figure', node: <GridFigure cols={4} cells={nuriSea} label="누리카베: 완성된 섬 1 옆의 바다 조각은 아래 한 칸으로만 나갈 수 있어 그 칸이 바다" max={260} />, caption: '1은 혼자서 섬이 끝나니 둘레가 모두 바다예요. 왼쪽 위 바다 칸은 오른쪽이 섬이라 아래로만 나갈 수 있어요. 그래서 금테 칸은 바다예요. 판에 따라 이 출구 하나가 그 섬 전체의 모양을 정하기도 해요.' },
          { type: 'p', text: '섬 쪽에도 비슷한 규칙(아직 덜 자란 섬이 자랄 수 있는 칸이 하나뿐이면 그 칸은 섬)이 있지만, 그건 섬 하나 안의 이야기라 국소 규칙에 가까워요. 판 전체를 보는 건 바다의 연결뿐이에요.' },
        ],
      },
      {
        id: 'measured',
        title: '거의 안 쓰이는데, 빼면 무너진다',
        blocks: [
          { type: 'p', text: `PUZZLTHINK 히토리와 누리카베의 생성기로 크기마다 ${H[0].boards}판씩 만들고, 게임의 풀이 재생이 칸을 정한 이유를 셌어요. 연결 규칙이 직접 정한 칸은 **${connShare('ko')}**에 그쳐요. 대부분은 국소 규칙이 정해요.` },
          { type: 'table', caption: '히토리: 칸이 정해진 이유', head: ['크기', '숫자 규칙', '돌 옆은 남김', '끊김 (연결)', '한 수 가정'], rows: hitoriRows() },
          { type: 'table', caption: '누리카베: 칸이 정해진 이유', head: ['크기', '섬 규칙', '2×2 금지', '바다 출구 (연결)', '한 수 가정'], rows: nuriRows() },
          { type: 'p', text: '그럼 이 규칙을 아예 빼면 어떨까요. 같은 판을 연결 규칙 없이 놓고, 나머지 규칙을 모두 지키는 답을 전부 세어 봤어요.' },
          { type: 'figure', node: withoutChart('ko') },
          { type: 'table', caption: '연결 규칙이 없을 때 판 하나의 답 수', head: ['', '중앙값', '평균', '최대'], rows: countRows('ko') },
          { type: 'p', text: `히토리는 판의 **${pct(1 - HW6.stillUnique)}**(6×6)가 답이 여러 개가 되고, 8×8에서는 한 판에 답이 ${HW8.max}개까지 나왔어요. 누리카베는 ${pct(1 - NW6.stillUnique)}(6×6)로 덜한데, 2×2 금지 규칙이 바다가 넓게 뭉치는 걸 막아 연결 규칙의 일을 일부 대신하기 때문이에요. 정리하면, 연결 규칙은 **풀이 도중에는 조용하지만 답을 하나로 만드는 규칙**이에요. 출제자는 이 규칙을 믿고 숫자를 줄이고, 그래서 풀이 막바지의 한두 수는 꼭 이 규칙에서 나와요.` },
        ],
      },
      {
        id: 'advice',
        title: '실전에서 써먹기',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**국소 규칙으로 갈 데까지 가세요.** 히토리는 샌드위치(A?A의 가운데는 남김)와 돌 옆 남기기, 누리카베는 1과 두 섬 사이 칸부터. 칸의 대부분은 여기서 정해져요.',
            '**막히면 구석과 벽부터 연결을 확인하세요.** 히토리에서 구석 칸의 이웃 둘 중 하나가 돌이면, 나머지 하나는 덮을 수 없어요. 누리카베에서 벽에 갇힌 바다 조각은 출구가 적어요.',
            '**대각선 돌 줄을 경계하세요.** 히토리의 돌은 대각선으로만 이어질 수 있어요. 그 줄이 벽에서 벽까지 닿기 직전이라면 마지막 칸은 남겨야 해요.',
            '**답이 둘로 보이면 연결을 의심하세요.** 국소 규칙만으로 두 가지가 다 되는 것 같다면, 둘 중 하나는 어딘가를 끊고 있어요.',
          ] },
          { type: 'p', text: '규칙과 단계별 요령은 [히토리 공략](/hitori/guide)과 [누리카베 공략](/nurikabe/guide)에 있어요. 같은 "연결" 아이디어가 슬리더링크에서는 고리 하나를 지키는 규칙이 돼요(「[고리의 안과 밖](/game-theory/slitherlink-inside-outside)」).' },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', items: [
            '스크립트: scripts/game-theory/connectivity.ts. 결과는 src/content/game-theory/data/connectivity.ts로 저장돼요. 다시 돌리려면 node scripts/game-theory/connectivity.ts --ts src/content/game-theory/data/connectivity.ts(30초 안팎).',
            `판은 게임과 같은 생성기(src/lib/hitori.ts, src/lib/nurikabe.ts generate)로 크기마다 ${H[0].boards}판을 고정 시드로 만들었어요. 사람의 기록은 쓰지 않았어요.`,
            '"칸이 정해진 이유"는 게임의 풀이 재생(solveSteps)이 남긴 기록을 칸 단위로 센 거예요.',
            '연결 규칙을 뺀 답 세기: 히토리는 "한 줄에 같은 숫자가 두 번 남지 않음, 돌끼리 붙지 않음, 덮은 숫자는 같은 행·열에 남은 짝이 있음"만, 누리카베는 "숫자마다 그 크기의 섬, 섬끼리 붙지 않음, 2×2 바다 없음"만 지키는 답을 모두 찾았어요. 연결 규칙을 다시 넣으면 모든 판이 정확히 하나로 돌아오는 것도 함께 확인했어요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Markus Holzer, Andreas Klein, Martin Kutrib, "On the NP-Completeness of the Nurikabe Pencil Puzzle and Variants Thereof", Proceedings of the 3rd International Conference on Fun with Algorithms, 77–89, 2004' },
      { title: 'Robert A. Hearn, Erik D. Demaine, "Games, Puzzles, and Computation", A K Peters, 2009', note: '히토리의 NP-완전성(9.2절)' },
      { title: 'Wikipedia, "Nurikabe (puzzle)"', url: 'https://en.wikipedia.org/wiki/Nurikabe_(puzzle)' },
      { title: 'Wikipedia, "Hitori"', url: 'https://en.wikipedia.org/wiki/Hitori' },
    ],
  },
  en: {
    meta: {
      title: 'Hitori and Nurikabe: the weight of one rule, "keep it connected" | Game theory in our puzzles',
      description: `Hitori and Nurikabe each have one rule that needs the whole board: the kept cells (Hitori) and the sea (Nurikabe) must stay in one piece. On real boards that rule settles only ${connShare('en')} of cells itself, yet without it ${pct(1 - HW6.stillUnique)} of Hitori boards have more than one answer. Local versus global rules, with examples and numbers.`,
      keywords: ['Hitori strategy', 'Nurikabe strategy', 'connectivity rule', 'logic puzzle NP-complete', 'Hitori rules', 'Nurikabe rules', 'game theory'],
    },
    title: 'Hitori and Nurikabe: the weight of one connectivity rule',
    lead: 'A rule that is hardly ever used is what gives the board one answer.',
    intro: [
      '[Hitori](/hitori) starts from a grid full of numbers: cover cells with stones until no number is left twice in any row or column. [Nurikabe](/nurikabe) starts from an empty grid: paint the sea (stones) so that every number keeps an island of that size. They look nothing alike, yet each has the same kind of rule.',
      '**"What is left must stay in one piece."** In Hitori the uncovered cells, in Nurikabe the sea, must form one connected group (up, down, left, right). Every other rule can be checked by looking at a few cells; this one needs the whole board. This article measures what that one rule actually does.',
    ],
    summary: 'The connectivity rule of Hitori and Nurikabe: rarely the reason for a move, but without it most boards no longer have one answer. Local versus global rules.',
    sections: [
      {
        id: 'local-global',
        title: 'Local rules and global rules',
        blocks: [
          { type: 'p', text: 'Rules come in two kinds. A **local rule** can be checked by looking at a few cells: Hitori’s "no two stones side by side" and "no number left twice in a line", Nurikabe’s "no 2×2 block of sea" and "an island is as big as its number". A **global rule** needs the whole board, and connectivity is the classic one: whether covering one cell splits the board can depend on cells far away from it.' },
          { type: 'p', text: 'Checking is easy for a computer: start from one cell and paint along neighbours (a flood fill), in time proportional to the board. **Deducing** is the hard part: "covering this cell cuts something off" only shows once you picture the whole board. It is the move people miss most in Hitori.' },
          { type: 'callout', tone: 'note', title: 'Both are NP-complete', text: 'Markus Holzer, Andreas Klein and Martin Kutrib proved Nurikabe NP-complete in 2004, even with only 1s and 2s as numbers. Hitori’s NP-completeness appears in Robert Hearn and Erik Demaine’s book "Games, Puzzles, and Computation" (2009). Why published boards still fall to hand solving is covered in [Light Up is NP-complete, so why can people solve it?](/game-theory/light-up-np-complete).' },
        ],
      },
      {
        id: 'hitori-cut',
        title: 'Hitori: the cut rule',
        blocks: [
          { type: 'p', text: 'In Hitori the rule reads: **if covering a cell would split the kept cells in two, that cell cannot be covered.** The commonest shape is a corner.' },
          { type: 'figure', node: <GridFigure cols={4} cells={hitoriCut} label="Hitori: the corner 2 has a stone to its right, so covering the 1 below would isolate it; the 1 stays and the other 1 in the row is covered" max={260} />, caption: 'The top-left 2 is kept and the 3 to its right is a stone. Covering the 1 below it would leave the corner 2 alone. So the 1 stays (blue ring), and the other 1 in that row is covered (stone). That stone’s neighbours must stay, and the chain goes on.' },
          { type: 'p', text: 'Corners are not the only case. When stones line up diagonally across the board, the last cell that would complete the line cannot be covered: a diagonal chain of stones from wall to wall cuts the board in two.' },
        ],
      },
      {
        id: 'nurikabe-sea',
        title: 'Nurikabe: the way out to sea',
        blocks: [
          { type: 'p', text: 'In Nurikabe the rule is seen from the sea: **if a piece of sea has only one cell through which it can join the rest, that cell is sea.**' },
          { type: 'figure', node: <GridFigure cols={4} cells={nuriSea} label="Nurikabe: the sea cell beside the finished 1 can only leave downwards, so that cell is sea" max={260} />, caption: 'A 1 is a finished island, so everything around it is sea. The top-left sea cell has an island to its right and can only leave downwards, so the gold cell is sea. On some boards that single exit decides the shape of a whole island.' },
          { type: 'p', text: 'Islands have a similar rule (a growing island with only one cell to grow into takes it), but that concerns one island and is closer to a local rule. Only the sea’s connection spans the whole board.' },
        ],
      },
      {
        id: 'measured',
        title: 'Hardly used, but nothing holds without it',
        blocks: [
          { type: 'p', text: `We built ${H[0].boards} boards per size with the generators of PUZZLTHINK’s Hitori and Nurikabe and counted why the game’s replay settled each cell. The connectivity rule settles only **${connShare('en')}** of cells itself; local rules do almost everything.` },
          { type: 'table', caption: 'Hitori: why each cell was settled', head: ['Size', 'Number rules', 'Next to a stone', 'Cut (connectivity)', 'What-if'], rows: hitoriRows() },
          { type: 'table', caption: 'Nurikabe: why each cell was settled', head: ['Size', 'Island rules', 'No 2×2 sea', 'Sea exit (connectivity)', 'What-if'], rows: nuriRows() },
          { type: 'p', text: 'So what if the rule were dropped altogether? We took the same boards without connectivity and counted every answer that keeps all the other rules.' },
          { type: 'figure', node: withoutChart('en') },
          { type: 'table', caption: 'Answers per board without the connectivity rule', head: ['', 'Median', 'Mean', 'Max'], rows: countRows('en') },
          { type: 'p', text: `In Hitori **${pct(1 - HW6.stillUnique)}** of 6×6 boards then have more than one answer, and one 8×8 board had ${HW8.max}. Nurikabe suffers less (${pct(1 - NW6.stillUnique)} at 6×6) because the no-2×2 rule already stops the sea from pooling and does part of connectivity’s job. In short, connectivity is **quiet while you solve but it is what makes the answer unique**. Setters lean on it to remove numbers, which is why the last move or two of a board so often comes from it.` },
        ],
      },
      {
        id: 'advice',
        title: 'Using it in play',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Go as far as local rules take you.** In Hitori, sandwiches (the middle of A?A stays) and cells next to stones; in Nurikabe, 1s and cells between two islands. Most cells are settled there.',
            '**When stuck, check connectivity at corners and walls first.** In Hitori, if one of a corner’s two neighbours is a stone, the other cannot be. In Nurikabe, sea boxed in against a wall has few exits.',
            '**Watch diagonal lines of stones.** Hitori stones can only touch diagonally. If such a line is one cell from reaching wall to wall, that last cell stays.',
            '**If two answers seem to work, suspect connectivity.** When local rules allow both, one of them is cutting something off.',
          ] },
          { type: 'p', text: 'Rules and step-by-step tips are in the [Hitori guide](/hitori/guide) and the [Nurikabe guide](/nurikabe/guide). The same "connected" idea becomes the one-loop rule in slitherlink ([Inside and outside the loop](/game-theory/slitherlink-inside-outside)).' },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', items: [
            'Script: scripts/game-theory/connectivity.ts, writing src/content/game-theory/data/connectivity.ts. Rerun with node scripts/game-theory/connectivity.ts --ts src/content/game-theory/data/connectivity.ts (about 30 s).',
            `Boards: the games’ own generators (src/lib/hitori.ts, src/lib/nurikabe.ts generate), ${H[0].boards} per size with fixed seeds. No player records are used.`,
            '"Why each cell was settled" counts, per cell, the log of the game’s replay (solveSteps).',
            'Answers without connectivity: for Hitori, every answer with no number left twice in a line, no stones side by side and every covered number matching a kept one in its row or column; for Nurikabe, every answer with an island of the right size per number, no islands touching and no 2×2 sea. We also checked that with connectivity back, every board has exactly one answer.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Markus Holzer, Andreas Klein, Martin Kutrib, "On the NP-Completeness of the Nurikabe Pencil Puzzle and Variants Thereof", Proceedings of the 3rd International Conference on Fun with Algorithms, 77–89, 2004' },
      { title: 'Robert A. Hearn, Erik D. Demaine, "Games, Puzzles, and Computation", A K Peters, 2009', note: 'NP-completeness of Hitori (section 9.2)' },
      { title: 'Wikipedia, "Nurikabe (puzzle)"', url: 'https://en.wikipedia.org/wiki/Nurikabe_(puzzle)' },
      { title: 'Wikipedia, "Hitori"', url: 'https://en.wikipedia.org/wiki/Hitori' },
    ],
  },
};

export default article;
