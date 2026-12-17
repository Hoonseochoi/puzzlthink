// 퍼즐의 게임이론: 라이트업 (Akari) — NP-complete in general, yet the boards people solve fall to three local rules.
// Every number comes from scripts/game-theory/lightup-logic.ts via ../data/lightup-logic.ts (boards from the game's own
// generator, src/lib/lightup.ts; no player data). The example boards are drawn by hand.
import type { GTArticle } from '../types';
import { GroupedBars } from '@/components/game-theory/GTSolvedCharts';
import { GridFigure, type GridCell } from '@/components/game-theory/GTPuzzleBoards';
import { LIGHTUP_GT } from '../data/lightup-logic';

type Loc = 'ko' | 'en';
const [S7, S10, S14] = LIGHTUP_GT.sizes;
const pct = (v: number) => `${Math.round(v * 100)}%`;

// Figure 1: a 3 on the top edge has exactly three white neighbours, so all three hold bulbs.
const W: GridCell = {}, L: GridCell = { tone: 'lit' };
const edgeThree: GridCell[] = [
  { g: 'bulb', tone: 'new' }, { k: 'black', t: 3, tone: 'hl' }, { g: 'bulb', tone: 'new' }, L, L,
  L, { g: 'bulb', tone: 'new' }, L, L, L,
  L, L, L, { k: 'black' }, W,
];
// Figure 2: the 0 rules out both of its white neighbours; the dark cell X then has only itself left to light it.
const onlyOne: GridCell[] = [
  { k: 'black' }, { k: 'black', t: 0, tone: 'hl' }, { g: 'dot', tone: 'new' }, W, W,
  { g: 'bulb', tone: 'new' }, { g: 'dot', tone: 'new' }, { k: 'black' }, W, W,
  { k: 'black' }, W, W, W, W,
];
// Figure 3: a what-if. Suppose the cell marked ? holds a bulb: the 1 is then full, so the other ? is dark with nobody to light it.
const probe: GridCell[] = [
  W, { t: '?', tone: 'hl' }, { k: 'black', t: 1 }, { k: 'black' },
  { k: 'black' }, W, { t: '?', tone: 'bad' }, { k: 'black' },
];

const STAGES = (loc: Loc) => [
  { label: loc === 'ko' ? '숫자 규칙만' : 'Number rules only', color: '#9aa4b8' },
  { label: loc === 'ko' ? '+ 하나뿐인 칸' : '+ the only cell', color: '#c98500' },
  { label: loc === 'ko' ? '+ 한 수 가정' : '+ one what-if', color: '#3987e5' },
];
const sizeLabel = (loc: Loc, n: number) => (loc === 'ko' ? `${n}×${n} ${n === 7 ? '쉬움' : n === 10 ? '보통' : '어려움'}` : `${n}×${n} ${n === 7 ? 'easy' : n === 10 ? 'normal' : 'hard'}`);
const settledChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? '규칙을 하나씩 더할 때 정해지는 흰 칸의 비율' : 'Share of white cells settled as each rule is added'}
    series={STAGES(loc)}
    rows={[S7, S10, S14].map((s) => ({ label: sizeLabel(loc, s.n), values: [s.settledShare.numbers * 100, s.settledShare.only * 100, s.settledShare.probe * 100] }))}
    max={100}
    note={loc === 'ko' ? `판 크기마다 ${S7.boards}·${S10.boards}·${S14.boards}판. 게임이 실제로 내는 판과 같은 생성기로 만들었어요.` : `${S7.boards}, ${S10.boards} and ${S14.boards} boards per size, from the same generator the game uses.`}
  />
);
const solvedRows = (loc: Loc) => [S7, S10, S14].map((s) => [sizeLabel(loc, s.n), pct(s.solvedShare.numbers), pct(s.solvedShare.only), pct(s.needProbeShare)]);
const ruleRows = (loc: Loc) => {
  const names = loc === 'ko'
    ? { lit: '빛이 닿아 전구 불가', full: '숫자가 다 참', need: '숫자가 빈칸을 다 씀', only: '하나뿐인 칸', probe: '한 수 가정' }
    : { lit: 'lit, so no bulb', full: 'number already full', need: 'number needs every free cell', only: 'the only cell', probe: 'what-if' };
  return (['lit', 'full', 'need', 'only', 'probe'] as const).map((k) => [names[k], pct(S7.ruleShare[k]), pct(S10.ruleShare[k]), pct(S14.ruleShare[k])]);
};

const article: GTArticle = {
  slug: 'light-up-np-complete',
  category: 'puzzles',
  updated: '2026-12-17',
  games: ['lightup'],
  related: ['kakuro-sum-partitions', 'hitori-nurikabe-connectivity', 'kenken-constraint-propagation', 'slitherlink-inside-outside'],
  ko: {
    meta: {
      title: '라이트업은 NP-완전인데 왜 손으로 풀릴까 — 숫자, 하나뿐인 칸, 한 수 가정 | 퍼즐의 게임이론',
      description: `라이트업(아카리)은 일반적으로 NP-완전이라는 게 증명된 퍼즐이에요. 그런데도 사람은 판을 끝까지 풀어요. PUZZLTHINK 라이트업이 내는 판 ${S7.boards + S10.boards + S14.boards}개를 규칙별로 풀어, 숫자 규칙과 "이 칸을 밝힐 곳이 하나뿐" 규칙이 판을 얼마나 끌고 가는지 셌어요.`,
      keywords: ['라이트업', '라이트업 공략', '아카리', 'Akari', 'Light Up 퍼즐', 'NP-완전', '퍼즐 계산 복잡도', '퍼즐의 게임이론'],
    },
    title: '라이트업은 NP-완전인데 왜 손으로 풀릴까',
    lead: '어려운 판은 존재해요. 다만 사람이 만나는 판은 거의 다 세 가지 국소 규칙으로 무너져요.',
    intro: [
      '[라이트업](/light-up)은 흰 칸에 전구를 놓아 모든 칸을 밝히는 퍼즐이에요. 전구는 자기 행과 열을 검은 칸이나 벽에 막힐 때까지 비추고, 전구끼리는 서로를 비추면 안 되고, 숫자가 적힌 검은 칸은 상하좌우에 그 수만큼 전구를 둬야 해요. 일본 퍼즐 잡지 니코리(Nikoli)가 「아카리(美術館)」라는 이름으로 퍼뜨린 퍼즐이에요.',
      '이 퍼즐에는 수학적으로 꽤 무거운 딱지가 붙어 있어요. **NP-완전**이에요. 그런데 우리는 매일 라이트업을 끝까지 풀어요. 이 글은 이 모순처럼 보이는 두 사실이 어떻게 같이 성립하는지, 그리고 PUZZLTHINK가 실제로 내는 판에서 사람의 규칙이 어디까지 통하는지를 직접 세어 봤어요.',
    ],
    summary: 'NP-완전 퍼즐 라이트업을 실제 판으로 풀어 보니: 숫자 규칙, "밝힐 곳이 하나뿐" 규칙, 한 수 가정이 각각 얼마나 판을 끌고 가는지.',
    sections: [
      {
        id: 'np-complete',
        title: 'NP-완전이라는 말',
        blocks: [
          { type: 'p', text: '2005년 브랜던 맥페일(Brandon McPhail)은 「Light Up is NP-complete」에서 **"이 라이트업 판에 답이 있는가"를 판정하는 문제가 NP-완전**임을 보였어요. 논리 회로의 만족 가능성 문제를 라이트업 판으로 옮겨 놓는 방법(환원)을 만들어서요. 회로의 전선과 논리 게이트 역할을 하는 판 조각을 짜 맞추면, 회로에 참이 되는 입력이 있을 때와 그 판에 답이 있을 때가 정확히 일치해요.' },
          { type: 'p', text: 'NP-완전이 뜻하는 건 두 가지예요. 첫째, **답을 확인하는 건 쉬워요.** 전구가 놓인 판을 보고 규칙을 하나씩 대조하면 칸 수에 비례하는 시간에 끝나요. 둘째, **답을 찾는 건 (아마) 어려워요.** 모든 판을 빠르게 푸는 방법을 찾으면 스도쿠, 일정 짜기, 회로 설계 같은 수천 가지 문제를 한꺼번에 빠르게 풀게 되는데, 50년 넘게 아무도 그런 방법을 찾지 못했어요. 이게 P ≠ NP 추측이에요.' },
          { type: 'callout', tone: 'note', title: '"최악의 경우"라는 단서', text: 'NP-완전은 **모든 판을 통틀어 가장 어려운 판**에 대한 말이에요. 회로를 흉내 내도록 일부러 짠 판은 아주 크고 특수한 모양이에요. 잡지나 앱에서 만나는 판이 그런 판일 필요는 없어요.' },
        ],
      },
      {
        id: 'three-rules',
        title: '사람이 쓰는 세 가지 규칙',
        lead: '라이트업을 푸는 사람의 수는 거의 다 아래 셋 중 하나로 설명돼요.',
        blocks: [
          { type: 'h3', text: '1. 숫자 규칙' },
          { type: 'p', text: '숫자 칸 둘레에 전구가 벌써 그 수만큼 있으면 나머지 이웃은 전구 불가(·)예요. 반대로 전구를 놓을 수 있는 이웃이 딱 그 수만큼 남았으면 전부 전구예요. 가장 흔한 첫 수는 **0**(이웃 모두 ·), **4**(이웃 모두 전구), 그리고 벽에 붙은 **3**이에요.' },
          { type: 'figure', node: <GridFigure cols={5} cells={edgeThree} label="위쪽 벽에 붙은 3: 이웃 흰 칸이 셋뿐이라 셋 다 전구" />, caption: '위쪽 벽에 붙은 3은 이웃 흰 칸이 정확히 셋이라 셋 다 전구예요. 노란 칸은 그 전구들이 비추는 칸이고, 이 칸들에는 더 이상 전구를 놓을 수 없어요.' },
          { type: 'h3', text: '2. 빛이 닿은 칸' },
          { type: 'p', text: '전구를 하나 놓으면 그 행과 열에서 빛이 닿는 모든 칸이 전구 후보에서 빠져요. 규칙이라기보다 정의에 가깝지만, 실제로 판에서 지워지는 칸 수로는 이게 가장 많아요(아래 표).' },
          { type: 'h3', text: '3. 밝힐 곳이 하나뿐인 칸' },
          { type: 'p', text: '아직 어두운 칸 X를 보세요. X를 밝힐 수 있는 건 X 자신, 그리고 X와 같은 행·열에서 막히지 않고 보이는 칸뿐이에요. 그중 전구를 놓을 수 있는 칸이 **하나만** 남으면 거기가 전구예요. 숫자와 상관없는, 라이트업만의 규칙이에요.' },
          { type: 'figure', node: <GridFigure cols={5} cells={onlyOne} label="0이 이웃 두 칸을 막아, 왼쪽 가운데 칸은 자기 자신만 남아 전구" />, caption: '0이 이웃 흰 칸 둘을 막아요(·). 그러면 왼쪽 가운데 칸은 위아래가 검은 칸, 오른쪽은 막힌 칸뿐이라 자기 자신 말고는 밝혀 줄 곳이 없어요. 그래서 전구예요.' },
        ],
      },
      {
        id: 'measured',
        title: '규칙을 하나씩 더해 보면',
        blocks: [
          { type: 'p', text: `PUZZLTHINK 라이트업이 내는 판과 똑같은 생성기로 크기마다 판을 만들고, 규칙을 하나씩 더해 가며 풀었어요. 숫자 규칙(빛이 닿은 칸 포함)만 쓰면 쉬움 판에서도 흰 칸의 ${pct(S7.settledShare.numbers)}까지만 정해지고, 끝까지 풀리는 판은 ${pct(S7.solvedShare.numbers)}뿐이에요. 여기에 "밝힐 곳이 하나뿐" 규칙을 더하면 쉬움 판은 **전부** 풀려요.` },
          { type: 'figure', node: settledChart('ko') },
          { type: 'table', caption: '규칙별로 끝까지 풀리는 판의 비율', head: ['크기', '숫자 규칙만', '+ 하나뿐인 칸', '한 수 가정이 필요'], rows: solvedRows('ko') },
          { type: 'p', text: `"하나뿐인 칸" 규칙이 직접 정하는 칸은 전체 결정의 ${pct(S7.ruleShare.only)}~${pct(S10.ruleShare.only)}밖에 안 돼요. 그런데 그 몇 칸이 막힌 곳을 뚫어 주면 숫자 규칙이 다시 연달아 돌아요. 쉬움 판에서 이 규칙을 빼면 풀리는 판이 ${pct(S7.solvedShare.only)}에서 ${pct(S7.solvedShare.numbers)}로 떨어져요. **드물게 쓰이지만 빠지면 안 되는 규칙**이에요.` },
          { type: 'table', caption: '결정이 어느 규칙에서 나왔나 (게임의 풀이 재생과 같은 순서로 풀었을 때)', head: ['규칙', '7×7', '10×10', '14×14'], rows: ruleRows('ko') },
        ],
      },
      {
        id: 'why-easy',
        title: '그럼 실전 판은 왜 쉬운가',
        blocks: [
          { type: 'p', text: '이유는 판을 만드는 방식에 있어요. PUZZLTHINK의 생성기는 정답(전구 배치)을 먼저 심고, 모든 검은 칸에 숫자를 붙인 다음, **사람의 규칙으로 끝까지 풀리는 동안만** 숫자를 하나씩 지워요. 규칙으로 안 풀리는 판은 처음부터 내보내지 않아요. 잡지의 손으로 만든 판도 대개 같아요. 출제자가 풀이 경로를 확인하고 내니까요.' },
          { type: 'p', text: '그래서 실전 판은 NP-완전이라는 "최악의 경우"와 거리가 먼 쪽에서 뽑힌 판이에요. 또 하나의 이점도 있어요. 확실한 규칙만으로 끝까지 풀린 판은 **답이 하나뿐**이라는 게 자동으로 증명돼요. 모든 수가 강제된 수였으니까요.' },
          { type: 'callout', tone: 'tip', title: '어려움 판이 어려운 이유', text: `14×14 어려움 판은 일부러 "한 수 가정"이 여러 번 필요한 판만 남겨요. 세 규칙을 끝까지 돌려도 평균 흰 칸의 ${pct(S14.settledShare.only)}에서 멈추고, ${pct(S14.needProbeShare)}의 판이 한 번 이상 가정을 요구해요.` },
        ],
      },
      {
        id: 'what-if',
        title: '한 수 가정: 국소 규칙이 멈출 때',
        blocks: [
          { type: 'p', text: '세 규칙이 멈추면 칸 하나를 골라 "여기가 전구라면"을 따라가 봐요. 같은 세 규칙을 돌렸는데 어느 숫자가 넘치거나, 어떤 어두운 칸을 밝힐 곳이 사라지면 그 가정은 틀렸어요. 그 칸은 전구 불가로 확정돼요.' },
          { type: 'figure', node: <GridFigure cols={4} cells={probe} label="한 수 가정: 위쪽 ? 칸에 전구를 두면 1이 다 차서 아래쪽 ? 칸을 밝힐 곳이 없어짐" max={240} />, caption: '위쪽 ? 칸에 전구를 놓아 보면 1이 다 차서 오른쪽 아래 ? 칸에는 전구를 못 놓아요. 그런데 그 칸은 위가 1, 오른쪽이 검은 칸, 아래가 벽이라 왼쪽 빈 칸 하나 말고는 밝혀 줄 곳이 없어요. 그 빈 칸은 위쪽 ? 칸 바로 아래라 이미 빛이 닿아 전구를 못 놓아요. 모순이니 위쪽 ? 칸은 전구가 아니에요.' },
          { type: 'p', text: '컴퓨터 과학에서는 이걸 **실패 탐색(failed literal probing)**이라고 불러요. 한 겹짜리 가정이라 사람이 머릿속으로 할 만하고, 어려움 판도 이 정도 깊이에서 다 풀리도록 만들었어요.' },
        ],
      },
      {
        id: 'advice',
        title: '실전에서 써먹기',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**0, 4, 벽의 3부터.** 판을 훑어 바로 끝나는 숫자를 먼저 처리하세요. 쉬움 판의 첫 결정은 대개 숫자에서 나와요.',
            '**전구를 놓을 때마다 빛을 그려 두세요.** 빛이 닿은 칸이 전체 결정의 절반 이상이에요. 지워진 칸이 보여야 다음 숫자가 보여요.',
            '**구석과 막다른 칸을 찾으세요.** 검은 칸에 둘러싸인 좁은 칸은 밝혀 줄 후보가 적어요. "하나뿐인 칸"은 거의 이런 곳에서 나와요.',
            '**막히면 후보가 둘뿐인 곳에서 가정하세요.** 숫자 1 옆의 두 칸처럼 경우가 둘뿐인 곳을 골라야 모순이 빨리 드러나요.',
          ] },
          { type: 'p', text: '전구 배치 규칙은 [라이트업](/light-up) 게임 화면의 "하는 법"과 풀이 재생에서 바로 확인할 수 있어요.' },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', items: [
            '스크립트: scripts/game-theory/lightup-logic.ts. 결과는 src/content/game-theory/data/lightup-logic.ts로 저장돼요. 다시 돌리려면 node scripts/game-theory/lightup-logic.ts --ts src/content/game-theory/data/lightup-logic.ts(몇 초).',
            `판: 게임과 같은 생성기(src/lib/lightup.ts generate)로 7×7 ${S7.boards}판, 10×10 ${S10.boards}판, 14×14 ${S14.boards}판을 고정 시드로 만들었어요. 사람의 기록은 쓰지 않았어요.`,
            '"숫자 규칙만"과 "+ 하나뿐인 칸"은 규칙을 더 바뀌는 게 없을 때까지 반복해 돌린 결과예요. "한 수 가정이 필요"는 그렇게 돌려도 끝나지 않은 판의 비율이에요.',
            '규칙별 결정 표는 게임의 풀이 재생을 만드는 단계 풀이기(solveSteps)의 기록을 셌어요. 이 풀이기는 바뀐 칸 근처만 다시 보기 때문에 가정을 조금 더 자주 써요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Brandon McPhail, "Light Up is NP-complete", 2005', note: '판에 답이 있는지 판정하는 문제의 NP-완전성 증명' },
      { title: 'Michael R. Garey, David S. Johnson, "Computers and Intractability: A Guide to the Theory of NP-Completeness", W. H. Freeman, 1979' },
      { title: 'Wikipedia, "Light Up (puzzle)"', url: 'https://en.wikipedia.org/wiki/Light_Up_(puzzle)' },
    ],
  },
  en: {
    meta: {
      title: 'Light Up is NP-complete, so why can people solve it? — numbers, the only cell, one what-if | Game theory in our puzzles',
      description: `Light Up (Akari) is proven NP-complete, yet people finish its boards every day. We solved ${S7.boards + S10.boards + S14.boards} boards from PUZZLTHINK’s Light Up rule by rule and measured how far the number rules and the "only one cell can light this" rule carry a board.`,
      keywords: ['Light Up puzzle', 'Akari puzzle', 'Light Up strategy', 'Akari NP-complete', 'puzzle complexity', 'logic puzzle solving rules', 'game theory'],
    },
    title: 'Light Up is NP-complete, so why can people solve it?',
    lead: 'Hard boards exist. The boards people actually meet almost all fall to three local rules.',
    intro: [
      '[Light Up](/light-up) asks you to place bulbs on white cells until every cell is lit. A bulb lights its row and column until a black cell or the edge stops the light, no bulb may light another, and a numbered black cell needs exactly that many bulbs beside it (up, down, left, right). The Japanese puzzle publisher Nikoli spread it under the name Akari.',
      'The puzzle carries a heavy mathematical label: it is **NP-complete**. Yet people finish Light Up boards every day. This article shows how both facts hold at once, and counts how far human rules go on the boards PUZZLTHINK actually serves.',
    ],
    summary: 'NP-complete Light Up on real boards: how far the number rules, the "only one cell can light this" rule and a one-step what-if each carry a board.',
    sections: [
      {
        id: 'np-complete',
        title: 'What NP-complete means',
        blocks: [
          { type: 'p', text: 'In 2005 Brandon McPhail showed in "Light Up is NP-complete" that **deciding whether a Light Up board has a solution is NP-complete**. He built a way (a reduction) to turn a logic circuit into a Light Up board: pieces of board that act as wires and gates fit together so that the board has a solution exactly when the circuit has an input that makes it true.' },
          { type: 'p', text: 'NP-complete means two things. First, **checking an answer is easy**: compare a finished board with the rules, cell by cell, in time proportional to its size. Second, **finding one is (probably) hard**: a fast method for every board would give fast methods for thousands of other problems at once, from Sudoku to scheduling to circuit design, and in more than fifty years nobody has found one. That is the P ≠ NP conjecture.' },
          { type: 'callout', tone: 'note', title: 'The words "worst case"', text: 'NP-completeness is about **the hardest boards of all**. Boards built to imitate circuits are large and very particular. The boards in a magazine or an app need not look anything like them.' },
        ],
      },
      {
        id: 'three-rules',
        title: 'The three rules people use',
        lead: 'Almost every move a person makes in Light Up is one of these three.',
        blocks: [
          { type: 'h3', text: '1. The number rules' },
          { type: 'p', text: 'If a number already has that many bulbs around it, its other neighbours cannot hold a bulb (·). If exactly that many neighbours can still hold one, they all do. The usual first moves are a **0** (every neighbour ·), a **4** (every neighbour a bulb) and a **3 against the edge**.' },
          { type: 'figure', node: <GridFigure cols={5} cells={edgeThree} label="A 3 on the top edge has exactly three white neighbours, so all three hold bulbs" />, caption: 'A 3 on the top edge has exactly three white neighbours, so all three are bulbs. The yellow cells are lit by them and can no longer take a bulb.' },
          { type: 'h3', text: '2. Lit cells' },
          { type: 'p', text: 'Every bulb you place rules out every cell its light reaches along its row and column. It is closer to a definition than a rule, but measured by cells taken off the board it is the biggest of all (table below).' },
          { type: 'h3', text: '3. The only cell that can light it' },
          { type: 'p', text: 'Look at a dark cell X. Only X itself, and the cells it sees along its row and column, can light it. If **just one** of those can still hold a bulb, that is where the bulb goes. It has nothing to do with numbers; it is Light Up’s own rule.' },
          { type: 'figure', node: <GridFigure cols={5} cells={onlyOne} label="The 0 rules out two cells; the middle-left cell then has only itself to light it" />, caption: 'The 0 rules out its two white neighbours (·). The middle-left cell has black cells above and below and only a ruled-out cell to its right, so nothing but itself can light it: a bulb.' },
        ],
      },
      {
        id: 'measured',
        title: 'Adding the rules one at a time',
        blocks: [
          { type: 'p', text: `We built boards with the same generator the game uses and solved them with more and more rules. With the number rules alone (lit cells included), even easy boards get only ${pct(S7.settledShare.numbers)} of their white cells settled, and just ${pct(S7.solvedShare.numbers)} are finished. Add "the only cell that can light it" and **every** easy board falls.` },
          { type: 'figure', node: settledChart('en') },
          { type: 'table', caption: 'Share of boards finished by each set of rules', head: ['Size', 'Number rules only', '+ the only cell', 'Needs a what-if'], rows: solvedRows('en') },
          { type: 'p', text: `"The only cell" itself settles just ${pct(S7.ruleShare.only)}–${pct(S10.ruleShare.only)} of all decisions. But those few cells unblock the board and the number rules start running again. Take the rule away and easy boards finished drop from ${pct(S7.solvedShare.only)} to ${pct(S7.solvedShare.numbers)}: **rarely used, never optional.**` },
          { type: 'table', caption: 'Which rule made each decision (solved in the order of the game’s replay)', head: ['Rule', '7×7', '10×10', '14×14'], rows: ruleRows('en') },
        ],
      },
      {
        id: 'why-easy',
        title: 'So why are real boards easy?',
        blocks: [
          { type: 'p', text: 'Because of how they are made. PUZZLTHINK’s generator plants an answer (the bulbs) first, numbers every black cell, then removes numbers one at a time **only while human rules still finish the board**. A board the rules cannot finish is never served. Hand-made magazine boards are usually the same: the setter checks the path before printing.' },
          { type: 'p', text: 'So real boards are drawn from far away from the "worst case" in the NP-completeness result. There is a bonus: a board finished by sure rules alone **has exactly one answer**, automatically, because every move was forced.' },
          { type: 'callout', tone: 'tip', title: 'Why hard boards are hard', text: `14×14 hard boards are kept only if they need several what-ifs. Running the three rules to the end stops at ${pct(S14.settledShare.only)} of the white cells on average, and ${pct(S14.needProbeShare)} of boards need at least one what-if.` },
        ],
      },
      {
        id: 'what-if',
        title: 'One what-if: when local rules stop',
        blocks: [
          { type: 'p', text: 'When the three rules stop, pick a cell and follow "what if there is a bulb here". If the same rules then overfill a number, or leave some dark cell with nothing that could light it, the guess was wrong and the cell is settled as no-bulb.' },
          { type: 'figure', node: <GridFigure cols={4} cells={probe} label="What-if: a bulb in the upper ? fills the 1, leaving the lower ? with nothing to light it" max={240} />, caption: 'Try a bulb in the upper ?: the 1 is full, so the lower-right ? cannot take a bulb. That cell has the 1 above it, a black cell to its right and the edge below, so only the white cell to its left could light it, and that cell sits right under the upper ?, already lit. Contradiction: the upper ? is not a bulb.' },
          { type: 'p', text: 'Computer scientists call this **failed literal probing**. It is one level deep, which a person can hold in their head, and even hard boards are made to fall at that depth.' },
        ],
      },
      {
        id: 'advice',
        title: 'Using it in play',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Start with 0s, 4s and 3s on the edge.** Sweep the board for numbers that finish at once. On easy boards the first decision usually comes from a number.',
            '**Draw the light after every bulb.** Lit cells are more than half of all decisions; you need to see them to see the next number.',
            '**Look for corners and dead ends.** A narrow cell boxed in by black cells has few cells that can light it; "the only cell" nearly always shows up there.',
            '**When stuck, guess where there are only two options.** Two cells next to a 1, say: a wrong guess runs into a contradiction fastest there.',
          ] },
          { type: 'p', text: 'The rules and a step-by-step replay are on the [Light Up](/light-up) game page.' },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', items: [
            'Script: scripts/game-theory/lightup-logic.ts, writing src/content/game-theory/data/lightup-logic.ts. Rerun with node scripts/game-theory/lightup-logic.ts --ts src/content/game-theory/data/lightup-logic.ts (seconds).',
            `Boards: the game’s own generator (src/lib/lightup.ts generate) with fixed seeds — ${S7.boards} at 7×7, ${S10.boards} at 10×10, ${S14.boards} at 14×14. No player records are used.`,
            '"Number rules only" and "+ the only cell" run their rules until nothing changes. "Needs a what-if" is the share of boards that are still unfinished after that.',
            'The rule table counts the log of the step solver that builds the game’s replay (solveSteps). It only re-checks cells near the last change, so it uses what-ifs a little more often.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Brandon McPhail, "Light Up is NP-complete", 2005', note: 'deciding whether a board has a solution is NP-complete' },
      { title: 'Michael R. Garey, David S. Johnson, "Computers and Intractability: A Guide to the Theory of NP-Completeness", W. H. Freeman, 1979' },
      { title: 'Wikipedia, "Light Up (puzzle)"', url: 'https://en.wikipedia.org/wiki/Light_Up_(puzzle)' },
    ],
  },
};

export default article;
